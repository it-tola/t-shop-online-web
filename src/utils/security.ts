import type { Role, AppRole } from "../types/user.ts"

/**
 * Extracts CSRF token from a raw cookie string (e.g. document.cookie).
 */
export function extractCsrfTokenFromCookie(cookieStr?: string | null): string | null {
  if (!cookieStr) return null
  const match = cookieStr.match(/(?:^|;\s*)(?:XSRF-TOKEN|CSRF-TOKEN)=([^;]+)/)
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1])
    } catch {
      return match[1]
    }
  }
  return null
}

/**
 * The 8 authoritative roles defined by Spring Boot backend.
 */
export const VALID_ROLES: readonly Role[] = [
  "ROLE_ADMIN",
  "ROLE_USER",
  "ROLE_SUPERVISOR",
  "ROLE_MANAGER",
  "ROLE_AUDIT",
  "ROLE_DBA",
  "ROLE_SALE",
  "ROLE_SUPER_ADMIN",
] as const

/**
 * Roles considered to have administrative/staff privileges.
 * In SkinCareStore, all roles except ROLE_USER are staff roles.
 */
export const STAFF_ROLES: readonly Role[] = [
  "ROLE_SUPER_ADMIN",
  "ROLE_ADMIN",
  "ROLE_SUPERVISOR",
  "ROLE_MANAGER",
  "ROLE_AUDIT",
  "ROLE_DBA",
  "ROLE_SALE",
] as const

/**
 * Normalizes any role representation into the authoritative Spring Security Role format (e.g. 'ROLE_ADMIN').
 * Accepts: 'ROLE_ADMIN', 'ADMIN', 'admin', 'role_admin', 'ROLE_SALES', 'superadmin', etc.
 */
export function normalizeRole(role?: string | null): Role | null {
  if (!role || typeof role !== "string") return null

  let cleaned = role.trim().toUpperCase()

  // Ensure prefix
  if (!cleaned.startsWith("ROLE_")) {
    cleaned = `ROLE_${cleaned}`
  }

  // Handle common aliases/plurals
  if (cleaned === "ROLE_SALES") cleaned = "ROLE_SALE"
  if (cleaned === "ROLE_SUPERADMIN") cleaned = "ROLE_SUPER_ADMIN"

  const match = VALID_ROLES.find((r) => r === cleaned)
  return match || null
}

/**
 * Returns the short name of a role without the ROLE_ prefix (e.g. 'ADMIN', 'SALE').
 */
export function toAppRole(role?: string | null): AppRole | null {
  const normalized = normalizeRole(role)
  if (!normalized) return null
  return normalized.replace(/^ROLE_/, "") as AppRole
}

/**
 * Checks if a given role is ROLE_SUPER_ADMIN.
 */
export function isSuperAdmin(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_SUPER_ADMIN"], false)
}

/**
 * Checks if a given role is ROLE_ADMIN or ROLE_SUPER_ADMIN.
 */
export function isAdmin(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_ADMIN", "ROLE_SUPER_ADMIN"], false)
}

/**
 * Checks if a given role is ROLE_MANAGER.
 */
export function isManager(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_MANAGER"], false)
}

/**
 * Checks if a given role is ROLE_SUPERVISOR.
 */
export function isSupervisor(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_SUPERVISOR"], false)
}

/**
 * Checks if a given role is ROLE_SALE.
 */
export function isSale(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_SALE"], false)
}

/**
 * Checks if a given role is ROLE_AUDIT.
 */
export function isAudit(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_AUDIT"], false)
}

/**
 * Checks if a given role is ROLE_DBA.
 */
export function isDba(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_DBA"], false)
}

/**
 * Checks if a given role is standard customer/user (ROLE_USER).
 */
export function isUser(role?: string | string[] | Role | Role[] | null): boolean {
  return hasAnyRole(role, ["ROLE_USER"], false)
}

/**
 * Checks if a given role has staff/administrative privileges.
 * Supports: ROLE_SUPER_ADMIN, ROLE_ADMIN, ROLE_SUPERVISOR, ROLE_MANAGER, ROLE_AUDIT, ROLE_DBA, ROLE_SALE.
 */
export function isStaffRole(role?: string | string[] | Role | Role[] | null): boolean {
  if (!role) return false

  const rolesToCheck = Array.isArray(role) ? role : [role]
  for (const r of rolesToCheck) {
    const normalized = normalizeRole(r)
    if (normalized && STAFF_ROLES.includes(normalized)) {
      return true
    }
  }

  return false
}

/**
 * Checks if a user's role (or roles array) matches any allowed role.
 * Role comparison is prefix-agnostic and case-insensitive.
 *
 * Inheritance rules:
 * - ROLE_SUPER_ADMIN always inherits access across all routes.
 * - If adminInherits is true, ROLE_ADMIN inherits access across staff routes.
 */
export function hasAnyRole(
  userRole: string | string[] | Role | Role[] | null | undefined,
  allowedRoles: Array<string | Role>,
  adminInherits = true
): boolean {
  if (!userRole) return false

  const userRolesList = Array.isArray(userRole) ? userRole : [userRole]
  const normalizedUserRoles = userRolesList
    .map((r) => normalizeRole(r))
    .filter((r): r is Role => r !== null)

  if (normalizedUserRoles.length === 0) return false

  // 1. ROLE_SUPER_ADMIN has full system access to everything
  if (normalizedUserRoles.includes("ROLE_SUPER_ADMIN")) {
    return true
  }

  // Normalize allowed roles
  const normalizedAllowed = allowedRoles
    .map((r) => normalizeRole(r))
    .filter((r): r is Role => r !== null)

  if (normalizedAllowed.length === 0) return false

  // 2. ROLE_ADMIN inherits access across staff routes if adminInherits is enabled
  if (adminInherits && normalizedUserRoles.includes("ROLE_ADMIN")) {
    const isStaffTarget = normalizedAllowed.some((r) => STAFF_ROLES.includes(r))
    if (isStaffTarget) {
      return true
    }
  }

  // 3. Exact role match
  return normalizedUserRoles.some((userR) => normalizedAllowed.includes(userR))
}

/**
 * Evaluates whether a user can access a route based on required roles.
 */
export function canAccessRoute(
  userRole: string | string[] | Role | Role[] | null | undefined,
  routeRoles?: Array<string | Role> | string | null
): boolean {
  if (!routeRoles) return true
  const allowed = Array.isArray(routeRoles) ? routeRoles : [routeRoles]
  if (allowed.length === 0) return true
  return hasAnyRole(userRole, allowed, true)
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
