import { useAuthStore } from "../stores/auth.store"
import { env } from "../environments/environment"
import router from "../router/app.route"

export async function api<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const auth = useAuthStore()

  const isFormData = options.body instanceof FormData

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string>),
  }

  if (auth.token) {
    headers.Authorization = `Bearer ${auth.token}`
  }

  const targetUrl = env.apiBaseUrl + url

  try {
    // console.log(`[API Request] ${ options.method || 'GET' } -> ${ targetUrl }`)

    const res = await fetch(targetUrl, {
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

    if (res.status === 401) {
      let errorMessage = ""
      try {
        const body = await res.json()
        errorMessage = body?.message || body?.error || ""
      } catch { }

      const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/verify') || url.includes('/auth/send-otp')

      if (!isAuthEndpoint) {
        const wasLoggedIn = auth.isLoggedIn
        auth.logout()
        if (wasLoggedIn) {
          router.push({ name: "register" })
        }
        throw new Error(errorMessage || "Session expired. Please log in again.")
      } else {
        throw new Error(errorMessage || "Invalid username or password.")
      }
    }

    let errorMessage = `API error ${res.status} on ${url}`
    try {
      const body = await res.json()
      errorMessage = body?.message || body?.error || errorMessage
    } catch {
      console.log("error parsing error body");
    }

    throw new Error(errorMessage)
  } catch (err: any) {
    console.error(`[API Error] ${options.method || 'GET'} ${targetUrl}:`, err)
    throw err
  }
}