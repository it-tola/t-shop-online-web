import { api } from "./api"
import { useAuthStore } from "../stores/auth.store"
import type { AuthResponse } from "../types/auth"
import type { User } from "../types/user"

// ─── Login ─────────────────────────────────────────────────────────────────────
export async function login ( email: string, password: string )
{
  const data = await api<AuthResponse>( "/auth/login", {
    method: "POST",
    body: JSON.stringify( { email, password } )
  } )

  const auth = useAuthStore()
  // Store user + access token in memory (refresh token is an httpOnly cookie)
  auth.setAuth( data.user, data.accessToken )

  return data
}

// ─── Register ──────────────────────────────────────────────────────────────────
export async function register ( email: string, password: string, name: string )
{
  const data = await api<AuthResponse>( "/auth/register", {
    method: "POST",
    body: JSON.stringify( { email, password, name } )
  } )

  return data
}

// ─── Get current user profile ──────────────────────────────────────────────────
export async function getMe ()
{
  return api<User>( "/auth/me" )
}

// ─── Logout ────────────────────────────────────────────────────────────────────
export async function logout ()
{
  try
  {
    // Tell server to invalidate the refresh-token cookie
    await api<void>( "/auth/logout", { method: "POST" } )
  }
  finally
  {
    const auth = useAuthStore()
    auth.logout()
    window.location.href = "/login"
  }
}