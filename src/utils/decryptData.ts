import { env } from "../environments/environment"
import CryptoJS from "crypto-js"

let cachedPublicKey: CryptoKey | null = null
let latestEphemeralAesKey: CryptoKey | null = null

function toBase64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}

/**
 * Returns a Uint8Array TypeScript can verify is backed by a real
 * ArrayBuffer (not the wider ArrayBufferLike, which also covers
 * SharedArrayBuffer) — required by crypto.subtle's BufferSource type
 * as of TS 5.7 / recent lib.dom.d.ts.
 */
function cleanBase64(str: string): string {
  if (typeof str !== "string") return ""
  return str
    .replace(/-----BEGIN[ A-Z0-9_-]+-----/gi, "")
    .replace(/-----END[ A-Z0-9_-]+-----/gi, "")
    .replace(/[\r\n\s]/g, "")
}

function fromBase64(str: string): Uint8Array<ArrayBuffer> {
  const cleaned = cleanBase64(str)
  const binaryStr = atob(cleaned)
  const bytes = new Uint8Array(new ArrayBuffer(binaryStr.length))
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i)
  }
  return bytes
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const arr = new Uint8Array(new ArrayBuffer(length))
  crypto.getRandomValues(arr)
  return arr
}

/**
 * Fetches and caches server's RSA-OAEP public key from GET /api/v1/security/public-key.
 */
export async function getServerPublicKey(): Promise<CryptoKey> {
  if (cachedPublicKey) return cachedPublicKey

  const res = await fetch(env.apiBaseUrl + "/security/public-key", {
    method: "GET",
    headers: { Accept: "application/json" },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch RSA public key: ${res.statusText}`)
  }

  const json = await res.json()
  const rawKey =
    json?.publicKey ||
    json?.data?.publicKey ||
    (typeof json?.data === "string" ? json.data : null) ||
    (typeof json === "string" ? json : null) ||
    json

  const publicKeyStr = typeof rawKey === "string" ? rawKey : JSON.stringify(rawKey)

  cachedPublicKey = await crypto.subtle.importKey(
    "spki",
    fromBase64(publicKeyStr),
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

export interface HybridEncryptionResult {
  payload: EncryptedPayload
  aesKey: CryptoKey
}

/**
 * Encrypts a plaintext string using hybrid AES-GCM + RSA-OAEP encryption
 * as defined in SkinCareStore Auth Specification Section 0.A:
 * 1. Generates ephemeral 256-bit AES key and 12-byte random IV.
 * 2. Encrypts JSON body with AES-GCM (16-byte auth tag).
 * 3. Encrypts AES key using RSA-OAEP (SHA-256) with server public key.
 * 4. Packages payload as { key, iv, data } Base64.
 */
export async function encryptHybridPayload(plaintext: string): Promise<HybridEncryptionResult> {
  const serverPublicKey = await getServerPublicKey()

  const aesKey = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  )

  const iv = randomBytes(12)
  const encoded = new TextEncoder().encode(plaintext)

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    encoded
  )

  const rawAesKey = await crypto.subtle.exportKey("raw", aesKey)
  const wrappedKey = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    serverPublicKey,
    rawAesKey
  )

  const payload: EncryptedPayload = {
    key: toBase64(wrappedKey),
    iv: toBase64(iv.buffer),
    data: toBase64(ciphertext),
  }

  latestEphemeralAesKey = aesKey

  return {
    payload,
    aesKey,
  }
}

/**
 * Convenience wrapper returning just the EncryptedPayload.
 */
export async function encryptData(plaintext: string): Promise<EncryptedPayload> {
  const result = await encryptHybridPayload(plaintext)
  return result.payload
}

/**
 * Decrypts a hybrid encrypted response as defined in SkinCareStore Auth Specification Section 0.B:
 * 1. Takes Base64 ciphertext and IV from server response { isEncrypted: true, iv, data }.
 * 2. Decrypts with client's cached ephemeral AES key in Web Crypto.
 * 3. Parses JSON and returns data.
 */
export async function decryptHybridResponse<T = any>(
  cipherTextBase64: string,
  ivBase64: string,
  aesKey?: CryptoKey | null
): Promise<T> {
  const keyToUse = aesKey || latestEphemeralAesKey
  if (!keyToUse) {
    throw new Error("No ephemeral AES key available to decrypt response.")
  }

  const iv = fromBase64(ivBase64)
  const ciphertext = fromBase64(cipherTextBase64)

  const decryptedBuf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    keyToUse,
    ciphertext
  )

  const plaintext = new TextDecoder().decode(decryptedBuf)
  return JSON.parse(plaintext) as T
}

export function getLatestEphemeralAesKey(): CryptoKey | null {
  return latestEphemeralAesKey
}

export function setLatestEphemeralAesKey(key: CryptoKey | null): void {
  latestEphemeralAesKey = key
}

/**
 * Legacy AES-128-ECB secret key for backward compatibility.
 */
const AES_SECRET_KEY = (import.meta.env.VITE_APP_ENCRYPTION_KEY as string) || "1234567890123456"

/**
 * Legacy decryptResponse supporting both object passthrough and AES-128-ECB strings.
 */
export function decryptResponse<T = any>(cipherText: string | any): T {
  // If the input is already an object or null, return as is
  if (typeof cipherText !== "string") {
    return cipherText as T
  }

  let cleaned = cipherText.trim()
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
      return cipherText as unknown as T
    }

    return JSON.parse(decryptedStr) as T
  } catch {
    return cipherText as unknown as T
  }
}
