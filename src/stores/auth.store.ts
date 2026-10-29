import { defineStore } from "pinia"
import type { AuthUser, Role, AppRole } from "../types/user"
import type { LoginRequest } from "../types/auth"
import * as AuthService from "../services/authService"
import {
  normalizeRole,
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
  toAppRole,
} from "../utils/security"

const LEGACY_SESSION_KEY = "auth_session"

// In-flight singleton promise to avoid duplicate concurrent initialization calls
let initPromise: Promise<void> | null = null

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null as AuthUser | null,
    userAvatar: null as string | null,
    phoneNumber: null as string | null,
    isOtpVerified: false,
    isAuthenticated: false,
    isLoading: false,
    authReady: false,
  }),

  getters: {
    /**
     * True if a valid authenticated session is active.
     */
    isLoggedIn: (state): boolean => state.isAuthenticated && !!state.user,

    /**
     * Authenticated user profile.
     */
    currentUser: (state): AuthUser | null => state.user,

    /**
     * Primary user ID, checking both id and userId fields.
     */
    userId: (state): string => {
      const u = state.user as any
      return u?.id || u?.userId || ""
    },

    /**
     * Primary backend role string (e.g. 'ROLE_ADMIN', 'ROLE_USER').
     */
    role: (state): Role | undefined => state.user?.role,

    /**
     * Array of all roles assigned to the user.
     */
    roles: (state): Role[] => {
      if (state.user?.roles && state.user.roles.length > 0) {
        return state.user.roles
      }
      return state.user?.role ? [state.user.role] : []
    },

    /**
     * Standardized role name without ROLE_ prefix (e.g. 'ADMIN', 'SALE').
     */
    normalizedRole: (state): AppRole | null => {
      return toAppRole(state.user?.role)
    },

    /**
     * Checks if user has staff/administrative privileges.
     * Supports all 7 staff roles: SUPER_ADMIN, ADMIN, SUPERVISOR, MANAGER, AUDIT, DBA, SALE.
     */
    isAdmin: (state): boolean => {
      return isStaffRole(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    isSuperAdmin: (state): boolean => {
      return isSuperAdmin(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    isManager: (state): boolean => {
      return isManager(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    isSupervisor: (state): boolean => {
      return isSupervisor(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    isSale: (state): boolean => {
      return isSale(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    isAudit: (state): boolean => {
      return isAudit(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    isDba: (state): boolean => {
      return isDba(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    isUser: (state): boolean => {
      return isUser(state.user?.roles && state.user.roles.length > 0 ? state.user.roles : state.user?.role)
    },

    /**
     * Helper to test if user has any of the specified roles.
     */
    hasRole: (state) => {
      return (roles: Array<string | Role>, adminInherits = true): boolean => {
        const candidate = state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role
        return hasAnyRole(candidate, roles, adminInherits)
      }
    },

    /**
     * @deprecated Retained for backward-compatibility only; in BFF session auth, tokens are HttpOnly.
     */
    token: (): string | null => null,

    /**
     * @deprecated Retained for backward-compatibility only.
     */
    accessToken: (): string | null => null,

    /**
     * @deprecated Retained for backward-compatibility only.
     */
    refreshToken: (): string | null => null,
  },

  actions: {
    /**
     * Sets safe user session profile data.
     * Notice: No tokens or session identifiers are written to storage.
     */
    setUser(user: AuthUser | null) {
      if (!user) {
        this.clearUserState()
        return
      }

      const id = String(user.id || user.userId || "")
      const normalizedRole = normalizeRole(user.role) || ("ROLE_USER" as Role)

      let roles: Role[] = []
      if (Array.isArray(user.roles)) {
        roles = user.roles
          .map((r) => normalizeRole(r))
          .filter((r): r is Role => r !== null)
      }
      if (roles.length === 0) {
        roles = [normalizedRole]
      }

      this.user = {
        ...user,
        id,
        userId: id,
        role: normalizedRole,
        roles,
      }

      this.isAuthenticated = true
      this.phoneNumber = user.phoneNumber ?? null
      this.userAvatar = user.avatar ?? null
      this.isOtpVerified = user.isOtpVerified ?? true
      this.authReady = true
    },

    /**
     * Legacy adapter method for existing components.
     */
    setAuth(user: any, _accessToken?: string, _refreshToken?: string) {
      this.setUser(user)
    },

    /**
     * Clears user state in memory without calling backend logout.
     */
    clearUserState() {
      this.user = null
      this.isAuthenticated = false
      this.phoneNumber = null
      this.userAvatar = null
      this.isOtpVerified = false
      this.authReady = true
      this.isLoading = false

      // Clear legacy storage keys if present
      try {
        localStorage.removeItem(LEGACY_SESSION_KEY)
        sessionStorage.removeItem(LEGACY_SESSION_KEY)
      } catch {}
    },

    /**
     * Initializes authentication state from server session cookie on application startup.
     * De-duplicates concurrent calls and handles unauthenticated state gracefully.
     */
    async initAuth(): Promise<void> {
      if (this.authReady) return
      if (initPromise) return initPromise

      initPromise = (async () => {
        this.isLoading = true
        try {
          // Clear any legacy client tokens from earlier versions
          localStorage.removeItem(LEGACY_SESSION_KEY)
          sessionStorage.removeItem(LEGACY_SESSION_KEY)

          // Call GET /api/v1/auth/me using HttpOnly session cookie
          await AuthService.fetchMe()
        } catch {
          // Not logged in or session expired
          this.clearUserState()
        } finally {
          this.authReady = true
          this.isLoading = false
          initPromise = null
        }
      })()

      return initPromise
    },

    /**
     * Fetches current authenticated user profile from GET /api/v1/auth/me.
     */
    async fetchCurrentUser(): Promise<AuthUser | null> {
      try {
        return await AuthService.fetchMe()
      } catch {
        this.clearUserState()
        return null
      }
    },

    /**
     * Performs login using backend session authentication.
     */
    async login(request: LoginRequest): Promise<AuthUser> {
      return await AuthService.login(request)
    },

    /**
     * Logs out the user on backend and clears client state.
     */
    async logout(): Promise<void> {
      this.clearUserState()
      try {
        localStorage.removeItem(LEGACY_SESSION_KEY)
        sessionStorage.removeItem(LEGACY_SESSION_KEY)
      } catch {}
    },

    /**
     * No-op retained for backward compatibility with components that called updateAccessToken.
     */
    updateAccessToken(_newAccessToken: string, _newRefreshToken?: string) {
      // Tokens are managed exclusively via HttpOnly session cookies.
    },

    /**
     * No-op retained for backward compatibility with legacy persistence triggers.
     */
    _persistSession() {
      // Session persistence is handled by server-side HttpOnly cookies.
    },

    async loginWithGoogle(googleToken: string) {
      const data = await AuthService.googleSignIn(googleToken)
      const rawUser = ((data as any)?.data || data) as any
      const user: AuthUser = {
        id: String(rawUser.userId || rawUser.id || ''),
        userId: String(rawUser.userId || rawUser.id || ''),
        firstName: rawUser.firstName || '',
        lastName: rawUser.lastName || null,
        phoneNumber: rawUser.phoneNumber || null,
        email: rawUser.email || '',
        gender: typeof rawUser.gender === 'number' ? rawUser.gender : 0,
        role: normalizeRole(rawUser.role) || ("ROLE_USER" as Role),
        roles: rawUser.roles
          ? rawUser.roles.map((r: any) => normalizeRole(typeof r === 'string' ? r : r?.name || r?.authority)).filter(Boolean)
          : [normalizeRole(rawUser.role) || ("ROLE_USER" as Role)],
        isOtpVerified: true,
        avatar: rawUser.avatar || null,
        provider: rawUser.provider || 'GOOGLE',
      }

      this.setUser(user)
      return data?.message || 'Signed in with Google'
    },

    async fetchAllUsers(page: number = 0, size: number = 10) {
      return await AuthService.fetchAllUsers(page, size)
    },
  },
})
