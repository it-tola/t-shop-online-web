import { jwtDecode } from "jwt-decode"
import type { AppRole, UserRole } from "../types/user"

/**
 * Standardized application roles supported by SkinCareStore.
 */
export const VALID_ROLES: readonly AppRole[] = [
  "ADMIN",
  "USER",
  "SUPERVISOR",
  "MANAGER",
  "AUDIT",
  "DBA",
  "SALE",
] as const

/**
 * Roles considered to have administrative/staff privileges.
 */
export const STAFF_ROLES: readonly AppRole[] = [
  "ADMIN",
  "SUPERVISOR",
  "MANAGER",
  "AUDIT",
  "DBA",
  "SALE",
] as const

/**
 * Decoded JWT claims structure.
 */
export interface JwtClaims {
  sub?: string
  role?: string
  roles?: string[] | string
  userId?: string
  email?: string
  iat?: number
  exp?: number
  [key: string]: unknown
}

/**
 * Normalizes any role representation (e.g. 'ROLE_ADMIN', 'role_admin', 'Admin', 'ROLE_SALES')
 * into the standardized AppRole format (e.g. 'ADMIN', 'SALE').
 */
export function normalizeRole(role?: string | null): AppRole | null {
  if (!role || typeof role !== "string") return null

  const cleaned = role.trim().toUpperCase().replace(/^ROLE_/, "")

  // Handle common plural aliases
  if (cleaned === "SALES") return "SALE"
  if (cleaned === "SUPER_ADMIN" || cleaned === "SUPERADMIN") return "ADMIN"

  const match = VALID_ROLES.find((r) => r === cleaned)
  return match || null
}

/**
 * Checks if a given role has staff/administrative privileges.
 */
export function isStaffRole(role?: string | null): boolean {
  const normalized = normalizeRole(role)
  if (!normalized) return false
  return STAFF_ROLES.includes(normalized)
}

/**
 * Checks if a user's role matches any allowed role.
 * Role comparison is prefix-agnostic and case-insensitive.
 * Note: 'ADMIN' role inherits access across staff views unless strictly restricted.
 */
export function hasAnyRole(
  userRole: string | null | undefined,
  allowedRoles: Array<string | AppRole>,
  adminInherits = true
): boolean {
  const normalizedUserRole = normalizeRole(userRole)
  if (!normalizedUserRole) return false

  // If admin inheritance is active and user is ADMIN, grant access to any staff route
  if (adminInherits && normalizedUserRole === "ADMIN") {
    return true
  }

  const normalizedAllowed = allowedRoles
    .map((r) => normalizeRole(r))
    .filter((r): r is AppRole => r !== null)

  return normalizedAllowed.includes(normalizedUserRole)
}

/**
 * Checks if a given JWT string is expired or malformed.
 * @param token Raw JWT string
 * @param clockSkewSeconds Tolerance window for network latency and clock drift (default 30s)
 */
export function isTokenExpired(
  token: string | null | undefined,
  clockSkewSeconds = 30
): boolean {
  if (!token || typeof token !== "string") return true

  try {
    const claims = jwtDecode<JwtClaims>(token)
    if (!claims || typeof claims.exp !== "number") {
      return true
    }

    const currentEpochSeconds = Math.floor(Date.now() / 1000)
    return claims.exp <= currentEpochSeconds + clockSkewSeconds
  } catch {
    // Malformed token or decode error -> treat as expired/untrusted
    return true
  }
}

/**
 * Safely extracts claims from a JWT string without verifying signature.
 * IMPORTANT: This is for client-side UX only. Backend MUST verify cryptographic signatures.
 */
export function extractTokenClaims(token: string | null | undefined): JwtClaims | null {
  if (!token || typeof token !== "string") return null

  try {
    return jwtDecode<JwtClaims>(token)
  } catch {
    return null
  }
}

/**
 * Validates whether the role stored in client state matches the signed claim in the JWT.
 * Detects client-side LocalStorage tampering where an attacker attempts to elevate privileges.
 */
export function verifyRoleIntegrity(
  token: string | null | undefined,
  claimedRole: string | null | undefined
): { isValid: boolean; authoritativeRole: AppRole | null } {
  if (!token) {
    return { isValid: false, authoritativeRole: null }
  }

  const claims = extractTokenClaims(token)
  if (!claims) {
    return { isValid: false, authoritativeRole: null }
  }

  // Extract role claim from token (Spring Security typically uses 'role', 'roles', or 'authorities')
  let tokenRoleString: string | null = null
  if (typeof claims.role === "string") {
    tokenRoleString = claims.role
  } else if (Array.isArray(claims.roles) && claims.roles.length > 0) {
    tokenRoleString = claims.roles[0]
  } else if (typeof (claims as any).authorities === "string") {
    tokenRoleString = (claims as any).authorities
  } else if (Array.isArray((claims as any).authorities) && (claims as any).authorities.length > 0) {
    const firstAuth = (claims as any).authorities[0]
    tokenRoleString = typeof firstAuth === "string" ? firstAuth : firstAuth?.authority || null
  }

  const normalizedTokenRole = normalizeRole(tokenRoleString)
  const normalizedClaimedRole = normalizeRole(claimedRole)

  if (!normalizedTokenRole) {
    // Token doesn't specify role -> fallback to claimed role but flagged
    return { isValid: true, authoritativeRole: normalizedClaimedRole }
  }

  // If claimed role exists and doesn't match the token role, tampering has occurred
  if (normalizedClaimedRole && normalizedTokenRole !== normalizedClaimedRole) {
    return { isValid: false, authoritativeRole: normalizedTokenRole }
  }

  return { isValid: true, authoritativeRole: normalizedTokenRole }
}

/**
 * HTML sanitizer to protect against DOM-based XSS when rendering user text.
 */
export function sanitizeHtml(str: string): string {
  if (!str) return ""
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
}

