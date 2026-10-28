import { defineStore } from "pinia"
import type { User, UserRole, AppRole } from "../types/user"
import * as AuthService from "../services/authService"
import {
  normalizeRole,
  isStaffRole,
  hasAnyRole,
  isTokenExpired,
  extractTokenClaims,
  verifyRoleIntegrity,
} from "../utils/security"

const SESSION_KEY = "auth_session"

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null as User | null,
    userAvatar: null as string | null,
    phoneNumber: null as string | null,
    isOtpVerified: false,
    accessToken: null as string | null,
    refreshToken: null as string | null,
    authReady: false,
  }),

  getters: {
    /**
     * Checks if a user is currently logged in with a present token.
     * Note: Access tokens can expire; api() will handle silent refresh.
     */
    isLoggedIn: (state) => !!state.accessToken,

    token: (state) => state.accessToken,

    /**
     * Reliable user ID getter checking both id and userId fields.
     */
    userId: (state): string => {
      const u = state.user as any
      return u?.id || u?.userId || ""
    },

    /**
     * Raw role string as stored on the user object.
     */
    role: (state) => state.user?.role,

    /**
     * Clean, normalized AppRole (e.g. 'ADMIN', 'USER', 'MANAGER', 'SALE').
     */
    normalizedRole: (state): AppRole | null => {
      return normalizeRole(state.user?.role)
    },

    /**
     * Checks if the user holds staff/administrative privileges.
     * Supports: ADMIN, SUPERVISOR, MANAGER, AUDIT, DBA, SALE.
     */
    isAdmin: (state): boolean => {
      return isStaffRole(state.user?.role)
    },

    /**
     * Checks if the user is a standard customer.
     */
    isUser: (state): boolean => {
      return normalizeRole(state.user?.role) === "USER"
    },

    /**
     * Helper to test if user has any of the specified roles.
     */
    hasRole: (state) => {
      return (roles: Array<string | AppRole>, adminInherits = true): boolean => {
        return hasAnyRole(state.user?.role, roles, adminInherits)
      }
    },
  },

  actions: {
    setAuth(user: User, accessToken: string, refreshToken: string) {
      if (user) {
        const u = user as any
        if (!u.id && u.userId) {
          u.id = u.userId
        }
        if (!u.userId && u.id) {
          u.userId = u.id
        }
      }

      // Cross-verify role integrity from the signed JWT
      const integrity = verifyRoleIntegrity(accessToken, user.role)
      if (integrity.authoritativeRole) {
        user.role = integrity.authoritativeRole
      }

      this.user = user
      this.accessToken = accessToken
      this.refreshToken = refreshToken
      this.isOtpVerified = true
      this.authReady = true
      this._persistSession()
    },

    /**
     * Updates tokens after a successful silent refresh without wiping user profile.
     */
    updateAccessToken(newAccessToken: string, newRefreshToken?: string) {
      this.accessToken = newAccessToken
      if (newRefreshToken) {
        this.refreshToken = newRefreshToken
      }

      // Re-verify role against newly issued token claims
      if (this.user) {
        const integrity = verifyRoleIntegrity(newAccessToken, this.user.role)
        if (integrity.authoritativeRole) {
          this.user.role = integrity.authoritativeRole
        }
      }

      this._persistSession()
    },

    /**
     * Initializes authentication state from browser storage.
     * Validates session data against token claims and detects client-side tampering.
     */
    initAuth() {
      if (this.authReady) return

      try {
        const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY)
        if (raw) {
          const session = JSON.parse(raw)
          const storedToken: string | null = session.accessToken ?? null
          const storedRefreshToken: string | null = session.refreshToken ?? null
          const storedUser: User | null = session.user ?? null

          // If no token exists at all, wipe
          if (!storedToken && !storedRefreshToken) {
            this.logout()
            return
          }

          // Check if access token is present
          if (storedToken) {
            // Normalize user id fields
            if (storedUser) {
              const u = storedUser as any
              if (!u.id && u.userId) {
                u.id = u.userId
              }
              if (!u.userId && u.id) {
                u.userId = u.id
              }
            }

            // Check for client-side role tampering:
            // Compare the stored role in localStorage against the signed JWT claim
            if (storedUser) {
              const integrity = verifyRoleIntegrity(storedToken, storedUser.role)
              if (!integrity.isValid) {
                console.warn("[Security] LocalStorage role tampering detected! Resetting to token claim.")
                if (integrity.authoritativeRole) {
                  storedUser.role = integrity.authoritativeRole
                } else {
                  // Cannot determine authoritative role -> wipe session
                  this.logout()
                  return
                }
              }
            }

            // Check if both accessToken and refreshToken are expired
            const accessExpired = isTokenExpired(storedToken, 0)
            const refreshExpired = storedRefreshToken ? isTokenExpired(storedRefreshToken, 0) : true

            if (accessExpired && refreshExpired) {
              // Complete session expiration
              this.logout()
              return
            }
          }

          this.user = storedUser
          this.accessToken = storedToken
          this.refreshToken = storedRefreshToken
          this.isOtpVerified = session.isOtpVerified ?? false
          this.phoneNumber = session.phoneNumber ?? null
        }
      } catch (err) {
        console.warn("[Security] Corrupted or invalid session data detected. Purging session.")
        this.logout()
      } finally {
        this.authReady = true
      }
    },

    /**
     * Clears all session credentials, Pinia state, and browser storage on logout.
     */
    logout() {
      this.user = null
      this.phoneNumber = null
      this.isOtpVerified = false
      this.accessToken = null
      this.refreshToken = null
      this.authReady = true
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
    },

    _persistSession() {
      try {
        const payload = JSON.stringify({
          user: this.user,
          accessToken: this.accessToken,
          refreshToken: this.refreshToken,
          isOtpVerified: this.isOtpVerified,
          phoneNumber: this.phoneNumber,
        })
        // Save to localStorage so native apps & tabs persist, and sessionStorage as fallback
        localStorage.setItem(SESSION_KEY, payload)
        sessionStorage.setItem(SESSION_KEY, payload)
      } catch (err) {
        console.error("Failed to persist session:", err)
      }
    },

    async loginWithGoogle(googleToken: string) {
      const data = await AuthService.googleSignIn(googleToken)

      const user: User = {
        id: data.data.userId,
        firstName: data.data.firstName,
        lastName: data.data.lastName,
        phoneNumber: data.data.phoneNumber,
        email: data.data.email,
        gender: 0,
        role: data.data.role as UserRole,
        isOtpVerified: true,
        avatar: data.data.avatar,
      }

      this.phoneNumber = data.data.phoneNumber
      this.setAuth(user, data.data.accessToken, data.data.refreshToken)
      return data.message
    },

    async fetchAllUsers(page: number = 0, size: number = 10) {
      const data = await AuthService.fetchAllUsers(page, size)
      return data
    },
  },
})
