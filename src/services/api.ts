import { useAuthStore } from "../stores/auth.store"
import { env } from "../environments/environment"

// ─── Core API Client ───────────────────────────────────────────────────────────
// • Uses BASE_URL from environment (never hardcoded)
// • Attaches Bearer token from in-memory store on every request
// • On 401 → silently refreshes token once → retries the original request
// • On second 401 → logs out and redirects to /login

export async function api<T> (
  url: string,
  options: RequestInit = {},
  _isRetry = false        // internal flag — prevents infinite refresh loop
): Promise<T>
{
  const auth = useAuthStore()

  // ── Build headers ──────────────────────────────────────────────────────────
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...( options.headers as Record<string, string> )
  }

  const token = auth.getToken()
  if ( token )
  {
    headers.Authorization = `Bearer ${ token }`
  }

  // ── Execute request ────────────────────────────────────────────────────────
  const res = await fetch( env.apiBaseUrl + url, {
    ...options,
    credentials: "include",   // always include cookies (needed for refresh flow)
    headers
  } )

  // ── Happy path ─────────────────────────────────────────────────────────────
  if ( res.ok )
  {
    return res.json() as Promise<T>
  }

  // ── 401 → attempt one silent token refresh then retry ─────────────────────
  if ( res.status === 401 && !_isRetry )
  {
    if ( !env.isProd )
      console.warn( `[api] 401 on ${ url } — attempting token refresh…` )

    const newToken = await auth.refreshAccessToken()

    if ( newToken )
    {
      // Retry the original request with the new token
      return api<T>( url, options, true /* _isRetry */ )
    }
    else
    {
      // Refresh also failed — redirect to login
      window.location.href = "/login"
      throw new Error( "Session expired. Redirecting to login." )
    }
  }

  // ── Other error statuses ───────────────────────────────────────────────────
  let errorMessage = `API error ${ res.status } on ${ url }`

  try
  {
    const body = await res.json()
    errorMessage = body?.message ?? errorMessage
  }
  catch
  {
    // response body was not JSON — keep the default message
  }

  throw new Error( errorMessage )
}