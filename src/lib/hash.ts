// Web Crypto helpers for SHA and HMAC operations.
const toHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')

async function digest(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512', value: string) {
  return toHex(await crypto.subtle.digest(algorithm, new TextEncoder().encode(value)))
}

export const sha256 = (value: string) => digest('SHA-256', value)
export const sha512 = (value: string) => digest('SHA-512', value)

export async function hmacSha256(key: string, message: string) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return toHex(await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(message)))
}
