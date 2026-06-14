export type UserRole = "ROLE_ADMIN" | "ROLE_USER"

export interface User
{
	id: string
	firstName: string
	lastName: string
	phoneNumber: string
	email: string
	gender: number
	role: UserRole
	isOtpVerified: boolean
}
