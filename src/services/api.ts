import { useAuthStore } from "../stores/auth.store"
import { env } from "../environments/environment"
import router from "../router/app.route"

import { extractCsrfTokenFromCookie } from "../utils/security"

let cachedCsrfToken: string | null = null

/**
 * Fetches fresh CSRF token from GET /auth/csrf.
 * Used automatically on mutating requests when document.cookie does not contain XSRF-TOKEN.
 */
export async function fetchServerCsrf(): Promise<string | null> {
  try {
    const res = await fetch(env.apiBaseUrl + "/auth/csrf", {
      credentials: "include",
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
    })
    if (res.ok) {
      const data = await res.json()
      cachedCsrfToken = data?.token || data?.data?.token || data?.csrfToken || (typeof data === "string" ? data : null)
      return cachedCsrfToken
    }
  } catch {}
  return null
}

/**
 * Extracts CSRF token from browser cookies (Spring Security standard XSRF-TOKEN)
 * or from DOM meta tags for anti-CSRF protection on mutating requests.
 */
export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null

  // 1. Read standard Spring Security cookie 'XSRF-TOKEN' or 'CSRF-TOKEN'
  const tokenFromCookie = extractCsrfTokenFromCookie(document.cookie)
  if (tokenFromCookie) {
    return tokenFromCookie
  }

  // 2. Fallback to cached token retrieved via GET /auth/csrf
  if (cachedCsrfToken) {
    return cachedCsrfToken
  }

  // 3. Fallback to HTML meta tags if provided by server-rendered template
  const metaTag = document.querySelector('meta[name="_csrf"], meta[name="csrf-token"]') as HTMLMetaElement | null
  if (metaTag && metaTag.content) {
    return metaTag.content
  }

  return null
}

export interface ApiOptions extends RequestInit {
  skipAuth?: boolean
  _csrfRetried?: boolean
}

/**
 * Hardened Fetch API wrapper designed for Spring Boot BFF session authentication.
 *
 * Key architecture principles:
 * - Credentials included on all requests ('credentials: include') to send HttpOnly session cookies.
 * - Anti-CSRF defense: Automatically attaches 'X-XSRF-TOKEN' on mutating methods and 'X-Requested-With'.
 * - Zero token storage: No Bearer tokens or refresh tokens in browser storage.
 * - Clean 401 & 403 handling without infinite redirect loops.
 */
export async function api<T>(
  url: string,
  options: ApiOptions = {},
): Promise<T> {
  const auth = useAuthStore()
  const isFormData = options.body instanceof FormData
  const method = (options.method || "GET").toUpperCase()
  const mutatingMethods = ["POST", "PUT", "PATCH", "DELETE"]

  const headers: Record<string, string> = {
    Accept: "application/json, text/plain, */*",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    "X-Requested-With": "XMLHttpRequest",
    ...(options.headers as Record<string, string>),
  }

  // Attach CSRF token on state-changing requests
  if (mutatingMethods.includes(method)) {
    let csrf = getCsrfToken()
    if (!csrf) {
      csrf = await fetchServerCsrf()
    }
    if (csrf && !headers["X-XSRF-TOKEN"]) {
      headers["X-XSRF-TOKEN"] = csrf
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

    // ─── 401 Unauthorized Handling ──────────────────────────────────────────
    if (res.status === 401) {
      const isAuthMe = url.includes("/auth/me")
      const isLoginEndpoint = url.includes("/auth/login") || url.includes("/auth/google")

      // If /auth/me returns 401, session is unauthenticated (guest / expired)
      if (isAuthMe) {
        auth.clearUserState()
        throw new Error("Unauthenticated session.")
      }

      // If login failed, surface invalid credentials message without redirecting
      if (isLoginEndpoint) {
        let errorMessage = "Invalid username or password."
        try {
          const body = await res.json()
          errorMessage = body?.message || body?.error || errorMessage
        } catch {}
        throw new Error(errorMessage)
      }

      // For any other protected endpoint, session has expired
      const wasLoggedIn = auth.isAuthenticated
      auth.clearUserState()

      // Redirect to login only if not already on guest auth pages to avoid redirect loops
      const currentRouteName = router.currentRoute.value.name
      if (currentRouteName !== "register" && currentRouteName !== "otp") {
        router.push({
          name: "register",
          query: wasLoggedIn ? { redirect: router.currentRoute.value.fullPath } : undefined,
        })
      }

      throw new Error("Session expired. Please log in again.")
    }

    // ─── 403 Forbidden Handling ────────────────────────────────────────────
    if (res.status === 403) {
      // If CSRF rejected on a mutating request, attempt a single refresh and retry
      if (mutatingMethods.includes(method) && !options._csrfRetried) {
        console.warn(`[Security] 403 Forbidden on ${method} ${url}. Retrying with refreshed CSRF token...`)
        const refreshedToken = await fetchServerCsrf()
        if (refreshedToken) {
          return api<T>(url, {
            ...options,
            _csrfRetried: true,
            headers: {
              ...options.headers,
              "X-XSRF-TOKEN": refreshedToken,
            },
          })
        }
      }

      console.warn(`[Security] 403 Forbidden on ${url}. Access denied or CSRF rejected.`)
      let errorMessage = "Access denied. You do not have permission for this resource."
      try {
        const body = await res.json()
        errorMessage = body?.message || body?.error || errorMessage
      } catch {}
      // Note: We do NOT log the user out on 403.
      throw new Error(errorMessage)
    }

    // ─── Other Errors (4xx, 5xx) ───────────────────────────────────────────
    let errorMessage = `API error ${res.status} on ${url}`
    try {
      const body = await res.json()
      errorMessage = body?.message || body?.error || errorMessage
    } catch {}

    throw new Error(errorMessage)
  } catch (err: any) {
    const isExpectedGuestAuth = url.includes("/auth/me") && err?.message === "Unauthenticated session."
    if (!isExpectedGuestAuth) {
      if (import.meta.env.PROD) {
        console.error(`[API Error] ${method} ${url}: ${err?.message || "Request failed"}`)
      } else {
        console.error(`[API Error] ${method} ${targetUrl}:`, err)
      }
    }
    throw err
  }
}
