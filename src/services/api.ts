import { useAuthStore } from "../stores/auth.store"
import { env } from "../environments/environment"

export async function api<T> (
  url: string,
  options: RequestInit = {},
): Promise<T>
{
  const auth = useAuthStore()

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...( options.headers as Record<string, string> ),
  }

  // ✅ Use the token getter directly (getToken() was removed from the store)
  // ✅ Add "Bearer " here — not in the store
  if ( auth.token )
  {
    headers.Authorization = `Bearer ${ auth.token }`
  }

  const res = await fetch( env.apiBaseUrl + url, {
    ...options,
    headers,
    // Note: credentials: "include" sends cookies cross-origin.
    // Remove it if you are using Bearer tokens exclusively — mixing both
    // can cause CORS preflight failures on some servers.
  } )

  if ( res.ok )
  {
    return res.json() as Promise<T>
  }

  if ( res.status === 401 )
  {
    auth.logout()
    window.location.href = "/register"
    throw new Error( "Session expired." )
  }

  let errorMessage = `API error ${ res.status } on ${ url }`
  try
  {
    const body = await res.json()
    errorMessage = body?.message ?? errorMessage
  } catch
  {
    // response body is not JSON — keep the default message
  }

  throw new Error( errorMessage )
}