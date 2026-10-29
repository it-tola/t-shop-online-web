import { useAuthStore } from "../stores/auth.store"
import { api } from "./api"
import type { LoginRequest, RegisterRequest, SingleResponse, MultipleResponse } from "../types/auth"
import type { AuthUser, User, UserContent, Role } from "../types/user"
import type { AuthResponses } from "../types"
import { normalizeRole } from "../utils/security"
import { encryptData } from "../utils/decryptData"

export class AuthError extends Error {
  cause: unknown

  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = "AuthError"
    this.cause = cause
  }
}

/**
 * Normalizes raw backend user response into safe AuthUser model.
 */
function toAuthUser(raw: any): AuthUser {
  const id = String(raw?.id || raw?.userId || "")
  const role = normalizeRole(raw?.role) || ("ROLE_USER" as Role)

  let roles: Role[] = []
  if (Array.isArray(raw?.roles)) {
    roles = raw.roles
      .map((r: any) => normalizeRole(typeof r === "string" ? r : r?.name || r?.authority))
      .filter((r: Role | null): r is Role => r !== null)
  }
  if (roles.length === 0) {
    roles = [role]
  }

  return {
    id,
    userId: id,
    email: raw?.email || "",
    role,
    roles,
    firstName: raw?.firstName || "",
    lastName: raw?.lastName || null,
    phoneNumber: raw?.phoneNumber || null,
    avatar: raw?.avatar || null,
    gender: typeof raw?.gender === "number" ? raw.gender : 0,
    isOtpVerified: Boolean(raw?.isOtpVerified),
    provider: raw?.provider || null,
  }
}

/**
 * Performs server-side session login.
 * The Spring Boot backend writes an HttpOnly session cookie (JSESSIONID).
 */
export async function login(request: LoginRequest): Promise<AuthUser> {
  const auth = useAuthStore()
  auth.isLoading = true

  try {
    let body: string
    try {
      const encryptedPayload = await encryptData(JSON.stringify(request))
      body = JSON.stringify({ payload: encryptedPayload })
    } catch {
      body = JSON.stringify({
        phoneNumber: request.phoneNumber,
        password: request.password,
      })
    }

    const response = await api<any>("/auth/login", {
      method: "POST",
      body,
    })

    const rawData = response?.data || response
    const user = toAuthUser(rawData)

    auth.setUser(user)
    return user
  } catch (err: any) {
    auth.clearUserState()
    const message =
      err?.response?.data?.message ||
      err?.message ||
      "Login failed. Please check your credentials."

    throw new AuthError(message, err)
  } finally {
    auth.isLoading = false
  }
}

/**
 * Registers a new user.
 */
export async function register(request: RegisterRequest): Promise<any> {
  try {
    return await api<any>("/auth/register", {
      method: "POST",
      body: JSON.stringify(request),
    })
  } catch (err) {
    throw new AuthError("Registration failed", err)
  }
}

/**
 * Fetches the currently authenticated user session from GET /auth/me.
 */
export async function fetchMe(): Promise<AuthUser> {
  const auth = useAuthStore()

  try {
    const response = await api<SingleResponse<any> | any>("/auth/me")
    const rawData = response?.data || response
    const user = toAuthUser(rawData)

    auth.setUser(user)
    return user
  } catch (err: any) {
    auth.clearUserState()
    throw new AuthError(err?.message || "Failed to fetch user session", err)
  }
}

/**
 * Performs server-side session logout.
 * Calls backend POST /auth/logout to invalidate JSESSIONID, then clears client state.
 */
export async function logout(): Promise<void> {
  const auth = useAuthStore()

  try {
    await api<void>("/auth/logout", {
      method: "POST",
    })
  } catch (err) {
    console.warn("[Auth] Backend logout warning:", err)
  } finally {
    auth.logout()
  }
}

// ─── Email & Phone OTP ────────────────────────────────────────────────────────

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

export async function googleSignIn(token: string): Promise<SingleResponse<AuthResponses>> {
  const response = await api<SingleResponse<AuthResponses>>(`/auth/google`, {
    method: "POST",
    body: JSON.stringify({ token, credential: token }),
  })
  if (!response) throw new Error("Google login failed")
  return response
}

export async function fetchAllUsers(page: number = 0, size: number = 10): Promise<MultipleResponse<UserContent>> {
  const query = `page=${page}&size=${size}`
  const response = await api<MultipleResponse<UserContent>>(`/auth/viewAll?${query}`)
  if (!response) throw new Error("Failed to fetch users")
  return response
}
