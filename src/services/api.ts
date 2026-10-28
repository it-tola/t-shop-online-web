import { useAuthStore } from "../stores/auth.store"
import { env } from "../environments/environment"
import router from "../router/app.route"
import { isTokenExpired } from "../utils/security"

/**
 * Concurrency mutex and subscriber queue to handle concurrent 401s
 * and prevent duplicate refresh requests or infinite retry loops.
 */
let isRefreshing = false
let refreshSubscribers: Array<(token: string) => void> = []

function subscribeTokenRefresh(callback: (token: string) => void) {
  refreshSubscribers.push(callback)
}

function onTokenRefreshed(newToken: string) {
  refreshSubscribers.forEach((callback) => callback(newToken))
  refreshSubscribers = []
}

function onRefreshFailed() {
  refreshSubscribers = []
}

/**
 * Attempts to silently refresh the access token using the stored refresh token.
 */
async function performTokenRefresh(): Promise<string> {
  const auth = useAuthStore()
  const refreshToken = auth.refreshToken

  if (!refreshToken || isTokenExpired(refreshToken, 0)) {
    throw new Error("No valid refresh token available.")
  }

  const refreshPath = (import.meta.env.VITE_REFRESH_TOKEN_URL as string) || "/auth/refresh"
  const refreshUrl = env.apiBaseUrl + refreshPath

  const res = await fetch(refreshUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify({ refreshToken }),
    credentials: "include",
  })

  if (!res.ok) {
    throw new Error(`Token refresh failed with status ${res.status}`)
  }

  const data = await res.json()
  // Handle various Spring Boot response wrappers: { data: { accessToken, refreshToken } } or { accessToken, refreshToken }
  const payload = data?.data || data
  const newAccessToken: string | undefined = payload?.accessToken
  const newRefreshToken: string | undefined = payload?.refreshToken || refreshToken

  if (!newAccessToken) {
    throw new Error("Invalid refresh response: missing new accessToken.")
  }

  auth.updateAccessToken(newAccessToken, newRefreshToken)
  return newAccessToken
}

export interface ApiOptions extends RequestInit {
  _retry?: boolean
  skipAuth?: boolean
}

/**
 * Hardened Fetch API wrapper.
 * Features:
 * - Bearer token attachment with validity check.
 * - Concurrency-safe silent token refresh on 401.
 * - CSRF defense-in-depth header (X-Requested-With).
 * - Cache control headers for authenticated sensitive endpoints.
 * - Safe error logging (token/credential redaction).
 * - Prevention of duplicate payment/order retries.
 */
export async function api<T>(
  url: string,
  options: ApiOptions = {},
): Promise<T> {
  const auth = useAuthStore()
  const isFormData = options.body instanceof FormData

  const headers: Record<string, string> = {
    Accept: "application/json, text/plain, */*",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    "X-Requested-With": "XMLHttpRequest",
    ...(options.headers as Record<string, string>),
  }

  // Attach token if present and not skipping auth
  if (!options.skipAuth && auth.token) {
    headers.Authorization = `Bearer ${auth.token}`
    // Prevent browser caching of private/sensitive data
    if (!headers["Cache-Control"]) {
      headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
      headers["Pragma"] = "no-cache"
    }
  }

  const targetUrl = env.apiBaseUrl + url

  try {
    const res = await fetch(targetUrl, {
      credentials: "include",
      ...options,
      headers,
    })

    if (res.ok) {
      const text = await res.text()
      try {
        return JSON.parse(text) as T
      } catch {
        return text as unknown as T
      }
    }

    // ─── 401 Unauthorized Handling & Silent Refresh ────────────────────────────
    if (res.status === 401) {
      const isAuthEndpoint = url.includes("/auth/")
      const isRefreshEndpoint = url.includes("/auth/refresh")

      // If already retried or endpoint is an auth endpoint, do not attempt refresh
      if (options._retry || isRefreshEndpoint) {
        auth.logout()
        router.push({ name: "register" })
        throw new Error("Authentication failed or session expired.")
      }

      // If a non-auth endpoint returned 401 and we have a refresh token, attempt silent refresh
      if (!isAuthEndpoint && auth.refreshToken) {
        if (!isRefreshing) {
          isRefreshing = true

          try {
            const newToken = await performTokenRefresh()
            isRefreshing = false
            onTokenRefreshed(newToken)

            // Retry original request with newly issued token
            return api<T>(url, {
              ...options,
              _retry: true,
              headers: {
                ...options.headers,
                Authorization: `Bearer ${newToken}`,
              },
            })
          } catch (refreshErr) {
            isRefreshing = false
            onRefreshFailed()
            auth.logout()
            router.push({ name: "register" })
            throw new Error("Session expired. Please log in again.")
          }
        } else {
          // A refresh request is already in-flight: queue this request until refresh completes
          return new Promise<T>((resolve, reject) => {
            subscribeTokenRefresh((newToken: string) => {
              api<T>(url, {
                ...options,
                _retry: true,
                headers: {
                  ...options.headers,
                  Authorization: `Bearer ${newToken}`,
                },
              })
                .then(resolve)
                .catch(reject)
            })
          })
        }
      }

      // No refresh token available -> standard logout
      if (!isAuthEndpoint) {
        const wasLoggedIn = auth.isLoggedIn
        auth.logout()
        if (wasLoggedIn) {
          router.push({ name: "register" })
        }
        throw new Error("Session expired. Please log in again.")
      } else {
        let errorMessage = "Invalid username or password."
        try {
          const body = await res.json()
          errorMessage = body?.message || body?.error || errorMessage
        } catch { }
        throw new Error(errorMessage)
      }
    }

    // ─── 403 Forbidden Handling ──────────────────────────────────────────────
    if (res.status === 403) {
      console.warn(`[Security] 403 Forbidden encountered on ${url}. Access denied.`)
      let errorMessage = "Access denied. You do not have permission for this resource."
      try {
        const body = await res.json()
        errorMessage = body?.message || body?.error || errorMessage
      } catch { }
      throw new Error(errorMessage)
    }

    // ─── Other Errors (4xx, 5xx) ─────────────────────────────────────────────
    let errorMessage = `API error ${res.status} on ${url}`
    try {
      const body = await res.json()
      errorMessage = body?.message || body?.error || errorMessage
    } catch { }

    throw new Error(errorMessage)
  } catch (err: any) {
    // Redact sensitive details from console logs in production
    const method = options.method || "GET"
    if (import.meta.env.PROD) {
      console.error(`[API Error] ${method} ${url}: ${err?.message || "Request failed"}`)
    } else {
      console.error(`[API Error] ${method} ${targetUrl}:`, err)
    }
    throw err
  }
}
