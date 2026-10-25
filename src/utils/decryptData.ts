import { api } from "../services/api"
import CryptoJS from "crypto-js"

let cachedPublicKey: CryptoKey | null = null

function toBase64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}

/**
 * Returns a Uint8Array TypeScript can verify is backed by a real
 * ArrayBuffer (not the wider ArrayBufferLike, which also covers
 * SharedArrayBuffer) — required by crypto.subtle's BufferSource type
 * as of TS 5.7 / recent lib.dom.d.ts.
 */
function fromBase64(str: string): Uint8Array<ArrayBuffer> {
  const bytes = Uint8Array.from(atob(str), (c) => c.charCodeAt(0))
  return new Uint8Array(bytes.buffer.slice(0)) as Uint8Array<ArrayBuffer>
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const arr = new Uint8Array(new ArrayBuffer(length))
  crypto.getRandomValues(arr)
  return arr as Uint8Array<ArrayBuffer>
}

/**
 * Fetches and caches the server's RSA-OAEP public key.
 *
 * Uses the shared api() client — same as every other request in the
 * app — instead of a standalone fetch(). A standalone fetch() here
 * used a relative "/api/..." path while api() builds an absolute URL
 * from env.apiBaseUrl; those pointed at different places, which was
 * the actual cause of the public-key request 404ing.
 *
 * Note: this api() client has no skipAuth option — it just won't send
 * an Authorization header if the user isn't logged in, which is fine
 * for a public-key endpoint.
 */
async function getServerPublicKey(): Promise<CryptoKey> {
  if (cachedPublicKey) return cachedPublicKey

  const { publicKey } = await api<{ publicKey: string }>("/security/public-key", {
    method: "GET",
  })

  cachedPublicKey = await crypto.subtle.importKey(
    "spki",
    fromBase64(publicKey),
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"]
  )

  return cachedPublicKey
}

export interface EncryptedPayload {
  key: string
  iv: string
  data: string
}

export async function encryptData(plaintext: string): Promise<EncryptedPayload> {
  const serverPublicKey = await getServerPublicKey()

  const aesKey = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"]
  )

  const iv = randomBytes(12)
  const encoded = new TextEncoder().encode(plaintext)

  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, encoded)

  const rawAesKey = await crypto.subtle.exportKey("raw", aesKey)
  const wrappedKey = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, serverPublicKey, rawAesKey)

  return {
    key: toBase64(wrappedKey),
    iv: toBase64(iv.buffer),
    data: toBase64(ciphertext),
  }
}

/**
 * SECURITY WARNING:
 * Embedding symmetric decryption keys in frontend client bundles exposes the key to any user
 * with browser developer tools. This implementation is maintained for backward-compatibility
 * with legacy Spring Boot endpoints that return encrypted payloads.
 *
 * Architecture Recommendation:
 * Migrate legacy endpoints to standard TLS (HTTPS) transport security, or adopt asymmetric
 * RSA-OAEP / ECIES encryption where only the public key is known to the client.
 */
const AES_SECRET_KEY = (import.meta.env.VITE_APP_ENCRYPTION_KEY as string) || "1234567890123456"

/**
 * Decrypts an AES-128-ECB Base64 response matching Spring Boot EncryptionUtil:
 * - Algorithm: AES (AES/ECB/PKCS5Padding)
 * - Secret Key: "1234567890123456"
 * 
 * @param cipherText Base64 encrypted string (or already parsed object)
 * @returns Decrypted and JSON-parsed object
 */
export function decryptResponse<T = any>(cipherText: string | any): T {
  // If the input is already an object or null, return as is
  if (typeof cipherText !== "string") {
    return cipherText as T
  }

  let cleaned = cipherText.trim()
  // Remove wrapping quotes if returned as a JSON string literal e.g. "..."
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.slice(1, -1)
  }

  try {
    const key = CryptoJS.enc.Utf8.parse(AES_SECRET_KEY)
    const decrypted = CryptoJS.AES.decrypt(cleaned, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7,
    })

    const decryptedStr = decrypted.toString(CryptoJS.enc.Utf8)
    if (!decryptedStr) {
      throw new Error("Decryption returned empty string. Please verify key and ciphertext.")
    }

    return JSON.parse(decryptedStr) as T
  } catch (error: any) {
    console.error("Failed to decrypt AES response:", error)
    throw new Error(`Failed to decrypt response: ${error.message}`)
  }
}