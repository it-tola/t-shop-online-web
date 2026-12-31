import { useAuthStore } from "../stores/auth.store";
import { api, fetchServerCsrf } from "./api";
import type {
  LoginRequest,
  LoginResult,
  RegisterRequest,
  SingleResponse,
  MultipleResponse,
  ChangePasswordRequest,
  ChangeEmailRequest,
} from "../types/auth";
import type { AuthUser, UserContent, Role } from "../types/user";
import type { AuthResponses } from "../types";
import { normalizeRole } from "../utils/security";

export type { LoginResult };

export class AuthError extends Error {
  cause: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "AuthError";
    this.cause = cause;
  }
}

/**
 * Returns a human-readable device name (e.g. 'Chrome on Windows', 'Safari on iOS').
 */
export function getDeviceName(): string {
  if (typeof navigator === "undefined") return "Web Browser";
  const ua = navigator.userAgent;
  let browser = "Browser";
  if (ua.includes("Firefox")) browser = "Firefox";
  else if (ua.includes("SamsungBrowser")) browser = "Samsung Internet";
  else if (ua.includes("Chrome")) browser = "Chrome";
  else if (ua.includes("Safari")) browser = "Safari";
  else if (ua.includes("Edge")) browser = "Edge";

  let os = "Device";
  if (ua.includes("Win")) os = "Windows";
  else if (ua.includes("Mac")) os = "macOS";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  else if (ua.includes("Linux")) os = "Linux";

  return `${browser} on ${os}`;
}

/**
 * Normalizes raw backend user response into safe AuthUser model.
 */
function toAuthUser(raw: any): AuthUser {
  const id = String(raw?.id || raw?.userId || "");
  const role = normalizeRole(raw?.role) || ("ROLE_USER" as Role);

  let roles: Role[] = [];
  if (Array.isArray(raw?.roles)) {
    roles = raw.roles
      .map((r: any) =>
        normalizeRole(typeof r === "string" ? r : r?.name || r?.authority),
      )
      .filter((r: Role | null): r is Role => r !== null);
  }
  if (roles.length === 0) {
    roles = [role];
  }

  const isVerified = raw?.status === "ACTIVE" || Boolean(raw?.isOtpVerified);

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
    gender:
      typeof raw?.gender === "number"
        ? raw.gender
        : raw?.gender === "FEMALE"
          ? 1
          : 0,
    isOtpVerified: isVerified,
    status: raw?.status || (isVerified ? "ACTIVE" : "PENDING"),
    ipAddress: raw?.ipAddress || null,
    deviceName: raw?.deviceName || null,
    provider: raw?.provider || null,
    supportChatEnabled: raw?.supportChatEnabled === true,
    // Keep profile fields already defined by the API model instead of silently
    // discarding them while normalizing the auth response.
    address: typeof raw?.address === "string" ? raw.address : null,
    addresses: Array.isArray(raw?.addresses) ? raw.addresses : [],
  };
}

/**
 * 1. Register User (POST /api/v1/auth/register)
 * Creates new user with status: PENDING and role: ROLE_USER.
 */
export async function register(request: RegisterRequest): Promise<any> {
  const deviceName = request.deviceName || getDeviceName();
  const genderStr =
    request.gender === 1 ||
    request.gender === "FEMALE" ||
    String(request.gender).toUpperCase() === "FEMALE"
      ? "FEMALE"
      : "MALE";

  // Plaintext payload to encrypt — DO NOT put turnstileToken here
  // (TurnstileFilter runs before decryption and needs turnstileToken at root or in headers)
  const payload: Record<string, any> = {
    email: request.email.trim(),
    phoneNumber: request.phoneNumber.trim(),
    password: request.password,
    firstName: request.firstName?.trim() || "",
    lastName: request.lastName?.trim() || "",
    gender: genderStr,
    role: request.role || "ROLE_USER",
    deviceName,
  };

  const headers: Record<string, string> = {
    "X-Device-Name": deviceName,
  };
  if (request.turnstileToken) {
    headers["CF-Turnstile-Response"] = request.turnstileToken;
    headers["cf-turnstile-response"] = request.turnstileToken;
  }

  try {
    return await api<any>("/auth/register", {
      method: "POST",
      headers,
      encrypt: true,
      turnstileToken: request.turnstileToken,
      body: JSON.stringify(payload),
    });
  } catch (err: any) {
    throw new AuthError(err?.message || "Registration failed", err);
  }
}

/**
 * 6. Login (POST /api/v1/auth/login)
 * Supports hybrid authentication:
 * - ROLE_ADMIN: Triggers MFA challenge (mfaRequired: true, mfaSessionToken). No session cookie until verified.
 * - ROLE_USER: Returns JWT accessToken and refreshToken.
 */
export async function login(request: LoginRequest): Promise<LoginResult> {
  const auth = useAuthStore();
  auth.isLoading = true;

  try {
    const deviceName = request.deviceName || getDeviceName();
    const identifier = request.phoneNumber.trim();

    // Plaintext payload to encrypt — DO NOT put turnstileToken here
    const payload: Record<string, any> = {
      phoneNumber: identifier,
      email: identifier.includes("@") ? identifier : undefined,
      password: request.password,
      deviceName,
      rememberMe: request.rememberMe ?? true,
    };

    const headers: Record<string, string> = {
      "X-Device-Name": deviceName,
    };
    if (request.turnstileToken) {
      headers["CF-Turnstile-Response"] = request.turnstileToken;
      headers["cf-turnstile-response"] = request.turnstileToken;
    }

    const response = await api<any>("/auth/login", {
      method: "POST",
      headers,
      encrypt: true,
      turnstileToken: request.turnstileToken,
      body: JSON.stringify(payload),
    });

    const rawData = response?.data || response;

    // Handle Admin MFA Challenge
    if (rawData?.mfaRequired) {
      return {
        ...rawData,
        mfaRequired: true,
        mfaSessionToken: rawData.mfaSessionToken,
        message:
          rawData.message ||
          "MFA verification required to complete admin login.",
        role: normalizeRole(rawData.role) || ("ROLE_ADMIN" as Role),
      };
    }

    // Handle User JWT / Standard Session (in-memory only, no localStorage)
    const user = toAuthUser(rawData);
    if (rawData?.accessToken) {
      auth.setTokens(rawData.accessToken, rawData.refreshToken);
    }

    let finalUser = user;
    if (user.role !== "ROLE_USER") {
      try {
        finalUser = await fetchMe();
      } catch {
        auth.setUser(user);
      }
    } else {
      auth.setUser(user);
    }

    return {
      ...finalUser,
      mfaRequired: false,
      accessToken: rawData?.accessToken,
      refreshToken: rawData?.refreshToken,
      user: finalUser,
    };
  } catch (err: any) {
    auth.clearUserState();
    const message =
      err?.response?.data?.message ||
      err?.message ||
      "Login failed. Please check your credentials.";

    throw new AuthError(message, err);
  } finally {
    auth.isLoading = false;
  }
}

/**
 * 7. Verify Admin MFA (POST /api/v1/auth/mfa/verify)
 * Validates OTP code against Redis challenge.
 * Sets HttpOnly JSESSIONID session cookie in browser.
 */
export async function verifyAdminMfa(
  mfaSessionToken: string,
  code: string,
  deviceName?: string,
): Promise<AuthUser> {
  const auth = useAuthStore();
  auth.isLoading = true;
  const dev = deviceName || getDeviceName();

  try {
    const response = await api<any>("/auth/mfa/verify", {
      method: "POST",
      headers: {
        "X-Device-Name": dev,
      },
      encrypt: true,
      body: JSON.stringify({
        mfaSessionToken: mfaSessionToken.trim(),
        code: code.trim(),
        deviceName: dev,
      }),
    });

    const rawData = response?.data || response;
    const user = toAuthUser(rawData);

    auth.setUser(user);
    return user;
  } catch (err: any) {
    const message = err?.message || "MFA verification failed";
    throw new AuthError(message, err);
  } finally {
    auth.isLoading = false;
  }
}

/**
 * 8. Refresh Token (POST /api/v1/auth/refresh)
 * Refreshes JWT access token for ROLE_USER.
 */
export async function refreshToken(
  providedRefreshToken?: string,
): Promise<any> {
  const auth = useAuthStore();
  const token = providedRefreshToken || auth.refreshToken;
  if (!token) {
    throw new AuthError("No refresh token available");
  }

  try {
    const response = await api<any>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken: token.trim() }),
    });

    const data = response?.data || response;
    if (data?.accessToken) {
      auth.setTokens(data.accessToken, data.refreshToken || token);
    }
    return data;
  } catch (err: any) {
    throw new AuthError(err?.message || "Failed to refresh token", err);
  }
}

/**
 * 3. Google Sign-In (POST /api/v1/auth/google)
 * Authenticates via Google OAuth ID Token (JWT). Sets JSESSIONID cookie.
 */

export async function googleSignIn(
  credential: string,
): Promise<SingleResponse<AuthResponses>> {
  const response = await api<SingleResponse<AuthResponses>>(`/auth/google`, {
    method: "POST",
    body: JSON.stringify({
      credential,
    }),
  });

  if (!response) {
    throw new Error("Google login failed");
  }

  return response;
}

/**
 * 4. Send Email OTP (POST /api/v1/auth/otp/email/send)
 * Sends 6-digit code to registered email address (5-min TTL).
 */
export async function sendEmailOtp(
  email: string,
  turnstileToken?: string,
): Promise<SingleResponse<any>> {
  try {
    const headers: Record<string, string> = {};
    if (turnstileToken) {
      headers["CF-Turnstile-Response"] = turnstileToken;
      headers["cf-turnstile-response"] = turnstileToken;
    }
    return await api<SingleResponse<any>>("/auth/otp/email/send", {
      method: "POST",
      headers,
      turnstileToken,
      body: JSON.stringify({
        email: email.trim(),
        ...(turnstileToken ? { turnstileToken } : {}),
      }),
    });
  } catch (err: any) {
    const message = err?.message || "Failed to send OTP to email";
    throw new AuthError(message, err);
  }
}

/**
 * 5. Verify Email OTP (POST /api/v1/auth/otp/email/verify)
 * Verifies 6-digit code and activates account (status: ACTIVE).
 */
export async function verifyEmailOtp(
  email: string,
  code: string,
  deviceName?: string,
  turnstileToken?: string,
): Promise<any> {
  const dev = deviceName || getDeviceName();
  try {
    const headers: Record<string, string> = {
      "X-Device-Name": dev,
    };
    if (turnstileToken) {
      headers["CF-Turnstile-Response"] = turnstileToken;
      headers["cf-turnstile-response"] = turnstileToken;
    }

    const response = await api<any>("/auth/otp/email/verify", {
      method: "POST",
      headers,
      encrypt: true,
      turnstileToken,
      body: JSON.stringify({
        email: email.trim(),
        code: code.trim(),
        otp: code.trim(),
        deviceName: dev,
      }),
    });
    return response?.data || response;
  } catch (err: any) {
    const message = err?.message || "Failed to verify email OTP code";
    throw new AuthError(message, err);
  }
}

/**
 * 6. Send SMS OTP (POST /api/v1/auth/otp/send)
 * Sends verification code to phone number.
 */
export async function sendPhoneOtp(
  phoneNumber: string,
  turnstileToken?: string,
): Promise<SingleResponse<any>> {
  try {
    const headers: Record<string, string> = {};
    if (turnstileToken) {
      headers["CF-Turnstile-Response"] = turnstileToken;
      headers["cf-turnstile-response"] = turnstileToken;
    }
    return await api<SingleResponse<any>>("/auth/otp/send", {
      method: "POST",
      headers,
      turnstileToken,
      body: JSON.stringify({
        phoneNumber: phoneNumber.trim(),
        ...(turnstileToken ? { turnstileToken } : {}),
      }),
    });
  } catch (err: any) {
    const message = err?.message || "Failed to send SMS OTP";
    throw new AuthError(message, err);
  }
}

/**
 * 7. Verify SMS OTP (POST /api/v1/auth/otp/verify)
 * Verifies SMS OTP code and activates account (status: ACTIVE).
 */
export async function verifyPhoneOtp(
  phoneNumber: string,
  code: string,
  deviceName?: string,
  turnstileToken?: string,
): Promise<any> {
  const dev = deviceName || getDeviceName();
  try {
    const headers: Record<string, string> = {
      "X-Device-Name": dev,
    };
    if (turnstileToken) {
      headers["CF-Turnstile-Response"] = turnstileToken;
      headers["cf-turnstile-response"] = turnstileToken;
    }

    const response = await api<any>("/auth/otp/verify", {
      method: "POST",
      headers,
      encrypt: true,
      turnstileToken,
      body: JSON.stringify({
        phoneNumber: phoneNumber.trim(),
        code: code.trim(),
        otp: code.trim(),
        deviceName: dev,
      }),
    });
    return response?.data || response;
  } catch (err: any) {
    const message = err?.message || "Failed to verify SMS OTP code";
    throw new AuthError(message, err);
  }
}

/**
 * Polymorphic helper to send OTP to either email or phone.
 */
export async function sendOtp(
  emailOrPhone: string,
  turnstileToken?: string,
): Promise<SingleResponse<any>> {
  if (emailOrPhone.includes("@")) {
    return sendEmailOtp(emailOrPhone, turnstileToken);
  }
  return sendPhoneOtp(emailOrPhone, turnstileToken);
}

/**
 * Polymorphic helper to verify OTP for either email or phone.
 */
export async function verifyOtp(
  emailOrPhone: string,
  code: string,
  deviceName?: string,
  turnstileToken?: string,
): Promise<any> {
  if (emailOrPhone.includes("@")) {
    return verifyEmailOtp(emailOrPhone, code, deviceName, turnstileToken);
  }
  return verifyPhoneOtp(emailOrPhone, code, deviceName, turnstileToken);
}

/**
 * 8. Current User Profile (GET /api/v1/auth/me)
 * Checks whether user has an active authenticated session.
 */
export async function fetchMe(): Promise<AuthUser> {
  const auth = useAuthStore();

  try {
    const response = await api<SingleResponse<any> | any>("/auth/me", {
      signal: AbortSignal.timeout(20_000),
    });
    const rawData = response?.data || response;
    const user = toAuthUser(rawData);

    auth.setUser(user);
    return user;
  } catch (err: any) {
    auth.clearUserState();
    throw new AuthError(err?.message || "Failed to fetch user session", err);
  }
}

/**
 * 10. Logout (POST /api/v1/auth/logout)
 * Invalidates session on server and deletes JSESSIONID cookie.
 */
export async function logout(): Promise<void> {
  const auth = useAuthStore();

  try {
    await api<void>("/auth/logout", {
      method: "POST",
    });
  } catch (err) {
    console.warn("[Auth] Backend logout warning:", err);
  } finally {
    auth.clearUserState();
  }
}

/**
 * 11. Admin: View All Users (GET /api/v1/auth/viewAll)
 * Retrieves paginated list of all users. Restricted to ROLE_ADMIN.
 */
export async function fetchAllUsers(
  page: number = 0,
  size: number = 10,
): Promise<MultipleResponse<UserContent>> {
  const query = `page=${page}&size=${size}`;
  const response = await api<MultipleResponse<UserContent>>(
    `/auth/viewAll?${query}`,
  );
  if (!response) throw new Error("Failed to fetch users");
  return response;
}

export async function updateSupportChatAccess(
  adminUserId: string,
  enabled: boolean,
): Promise<{ userId: string; supportChatEnabled: boolean }> {
  const response = await api<any>(
    `/admin/users/${encodeURIComponent(adminUserId)}/support-chat-access`,
    {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    },
  );
  return response?.data || response;
}

/**
 * 12. Admin: Find User by Email (POST /api/v1/auth/find-user)
 * Finds user profile by email address.
 */
export async function findUserByEmail(
  email: string,
): Promise<SingleResponse<UserContent>> {
  try {
    return await api<SingleResponse<UserContent>>("/auth/find-user", {
      method: "POST",
      body: JSON.stringify({ email: email.trim() }),
    });
  } catch (err: any) {
    throw new AuthError(err?.message || "Failed to find user", err);
  }
}

/**
 * 10. Get CSRF Token (GET /api/v1/auth/csrf)
 */
export async function fetchCsrfToken(): Promise<string | null> {
  return await fetchServerCsrf();
}

/**
 * 12. Re-Authenticate Sensitive Actions (POST /api/v1/auth/re-authenticate)
 * Verifies current password and grants 5-minute Redis authorization window.
 */
export async function reAuthenticate(password: string): Promise<any> {
  try {
    return await api<any>("/auth/re-authenticate", {
      method: "POST",
      encrypt: true,
      body: JSON.stringify({ password }),
    });
  } catch (err: any) {
    throw new AuthError(err?.message || "Re-authentication failed", err);
  }
}

/**
 * 13. Change Password (POST /api/v1/auth/change-password)
 * Updates password and revokes all active admin sessions across servers.
 */
export async function changePassword(
  payload: ChangePasswordRequest,
): Promise<any> {
  try {
    return await api<any>("/auth/change-password", {
      method: "POST",
      encrypt: true,
      body: JSON.stringify(payload),
    });
  } catch (err: any) {
    throw new AuthError(err?.message || "Password change failed", err);
  }
}

/**
 * 14. Change Email (POST /api/v1/auth/change-email)
 * Verifies current password and OTP sent to new email address.
 */
export async function changeEmail(payload: ChangeEmailRequest): Promise<any> {
  try {
    return await api<any>("/auth/change-email", {
      method: "POST",
      encrypt: true,
      body: JSON.stringify(payload),
    });
  } catch (err: any) {
    throw new AuthError(err?.message || "Email change failed", err);
  }
}
