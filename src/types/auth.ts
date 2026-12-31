import type { Role, AuthUser } from "./user";

export type { Role, AuthUser };

export interface SingleResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface MultipleResponse<T> {
  success: boolean;
  status: number;
  message: string;
  content: T[];

  number: number;
  size: number;
  totalPage: number;
  totalElements: number;

  hasNext: boolean;
  hasPrevious: boolean;
  timeStamp: string;
}

export interface AuthResponse {
  userId: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  avatar?: string;
  gender: number;
  role: Role;
  roles?: Role[];
  isOtpVerified: boolean;
  /**
   * Tokens are not stored by the client in BFF session authentication.
   * Retained as optional only for backward compatibility with legacy endpoints.
   */
  accessToken?: string;
  refreshToken?: string;
}

export interface LoginRequest {
  phoneNumber: string;
  password: string;
  deviceName?: string;
  rememberMe?: boolean;
  turnstileToken?: string;
}

export interface LoginResponseData {
  id: string;
  userId: string;
  email: string;
  phoneNumber?: string | null;
  firstName: string;
  lastName?: string | null;
  role: Role;
  status: string;
  mfaRequired?: boolean;
  mfaSessionToken?: string;
  message?: string;
  accessToken?: string;
  refreshToken?: string;
  ipAddress?: string;
  deviceName?: string;
}

export interface MfaVerifyRequest {
  mfaSessionToken: string;
  code: string;
  deviceName?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ReAuthenticateRequest {
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangeEmailRequest {
  password: string;
  newEmail: string;
  otpCode: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName?: string;
  phoneNumber: string;
  email: string;
  password: string;
  gender?: string | number;
  role?: string;
  deviceName?: string;
  turnstileToken?: string;
}

export interface VerifyOtpRequest {
  email?: string;
  phoneNumber?: string;
  code: string;
  deviceName?: string;
}

export interface SendEmailOtpRequest {
  email: string;
}

export interface SendPhoneOtpRequest {
  phoneNumber: string;
}

export interface FindUserRequest {
  email: string;
}

export interface AuthSession {
  user: AuthUser;
  isOtpVerified: boolean;
}

export interface LoginResult extends Partial<AuthUser> {
  mfaRequired?: boolean;
  mfaSessionToken?: string;
  message?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: AuthUser;
}
