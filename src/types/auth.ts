import type { Role, UserRole, AuthUser } from "./user"

export type { Role, AuthUser }

export interface SingleResponse<T>
{
  data: T
  message?: string
  success: boolean
}

export interface MultipleResponse<T>
{
  success: boolean
  status: number
  message: string
  content: T[]

  number: number
  size: number
  totalPage: number
  totalElements: number

  hasNext: boolean
  hasPrevious: boolean
  timeStamp: string
}

export interface AuthResponse
{
  userId: string
  id?: string
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  avatar?: string
  gender: number
  role: Role
  roles?: Role[]
  isOtpVerified: boolean
  /**
   * Tokens are not stored by the client in BFF session authentication.
   * Retained as optional only for backward compatibility with legacy endpoints.
   */
  accessToken?: string
  refreshToken?: string
}

export interface LoginRequest
{
  phoneNumber: string
  password: string
}

export interface RegisterRequest
{
  firstName: string
  lastName: string
  phoneNumber: string
  email: string
  password: string
  gender?: number
  role: string
}

export interface VerifyOtpRequest
{
  email?: string
  phoneNumber?: string
  code: string
}

export interface SendEmailOtpRequest
{
  email: string
}

export interface AuthSession
{
  user: AuthUser
  isOtpVerified: boolean
}
