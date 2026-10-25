import type { MultipleResponse } from "./auth"

/**
 * Standardized application roles.
 */
export type AppRole =
	| "ADMIN"
	| "USER"
	| "SUPERVISOR"
	| "MANAGER"
	| "AUDIT"
	| "DBA"
	| "SALE"

/**
 * Supported UserRole representations, including Spring Security ROLE_ prefix variants.
 */
export type UserRole =
	| AppRole
	| "ROLE_ADMIN"
	| "ROLE_USER"
	| "ROLE_SUPERVISOR"
	| "ROLE_MANAGER"
	| "ROLE_AUDIT"
	| "ROLE_DBA"
	| "ROLE_SALE"
	| "ROLE_SALES"
	| "ROLE_SUPER_ADMIN"
	| string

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
	/**
	 * @deprecated SECURITY WARNING: Backend must NOT expose active tokens in user listings.
	 * This field is retained only for backward-compatibility with existing legacy payloads.
	 */
	accessToken?: string
	/**
	 * @deprecated SECURITY WARNING: Backend must NOT expose refresh tokens in user listings.
	 */
	refreshToken?: string
}

export type UserListResponse = MultipleResponse<UserContent>
