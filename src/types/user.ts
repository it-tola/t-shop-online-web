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
