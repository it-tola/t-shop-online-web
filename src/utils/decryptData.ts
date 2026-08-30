/**
 * Hybrid encryption for request payloads.
 *
 * NOTE: consider whether you need this at all. HTTPS already encrypts
 * the entire request in transit — this layer only adds value against a
 * TLS-terminating proxy you don't trust, request logging that captures
 * bodies, or a specific compliance requirement. If none of those apply,
 * deleting this file and sending plain JSON removes an entire class of
 * bugs (see the debugging history that led here).
 *
 * If you do need it — how it works:
 *   1. Server exposes its RSA-OAEP PUBLIC key via GET /security/public-key.
 *   2. Client generates a fresh AES-256-GCM key for THIS request only,
 *      encrypts the payload with it.
 *   3. Client wraps (encrypts) that one-time AES key with the server's
 *      RSA public key.
 *   4. Client sends { key, iv, data }.
 *   5. Server decrypts `key` with its RSA PRIVATE key to recover the AES
 *      key, then decrypts `data` with it.
 */

import { api } from "../services/api"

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