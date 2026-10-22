import type { MultipleResponse } from "./auth"

export type UserRole = "ROLE_ADMIN" | "ROLE_USER"

export interface User
{
	id: string
	firstName: string
	lastName: string | null
	phoneNumber: string | null
	email: string
	gender: number
	role: UserRole
	isOtpVerified: boolean
	avatar?: string | null
}

export interface UserContent {
	userId: string
	firstName: string
	lastName: string | null
	email: string
	phoneNumber: string | null
	avatar: string | null
	provider: string | null
	role: UserRole | string
	status: 'ACTIVE' | 'INACTIVE' | string
	accessToken?: string
	refreshToken?: string
}

export type UserListResponse = MultipleResponse<UserContent>

