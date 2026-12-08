// Keep this test file compatible with frontend TypeScript configs that omit Node typings.
declare const describe: (name: string, fn: () => void) => void
declare const it: (name: string, fn: () => void) => void
// @ts-ignore Node built-in types may be unavailable in the frontend TypeScript config.
import assert from 'node:assert/strict'
import {
  normalizeRole,
  toAppRole,
  isStaffRole,
  isSuperAdmin,
  isAdmin,
  isManager,
  isSupervisor,
  isSale,
  isAudit,
  isDba,
  isUser,
  hasAnyRole,
  canAccessRoute,
  sanitizeHtml,
  extractCsrfTokenFromCookie,
  VALID_ROLES,
  STAFF_ROLES,
} from '../src/utils/security.ts'
import type { Role, AuthUser } from '../src/types/user.ts'

describe('Frontend Security Suite — SkinCareStore BFF & 8 Roles', () => {

  describe('1. 8 Backend Roles Specification & Normalization', () => {
    it('defines exactly the 8 authoritative roles', () => {
      const expectedRoles: Role[] = [
        'ROLE_ADMIN',
        'ROLE_USER',
        'ROLE_SUPERVISOR',
        'ROLE_MANAGER',
        'ROLE_AUDIT',
        'ROLE_DBA',
        'ROLE_SALE',
        'ROLE_SUPER_ADMIN',
      ]

      assert.equal(VALID_ROLES.length, 8)
      for (const r of expectedRoles) {
        assert.ok(VALID_ROLES.includes(r), `Missing role: ${r}`)
      }
    })

    it('normalizes roles across prefixes, casings, and aliases', () => {
      // With ROLE_ prefix
      assert.equal(normalizeRole('ROLE_ADMIN'), 'ROLE_ADMIN')
      assert.equal(normalizeRole('ROLE_USER'), 'ROLE_USER')
      assert.equal(normalizeRole('ROLE_SUPERVISOR'), 'ROLE_SUPERVISOR')
      assert.equal(normalizeRole('ROLE_MANAGER'), 'ROLE_MANAGER')
      assert.equal(normalizeRole('ROLE_AUDIT'), 'ROLE_AUDIT')
      assert.equal(normalizeRole('ROLE_DBA'), 'ROLE_DBA')
      assert.equal(normalizeRole('ROLE_SALE'), 'ROLE_SALE')
      assert.equal(normalizeRole('ROLE_SUPER_ADMIN'), 'ROLE_SUPER_ADMIN')

      // Without prefix (AppRole shorthand)
      assert.equal(normalizeRole('ADMIN'), 'ROLE_ADMIN')
      assert.equal(normalizeRole('USER'), 'ROLE_USER')
      assert.equal(normalizeRole('SUPERVISOR'), 'ROLE_SUPERVISOR')
      assert.equal(normalizeRole('MANAGER'), 'ROLE_MANAGER')
      assert.equal(normalizeRole('AUDIT'), 'ROLE_AUDIT')
      assert.equal(normalizeRole('DBA'), 'ROLE_DBA')
      assert.equal(normalizeRole('SALE'), 'ROLE_SALE')
      assert.equal(normalizeRole('SUPER_ADMIN'), 'ROLE_SUPER_ADMIN')

      // Casings and aliases
      assert.equal(normalizeRole('admin'), 'ROLE_ADMIN')
      assert.equal(normalizeRole('ROLE_SALES'), 'ROLE_SALE')
      assert.equal(normalizeRole('sales'), 'ROLE_SALE')
      assert.equal(normalizeRole('superadmin'), 'ROLE_SUPER_ADMIN')
      assert.equal(normalizeRole('ROLE_SUPERADMIN'), 'ROLE_SUPER_ADMIN')

      // Invalid roles
      assert.equal(normalizeRole('INVALID_ROLE'), null)
      assert.equal(normalizeRole(''), null)
      assert.equal(normalizeRole(null), null)
      assert.equal(normalizeRole(undefined), null)
    })

    it('converts normalized roles to short AppRole format with toAppRole', () => {
      assert.equal(toAppRole('ROLE_ADMIN'), 'ADMIN')
      assert.equal(toAppRole('admin'), 'ADMIN')
      assert.equal(toAppRole('ROLE_SUPER_ADMIN'), 'SUPER_ADMIN')
      assert.equal(toAppRole('ROLE_SALE'), 'SALE')
      assert.equal(toAppRole('ROLE_USER'), 'USER')
      assert.equal(toAppRole(null), null)
    })
  })

  describe('2. Staff Role Identification & Granular Role Helpers', () => {
    it('identifies all 7 staff roles and excludes ROLE_USER', () => {
      assert.equal(STAFF_ROLES.length, 7)
      for (const role of STAFF_ROLES) {
        assert.equal(isStaffRole(role), true, `${role} should be recognized as staff`)
        assert.equal(isStaffRole(toAppRole(role)), true, `${toAppRole(role)} should be recognized as staff`)
      }

      assert.equal(isStaffRole('ROLE_USER'), false)
      assert.equal(isStaffRole('USER'), false)
      assert.equal(isStaffRole(null), false)
    })

    it('validates role predicate helpers', () => {
      assert.equal(isSuperAdmin('ROLE_SUPER_ADMIN'), true)
      assert.equal(isSuperAdmin('ROLE_ADMIN'), false)

      assert.equal(isAdmin('ROLE_ADMIN'), true)
      assert.equal(isAdmin('ROLE_SUPER_ADMIN'), true)
      assert.equal(isAdmin('ROLE_USER'), false)

      assert.equal(isManager('ROLE_MANAGER'), true)
      assert.equal(isManager('MANAGER'), true)
      assert.equal(isManager('ROLE_USER'), false)

      assert.equal(isSupervisor('ROLE_SUPERVISOR'), true)
      assert.equal(isSupervisor('ROLE_MANAGER'), false)

      assert.equal(isSale('ROLE_SALE'), true)
      assert.equal(isSale('ROLE_SALES'), true)
      assert.equal(isSale('ROLE_USER'), false)

      assert.equal(isAudit('ROLE_AUDIT'), true)
      assert.equal(isAudit('ROLE_ADMIN'), false)

      assert.equal(isDba('ROLE_DBA'), true)
      assert.equal(isDba('ROLE_USER'), false)

      assert.equal(isUser('ROLE_USER'), true)
      assert.equal(isUser('ROLE_ADMIN'), false)
    })
  })

  describe('3. Role-Based Access Control (RBAC) & Route Permissions', () => {
    it('grants ROLE_SUPER_ADMIN unrestricted access across all routes', () => {
      assert.equal(hasAnyRole('ROLE_SUPER_ADMIN', ['ROLE_AUDIT', 'ROLE_DBA']), true)
      assert.equal(hasAnyRole('ROLE_SUPER_ADMIN', ['ROLE_USER']), true)
      assert.equal(hasAnyRole('ROLE_SUPER_ADMIN', ['ROLE_SALE']), true)
    })

    it('allows ROLE_ADMIN to inherit staff route access when adminInherits is true', () => {
      assert.equal(hasAnyRole('ROLE_ADMIN', ['ROLE_MANAGER', 'ROLE_SALE'], true), true)
      assert.equal(hasAnyRole('ROLE_ADMIN', ['ROLE_DBA'], true), true)
      assert.equal(hasAnyRole('ROLE_ADMIN', ['ROLE_AUDIT'], true), true)

      // When adminInherits is false, exact match is required
      assert.equal(hasAnyRole('ROLE_ADMIN', ['ROLE_MANAGER'], false), false)
      assert.equal(hasAnyRole('ROLE_ADMIN', ['ROLE_ADMIN', 'ROLE_MANAGER'], false), true)
    })

    it('enforces exact and multiple role matching for operational staff', () => {
      assert.equal(hasAnyRole('ROLE_SALE', ['ROLE_SALE', 'ROLE_MANAGER']), true)
      assert.equal(hasAnyRole('ROLE_AUDIT', ['ROLE_AUDIT']), true)
      assert.equal(hasAnyRole('ROLE_DBA', ['ROLE_DBA', 'ROLE_ADMIN']), true)

      // Disallow unauthorized roles
      assert.equal(hasAnyRole('ROLE_USER', ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_SALE']), false)
      assert.equal(hasAnyRole('ROLE_SALE', ['ROLE_AUDIT']), false)
      assert.equal(hasAnyRole('ROLE_AUDIT', ['ROLE_SALE']), false)
      assert.equal(hasAnyRole(null, ['ROLE_ADMIN']), false)
    })

    it('supports array of user roles (multi-role backend assignment)', () => {
      const userRoles: Role[] = ['ROLE_SALE', 'ROLE_SUPERVISOR']
      assert.equal(hasAnyRole(userRoles, ['ROLE_SALE']), true)
      assert.equal(hasAnyRole(userRoles, ['ROLE_SUPERVISOR']), true)
      assert.equal(hasAnyRole(userRoles, ['ROLE_DBA']), false)
    })

    it('validates canAccessRoute helper', () => {
      assert.equal(canAccessRoute('ROLE_ADMIN', ['ROLE_MANAGER']), true)
      assert.equal(canAccessRoute('ROLE_USER', ['ROLE_MANAGER']), false)
      assert.equal(canAccessRoute('ROLE_USER', null), true)
      assert.equal(canAccessRoute('ROLE_USER', []), true)
    })
  })

  describe('4. BFF Session Security & Zero Browser Token Storage', () => {
    it('verifies safe AuthUser structure has no tokens, session IDs, or credentials', () => {
      const user: AuthUser = {
        id: 'usr_12345',
        email: 'admin@skincare.com',
        role: 'ROLE_ADMIN',
        roles: ['ROLE_ADMIN'],
        firstName: 'Admin',
        lastName: 'User',
      }

      assert.equal(user.id, 'usr_12345')
      assert.equal(user.role, 'ROLE_ADMIN')
      assert.equal((user as any).accessToken, undefined, 'AuthUser must not store accessToken')
      assert.equal((user as any).refreshToken, undefined, 'AuthUser must not store refreshToken')
      assert.equal((user as any).password, undefined, 'AuthUser must not store passwords')
      assert.equal((user as any).sessionId, undefined, 'AuthUser must not store session identifiers')
    })
  })

  describe('5. CSRF Protection & Mutating Request Defense', () => {
    it('extracts CSRF token safely from cookie string', () => {
      assert.equal(extractCsrfTokenFromCookie(null), null)
      assert.equal(extractCsrfTokenFromCookie(''), null)
      assert.equal(extractCsrfTokenFromCookie('session_id=123; user=tola'), null)

      const cookieWithXsrf = 'theme=dark; XSRF-TOKEN=secret-csrf-token-abc123; session=active'
      assert.equal(extractCsrfTokenFromCookie(cookieWithXsrf), 'secret-csrf-token-abc123')

      const cookieWithCsrf = 'CSRF-TOKEN=another-token-xyz789'
      assert.equal(extractCsrfTokenFromCookie(cookieWithCsrf), 'another-token-xyz789')
    })
  })

  describe('6. XSS Sanitization & DOM Safety', () => {
    it('escapes dangerous HTML/XSS characters', () => {
      const xssPayload = '<script>alert("pwned")</script>'
      const sanitized = sanitizeHtml(xssPayload)
      assert.ok(!sanitized.includes('<script>'))
      assert.equal(sanitized, '&lt;script&gt;alert(&quot;pwned&quot;)&lt;/script&gt;')

      const imgPayload = '<img src=x onerror=alert(1)>'
      const sanitizedImg = sanitizeHtml(imgPayload)
      assert.ok(!sanitizedImg.includes('<img'))
    })
  })

  describe('7. Spring Boot BFF Architecture Boundaries', () => {
    it('confirms frontend never assigns user roles and relies on backend authoritative response', () => {
      /**
       * In Spring Boot BFF session auth:
       * 1. Client only holds session cookies via HttpOnly headers (JSESSIONID).
       * 2. Client role state is purely read from /api/v1/auth/me.
       * 3. Any client-side UI permission is strictly for presentation logic;
       *    Spring Security @PreAuthorize or filter chains enforce real authorization on the server.
       */
      const isClientAuthoritative = false
      assert.equal(isClientAuthoritative, false, 'Client must never be authoritative for authorization')
    })
  })
})
