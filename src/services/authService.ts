import { useAuthStore } from "../stores/auth.store"
import { api } from "./api"
import type { AuthResponse, LoginRequest, RegisterRequest, SingleResponse } from "../types/auth"
import type { User } from "../types/user"
import type { AuthResponses } from "../types"
// ─── Login ───────────────────────────────────────────────────────────────────

// export async function login ( request: LoginRequest ): Promise<SingleResponse<AuthResponse>>
// {
//   let data: SingleResponse<AuthResponse>
//   try
//   {
//     data = await api<SingleResponse<AuthResponse>>( "/auth/login", {
//       method: "POST",
//       body: JSON.stringify( request ),
//     } )
//   } catch ( err )
//   {
//     throw new AuthError( "login failed", err )
//   }

//   const auth = useAuthStore()

//   const user: User = {
//     id: data.data.userId,
//     firstName: data.data.firstName,
//     lastName: data.data.lastName,
//     phoneNumber: data.data.phoneNumber,
//     email: data.data.email,
//     gender: data.data.gender,
//     role: data.data.role,
//     isOtpVerified: data.data.isOtpVerified,
//   }

//   auth.setAuth( user, data.data.accessToken, data.data.refreshToken ?? "" )

//   return data
// }

export async function login(request: LoginRequest): Promise<AuthResponse> {
  let data: AuthResponse
  try {
    data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(request),
    })
  } catch (err) {
    throw new AuthError("login failed", err)
  }
  const auth = useAuthStore()
  const user: User = {
    id: data.userId,
    firstName: data.firstName,
    lastName: data.lastName,
    phoneNumber: data.phoneNumber,
    email: data.email,
    gender: data.gender,
    role: data.role,
    isOtpVerified: data.isOtpVerified,
  }
  auth.setAuth(user, data.accessToken, data.refreshToken ?? "")
  return data
}

export async function register ( request: RegisterRequest ): Promise<AuthResponse>
{
  try
  {
    return await api<AuthResponse>( "/auth/register", {
      method: "POST",
      body: JSON.stringify( request ),
    } )
  } catch ( err )
  {
    throw new AuthError( "Registration failed", err )
  }
}

// ─── Fetch current user ───────────────────────────────────────────────────────
// Call this after login to populate firstName, lastName, etc.

export async function fetchMe (): Promise<User>
{
  try
  {
    const data = await api<SingleResponse<User>>( "/auth/me" )
    const auth = useAuthStore()

    if ( auth.user )
    {
      auth.user = { ...auth.user, ...data.data }
      auth._persistSession()
    }

    return data.data
  } catch ( err )
  {
    throw new AuthError( "Failed to fetch user profile", err )
  }
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logout (): Promise<void>
{
  useAuthStore().logout()
}

// ─── OTP Send & Verify ────────────────────────────────────────────────────────

export async function sendOtp ( phoneNumber: string ): Promise<SingleResponse<any>>
{
  try
  {
    return await api<SingleResponse<any>>( "/auth/send-otp", {
      method: "POST",
      body: JSON.stringify( { phoneNumber } ),
    } )
  } catch ( err )
  {
    throw new AuthError( "Failed to send OTP", err )
  }
}

export async function verifyOtp ( phoneNumber: string, code: string ): Promise<string>
{
  try
  {
    const response = await api<SingleResponse<any>>( "/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify( { phoneNumber, code } ),
    } )
    return response.message || "OTP verified successfully"
  } catch ( err )
  {
    throw new AuthError( "Failed to verify OTP", err )
  }
}


export class AuthError extends Error
{
  cause: unknown

  constructor( message: string, cause?: unknown )
  {
    super( message )
    this.name = "AuthError"
    this.cause = cause
  }
}

export async function googleSignIn ( token: string ): Promise<SingleResponse<AuthResponses>>
{
  const response = await api<SingleResponse<AuthResponses>>( `/auth/google`,
    {
      method: "POST",
      body: JSON.stringify( { token: token } )
    }
  )
  if ( !response ) throw new Error( "Google login failed" )
  return response

}