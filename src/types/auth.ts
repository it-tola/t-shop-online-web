import type { UserRole } from "./user"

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
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  avatar?: string
  gender: number;
  role: UserRole
  isOtpVerified: boolean
  accessToken: string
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
  role: string;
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
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    role: string;
  };
  accessToken: string;
  refreshToken: string;
  isOtpVerified: boolean;
}
