import type { MultipleResponse } from "./auth";

/**
 * The 8 authoritative roles defined by Spring Boot backend.
 */
export type Role =
  | "ROLE_ADMIN"
  | "ROLE_USER"
  | "ROLE_SUPERVISOR"
  | "ROLE_MANAGER"
  | "ROLE_AUDIT"
  | "ROLE_DBA"
  | "ROLE_SALE"
  | "ROLE_SUPER_ADMIN";

/**
 * Standardized application roles without the ROLE_ prefix.
 */
export type AppRole =
  | "ADMIN"
  | "USER"
  | "SUPERVISOR"
  | "MANAGER"
  | "AUDIT"
  | "DBA"
  | "SALE"
  | "SUPER_ADMIN";

/**
 * Supported UserRole representations, including Spring Security ROLE_ prefix variants.
 */
export type UserRole = Role | AppRole | string;

/**
 * Safe authenticated user profile representation.
 * In Spring Boot BFF session auth, tokens and session IDs are never stored in the browser.
 */
export interface AuthUser {
  id: string;
  userId?: string;
  email: string;
  role: Role;
  roles?: Role[];
  firstName?: string;
  lastName?: string | null;
  phoneNumber?: string | null;
  avatar?: string | null;
  gender?: number | string;
  isOtpVerified?: boolean;
  status?: string;
  ipAddress?: string | null;
  deviceName?: string | null;
  provider?: string | null;
  supportChatEnabled?: boolean;
  address?: string | null;
  addresses?: UserAddressItem[];
}

export interface User extends AuthUser {
  firstName: string;
  lastName: string | null;
  phoneNumber: string | null;
  gender: number;
  role: Role;
  isOtpVerified: boolean;
}

export interface UserAddressItem {
  id: string;
  recipientName?: string | null;
  phoneNumber?: string | null;
  address: string;
  isDefault?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  userId?: string;
}

export interface UserContent {
  id?: string;
  userId: string;
  firstName: string;
  lastName: string | null;
  email: string;
  phoneNumber: string | null;
  avatar?: string | null;
  provider?: string | null;
  supportChatEnabled?: boolean;
  role: Role | UserRole;
  status: "ACTIVE" | "INACTIVE" | string;
  ipAddress?: string | null;
  deviceName?: string | null;
  address?: string | null;
  addresses?: UserAddressItem[];
}

export type UserListResponse = MultipleResponse<UserContent>;
