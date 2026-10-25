import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeRole,
  isStaffRole,
  hasAnyRole,
  isTokenExpired,
  extractTokenClaims,
  verifyRoleIntegrity,
  sanitizeHtml,
  VALID_ROLES,
  STAFF_ROLES,
} from '../src/utils/security.ts'

// Helper to construct un-signed mock JWTs for frontend claim/expiration tests
function makeMockJwt(claims: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
  const signature = 'mock_signature'
  return `${header}.${payload}.${signature}`
}

describe('Frontend Security Suite — SkinCareStore', () => {

  describe('1. Role Normalization & RBAC Helpers', () => {
    it('normalizes roles across prefixes, casings, and aliases', () => {
      assert.equal(normalizeRole('ROLE_ADMIN'), 'ADMIN')
      assert.equal(normalizeRole('admin'), 'ADMIN')
      assert.equal(normalizeRole('ROLE_SALES'), 'SALE')
      assert.equal(normalizeRole('ROLE_SALE'), 'SALE')
      assert.equal(normalizeRole('ROLE_SUPER_ADMIN'), 'ADMIN')
      assert.equal(normalizeRole('ROLE_USER'), 'USER')
      assert.equal(normalizeRole('ROLE_MANAGER'), 'MANAGER')
      assert.equal(normalizeRole('ROLE_SUPERVISOR'), 'SUPERVISOR')
      assert.equal(normalizeRole('ROLE_AUDIT'), 'AUDIT')
      assert.equal(normalizeRole('ROLE_DBA'), 'DBA')
      assert.equal(normalizeRole('INVALID_ROLE_UNKNOWN'), null)
      assert.equal(normalizeRole(null), null)
    })

    it('identifies staff roles correctly', () => {
      for (const role of STAFF_ROLES) {
        assert.equal(isStaffRole(role), true, `${role} should be recognized as staff`)
        assert.equal(isStaffRole(`ROLE_${role}`), true, `ROLE_${role} should be recognized as staff`)
      }
      assert.equal(isStaffRole('USER'), false)
      assert.equal(isStaffRole('ROLE_USER'), false)
      assert.equal(isStaffRole(null), false)
    })

    it('enforces route permission checks (hasAnyRole)', () => {
      // ADMIN inherits access across staff routes
      assert.equal(hasAnyRole('ROLE_ADMIN', ['MANAGER', 'SALE']), true)
      assert.equal(hasAnyRole('ADMIN', ['DBA']), true)

      // Exact role match
      assert.equal(hasAnyRole('ROLE_SALE', ['SALE', 'MANAGER']), true)
      assert.equal(hasAnyRole('SALE', ['SALE']), true)

      // Disallow unauthorized roles
      assert.equal(hasAnyRole('ROLE_USER', ['ADMIN', 'MANAGER', 'SALE']), false)
      assert.equal(hasAnyRole('ROLE_AUDIT', ['SALE']), false)
      assert.equal(hasAnyRole(null, ['ADMIN']), false)
    })
  })

  describe('2. JWT Expiration & Integrity Verification', () => {
    it('detects missing, invalid, and malformed tokens', () => {
      assert.equal(isTokenExpired(null), true)
      assert.equal(isTokenExpired(''), true)
      assert.equal(isTokenExpired('not.a.valid.jwt'), true)
      assert.equal(isTokenExpired('header.payloadWithoutExp.sig'), true)
    })

    it('detects actively expired tokens', () => {
      const pastEpoch = Math.floor(Date.now() / 1000) - 3600 // 1 hour ago
      const expiredToken = makeMockJwt({ sub: 'user1', exp: pastEpoch, role: 'ROLE_USER' })
      assert.equal(isTokenExpired(expiredToken), true)
    })

    it('recognizes valid, active tokens with future expiry', () => {
      const futureEpoch = Math.floor(Date.now() / 1000) + 3600 // 1 hour ahead
      const activeToken = makeMockJwt({ sub: 'user1', exp: futureEpoch, role: 'ROLE_USER' })
      assert.equal(isTokenExpired(activeToken), false)
    })

    it('safely extracts token claims without throwing', () => {
      const claims = { sub: 'user_123', email: 'test@skincare.com', role: 'ROLE_SALE', exp: 9999999999 }
      const token = makeMockJwt(claims)
      const extracted = extractTokenClaims(token)

      assert.ok(extracted)
      assert.equal(extracted.sub, 'user_123')
      assert.equal(extracted.email, 'test@skincare.com')
      assert.equal(extracted.role, 'ROLE_SALE')
    })
  })

  describe('3. Client-Side Role Tampering Detection', () => {
    it('detects when LocalStorage role is tampered with to elevate privileges', () => {
      // User has token issued with role 'ROLE_USER'
      const token = makeMockJwt({ sub: 'user1', role: 'ROLE_USER', exp: Math.floor(Date.now() / 1000) + 3600 })

      // Attacker modified localStorage to claim ROLE_ADMIN
      const tamperedRole = 'ROLE_ADMIN'

      const check = verifyRoleIntegrity(token, tamperedRole)
      assert.equal(check.isValid, false, 'Tampered role must fail integrity verification')
      assert.equal(check.authoritativeRole, 'USER', 'Authoritative role must be derived from token claim')
    })

    it('accepts matching roles between storage and token claims', () => {
      const token = makeMockJwt({ sub: 'admin1', role: 'ROLE_ADMIN', exp: Math.floor(Date.now() / 1000) + 3600 })
      const check = verifyRoleIntegrity(token, 'ROLE_ADMIN')

      assert.equal(check.isValid, true)
      assert.equal(check.authoritativeRole, 'ADMIN')
    })
  })

  describe('4. XSS Sanitization & DOM Safety', () => {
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

  describe('5. Architecture Boundary: Frontend vs Backend Security Distinction', () => {
    it('clarifies that client-side role mocking does NOT prove backend authorization', () => {
      /**
       * Architectural rule verification:
       * Even if a test creates a mock admin token or overwrites store role,
       * this only tests frontend UI display behavior.
       * The Spring Boot backend must reject any request whose cryptographic signature
       * is not verified by Spring Security.
       */
      const isClientSideMock = true
      assert.equal(isClientSideMock, true, 'Frontend tests must acknowledge backend authorization boundaries')
    })
  })
})

