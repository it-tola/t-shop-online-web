import { useAuthStore } from "../stores/auth.store"
import { api } from "./api"
import type { AuthResponse, LoginRequest, RegisterRequest, SingleResponse } from "../types/auth"
import type { User, UserContent } from "../types/user"
import type { AuthResponses } from "../types"
import type { MultipleResponse } from "../types/auth"
import { encryptData } from "../utils/decryptData"

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const encryptedPayload = await encryptData(JSON.stringify(request))
  try {
    const response = await api<any>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ payload: encryptedPayload }),
    })

    const data: AuthResponse = response.data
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

    auth.setAuth(
      user,
      data.accessToken,
      data.refreshToken ?? ""
    )

    return data

  } catch (err: any) {
    const message =
      err?.response?.data?.message ||
      err?.message ||
      "Login failed. Please try again."

    throw new AuthError(message, err)
  }
}

export async function register(request: RegisterRequest): Promise<AuthResponse> {
  try {
    return await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(request),
    })
  } catch (err) {
    throw new AuthError("Registration failed", err)
  }
}

export async function fetchMe(): Promise<User> {
  try {
    const data = await api<SingleResponse<User>>("/auth/me")
    const auth = useAuthStore()

    if (auth.user) {
      const mergedUser = { ...auth.user, ...data.data } as any
      if (!mergedUser.id && mergedUser.userId) {
        mergedUser.id = mergedUser.userId
      }
      if (!mergedUser.userId && mergedUser.id) {
        mergedUser.userId = mergedUser.id
      }
      auth.user = mergedUser
      auth._persistSession()
    }

    return data.data
  } catch (err) {
    throw new AuthError("Failed to fetch user profile", err)
  }
}

export async function logout(): Promise<void> {
  useAuthStore().logout()
}

// ─── Email OTP Send & Verify ──────────────────────────────────────────────────

export async function sendEmailOtp(email: string): Promise<SingleResponse<any>> {
  try {
    return await api<SingleResponse<any>>("/auth/otp/email/send", {
      method: "POST",
      body: JSON.stringify({ email: email.trim() }),
    })
  } catch (err: any) {
    const message = err?.message || "Failed to send OTP to email"
    throw new AuthError(message, err)
  }
}

export async function verifyEmailOtp(email: string, code: string): Promise<string> {
  try {
    const response = await api<any>("/auth/otp/email/verify", {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), code: code.trim() }),
    })
    return response?.message || response?.data || "Email verified successfully"
  } catch (err: any) {
    const message = err?.message || "Failed to verify OTP code"
    throw new AuthError(message, err)
  }
}

export async function sendOtp(emailOrPhone: string): Promise<SingleResponse<any>> {
  if (emailOrPhone.includes("@")) {
    return sendEmailOtp(emailOrPhone)
  }
  try {
    return await api<SingleResponse<any>>("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ phoneNumber: emailOrPhone }),
    })
  } catch (err: any) {
    throw new AuthError(err?.message || "Failed to send OTP", err)
  }
}

export async function verifyOtp(emailOrPhone: string, code: string): Promise<string> {
  if (emailOrPhone.includes("@")) {
    return verifyEmailOtp(emailOrPhone, code)
  }
  try {
    const response = await api<SingleResponse<any>>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ phoneNumber: emailOrPhone, code }),
    })
    return response.message || "OTP verified successfully"
  } catch (err: any) {
    throw new AuthError(err?.message || "Failed to verify OTP", err)
  }
}


export class AuthError extends Error {
  cause: unknown

  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = "AuthError"
    this.cause = cause
  }
}

export async function googleSignIn(token: string): Promise<SingleResponse<AuthResponses>> {
  const response = await api<SingleResponse<AuthResponses>>(`/auth/google`,
    {
      method: "POST",
      body: JSON.stringify({ token: token })
    }
  )
  if (!response) throw new Error("Google login failed")
  return response

}

export async function fetchAllUsers(page: number = 0, size: number = 10): Promise<MultipleResponse<UserContent>> {
  const query = `page=${page}&size=${size}`
  const response = await api<MultipleResponse<UserContent>>(`/auth/viewAll?${query}`)
  if (!response) throw new Error("Failed to fetch users")
  return response
}