import { defineStore } from "pinia";
import type { AuthUser, Role, AppRole } from "../types/user";
import type {
  LoginRequest,
  RegisterRequest,
  ChangePasswordRequest,
  ChangeEmailRequest,
} from "../types/auth";
import * as AuthService from "../services/authService";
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
} from "../utils/security";

const LEGACY_SESSION_KEY = "auth_session";

/**
 * Completely purges all auth, token, and session keys from local & session storage.
 * Preserves general app settings like 'app-locale' and 'app_loaded'.
 */
export function purgeAuthStorage(): void {
  try {
    const keysToRemove = [
      "access_token",
      "refresh_token",
      "pending_otp_identifier",
      "pending_otp_email",
      LEGACY_SESSION_KEY,
      "shopkh_cart_cache",
      "cart_items",
      "fcm_token",
      "pending_admin_user",
    ];

    keysToRemove.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    // Remove any user-specific dynamic keys (order_statuses_*, chat_known_msgs_*)
    const toDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith("order_statuses_") ||
          k.startsWith("chat_known_msgs_") ||
          k.startsWith("admin:"))
      ) {
        toDelete.push(k);
      }
    }
    toDelete.forEach((k) => localStorage.removeItem(k));
  } catch (err) {
    console.warn("[Auth] Failed to purge storage on logout:", err);
  }
}

// In-flight singleton promise to avoid duplicate concurrent initialization calls
let initPromise: Promise<void> | null = null;

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null as AuthUser | null,
    userAvatar: null as string | null,
    phoneNumber: null as string | null,
    isOtpVerified: false,
    isAuthenticated: false,
    isLoading: false,
    authReady: false,
    mfaRequired: false,
    mfaSessionToken: null as string | null,
    pendingAdminUser: null as any,
    // In-memory security: tokens are kept strictly in memory (never written to localStorage)
    userAccessToken: null as string | null,
    userRefreshToken: null as string | null,
    pendingOtpIdentifier: null as string | null,
  }),

  getters: {
    /**
     * True if a valid authenticated session is active.
     */
    isLoggedIn: (state): boolean => state.isAuthenticated && !!state.user,

    canUseSupportChat: (state): boolean => {
      const roles = state.user?.roles?.length
        ? state.user.roles
        : state.user?.role;
      return isAdmin(roles);
    },

    /**
     * Authenticated user profile.
     */
    currentUser: (state): AuthUser | null => state.user,

    /**
     * Primary user ID, checking both id and userId fields.
     */
    userId: (state): string => {
      const u = state.user as any;
      return u?.id || u?.userId || "";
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
        return state.user.roles;
      }
      return state.user?.role ? [state.user.role] : [];
    },

    /**
     * Standardized role name without ROLE_ prefix (e.g. 'ADMIN', 'SALE').
     */
    normalizedRole: (state): AppRole | null => {
      return toAppRole(state.user?.role);
    },

    /**
     * Checks if user has staff/administrative privileges.
     * Supports all 7 staff roles: SUPER_ADMIN, ADMIN, SUPERVISOR, MANAGER, AUDIT, DBA, SALE.
     */
    isAdmin: (state): boolean => {
      return isStaffRole(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    isSuperAdmin: (state): boolean => {
      return isSuperAdmin(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    isManager: (state): boolean => {
      return isManager(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    isSupervisor: (state): boolean => {
      return isSupervisor(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    isSale: (state): boolean => {
      return isSale(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    isAudit: (state): boolean => {
      return isAudit(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    isDba: (state): boolean => {
      return isDba(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    isUser: (state): boolean => {
      return isUser(
        state.user?.roles && state.user.roles.length > 0
          ? state.user.roles
          : state.user?.role,
      );
    },

    /**
     * Helper to test if user has any of the specified roles.
     */
    hasRole: (state) => {
      return (roles: Array<string | Role>, adminInherits = true): boolean => {
        const candidate =
          state.user?.roles && state.user.roles.length > 0
            ? state.user.roles
            : state.user?.role;
        return hasAnyRole(candidate, roles, adminInherits);
      };
    },

    /**
     * In-memory access token for ROLE_USER (null for ROLE_ADMIN session auth).
     */
    token: (state): string | null => state.userAccessToken,

    accessToken: (state): string | null => state.userAccessToken,

    refreshToken: (state): string | null => state.userRefreshToken,
  },

  actions: {
    /**
     * Sets safe user session profile data.
     * Notice: No tokens or session identifiers are written to storage.
     */
    setUser(user: AuthUser | null) {
      if (!user) {
        this.clearUserState();
        return;
      }

      const id = String(user.id || user.userId || "");
      const previousId = this.user?.id || this.user?.userId;
      if (previousId && previousId !== id) this.clearAiChatState();
      const normalizedRole = normalizeRole(user.role) || ("ROLE_USER" as Role);

      let roles: Role[] = [];
      if (Array.isArray(user.roles)) {
        roles = user.roles
          .map((r) => normalizeRole(r))
          .filter((r): r is Role => r !== null);
      }
      if (roles.length === 0) {
        roles = [normalizedRole];
      }

      this.user = {
        ...user,
        id,
        userId: id,
        role: normalizedRole,
        roles,
      };

      this.isAuthenticated = true;
      this.phoneNumber = user.phoneNumber ?? null;
      this.userAvatar = user.avatar ?? null;
      this.isOtpVerified = user.isOtpVerified ?? true;
      this.authReady = true;
    },

    /**
     * Updates in-memory JWT tokens for ROLE_USER (never saved to localStorage).
     */
    setTokens(accessToken?: string | null, refreshToken?: string | null) {
      this.userAccessToken = accessToken || null;
      this.userRefreshToken = refreshToken || null;
    },

    setPendingOtpIdentifier(identifier?: string | null) {
      this.pendingOtpIdentifier = identifier || null;
    },

    /**
     * Legacy adapter method for existing components.
     */
    setAuth(user: any, accessToken?: string, refreshToken?: string) {
      this.setUser(user);
      if (accessToken || refreshToken) {
        this.setTokens(accessToken, refreshToken);
      }
    },

    /**
     * Clears user state in memory without calling backend logout.
     */
    clearUserState() {
      this.clearAiChatState();
      this.user = null;
      this.isAuthenticated = false;
      this.phoneNumber = null;
      this.userAvatar = null;
      this.isOtpVerified = false;
      this.authReady = true;
      this.isLoading = false;
      this.mfaRequired = false;
      this.mfaSessionToken = null;
      this.pendingAdminUser = null;
      this.userAccessToken = null;
      this.userRefreshToken = null;
      this.pendingOtpIdentifier = null;

      // Purge any auth, token, or session keys from browser storage
      purgeAuthStorage();
    },

    clearAiChatState() {
      void import("./aiChat.store")
        .then(({ useAiChatStore }) => useAiChatStore().clear())
        .catch(() => {});
    },

    /**
     * Initializes authentication state from server session cookie on application startup.
     * De-duplicates concurrent calls and handles unauthenticated state gracefully.
     */
    async initAuth(): Promise<void> {
      if (this.authReady) return;
      if (initPromise) return initPromise;

      initPromise = (async () => {
        this.isLoading = true;
        try {
          // Immediately wipe any old or legacy tokens from localStorage on startup
          purgeAuthStorage();

          // Call GET /api/v1/auth/me using HttpOnly session cookie
          await AuthService.fetchMe();
        } catch {
          // Not logged in or session expired
          this.clearUserState();
        } finally {
          this.authReady = true;
          this.isLoading = false;
          initPromise = null;
        }
      })();

      return initPromise;
    },

    /**
     * Fetches current authenticated user profile from GET /api/v1/auth/me.
     */
    async fetchCurrentUser(): Promise<AuthUser | null> {
      try {
        return await AuthService.fetchMe();
      } catch {
        this.clearUserState();
        return null;
      }
    },

    /**
     * Performs login using backend session/hybrid authentication.
     */
    async login(request: LoginRequest): Promise<AuthService.LoginResult> {
      const res = await AuthService.login(request);
      if (res.mfaRequired) {
        this.mfaRequired = true;
        this.mfaSessionToken = res.mfaSessionToken || null;
        this.pendingAdminUser = res;
      } else {
        this.mfaRequired = false;
        this.mfaSessionToken = null;
        this.pendingAdminUser = null;
      }
      return res;
    },

    /**
     * Verifies Admin MFA OTP and completes session creation.
     */
    async verifyAdminMfa(code: string, deviceName?: string): Promise<AuthUser> {
      if (!this.mfaSessionToken) {
        throw new Error("No active MFA session found. Please log in again.");
      }
      const user = await AuthService.verifyAdminMfa(
        this.mfaSessionToken,
        code,
        deviceName,
      );
      this.mfaRequired = false;
      this.mfaSessionToken = null;
      this.pendingAdminUser = null;
      return user;
    },

    /**
     * Refreshes JWT access token for ROLE_USER.
     */
    async refreshToken(token?: string) {
      return await AuthService.refreshToken(token);
    },

    /**
     * Authorizes sensitive actions for 5 minutes.
     */
    async reAuthenticate(password: string) {
      return await AuthService.reAuthenticate(password);
    },

    /**
     * Changes user password.
     */
    async changePassword(payload: ChangePasswordRequest) {
      return await AuthService.changePassword(payload);
    },

    /**
     * Changes user email using password and OTP code.
     */
    async changeEmail(payload: ChangeEmailRequest) {
      return await AuthService.changeEmail(payload);
    },

    /**
     * Logs out the user on backend, clears user state and purges local storage.
     */
    async logout(): Promise<void> {
      try {
        await AuthService.logout();
      } catch (err) {
        console.warn("[Auth] Logout request warning:", err);
      } finally {
        this.clearUserState();
      }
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
      const data = await AuthService.googleSignIn(googleToken);
      const rawUser = ((data as any)?.data || data) as any;
      const user: AuthUser = {
        id: String(rawUser.userId || rawUser.id || ""),
        userId: String(rawUser.userId || rawUser.id || ""),
        firstName: rawUser.firstName || "",
        lastName: rawUser.lastName || null,
        phoneNumber: rawUser.phoneNumber || null,
        email: rawUser.email || "",
        gender: typeof rawUser.gender === "number" ? rawUser.gender : 0,
        role: normalizeRole(rawUser.role) || ("ROLE_USER" as Role),
        roles: rawUser.roles
          ? rawUser.roles
              .map((r: any) =>
                normalizeRole(
                  typeof r === "string" ? r : r?.name || r?.authority,
                ),
              )
              .filter(Boolean)
          : [normalizeRole(rawUser.role) || ("ROLE_USER" as Role)],
        isOtpVerified: true,
        avatar: rawUser.avatar || null,
        provider: rawUser.provider || "GOOGLE",
      };

      this.setUser(user);
      if (rawUser?.accessToken) {
        this.setTokens(rawUser.accessToken, rawUser.refreshToken);
      }
      return data?.message || "Signed in with Google";
    },

    async fetchAllUsers(page: number = 0, size: number = 10) {
      return await AuthService.fetchAllUsers(page, size);
    },

    async register(request: RegisterRequest) {
      return await AuthService.register(request);
    },

    async sendOtp(identifier: string, turnstileToken?: string) {
      return await AuthService.sendOtp(identifier, turnstileToken);
    },

    async sendEmailOtp(email: string, turnstileToken?: string) {
      return await AuthService.sendEmailOtp(email, turnstileToken);
    },

    async sendPhoneOtp(phoneNumber: string, turnstileToken?: string) {
      return await AuthService.sendPhoneOtp(phoneNumber, turnstileToken);
    },

    async verifyOtp(identifier: string, code: string, deviceName?: string) {
      return await AuthService.verifyOtp(identifier, code, deviceName);
    },

    async verifyEmailOtp(email: string, code: string, deviceName?: string) {
      return await AuthService.verifyEmailOtp(email, code, deviceName);
    },

    async verifyPhoneOtp(
      phoneNumber: string,
      code: string,
      deviceName?: string,
    ) {
      return await AuthService.verifyPhoneOtp(phoneNumber, code, deviceName);
    },

    async findUser(email: string) {
      return await AuthService.findUserByEmail(email);
    },
  },
});
