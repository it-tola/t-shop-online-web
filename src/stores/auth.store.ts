import { defineStore } from "pinia"
import type { User, UserRole } from "../types/user"
import * as AuthService from "../services/authService"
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
    isLoggedIn: (state) => !!state.accessToken,
    token: (state) => state.accessToken,
    role: (state) => state.user?.role,
    isAdmin: (state) => {
      const role = state.user?.role
      if (!role) return false
      // compare against allowed admin roles
      return ["ROLE_ADMIN", "ROLE_SUPER_ADMIN", "ROLE_MANAGER", "ROLE_SALES"].includes(role as any)
    },
    isUser: (state) => state.user?.role === "ROLE_USER",
  },

  actions: {
    setAuth(user: User, accessToken: string, refreshToken: string) {
      this.user = user
      this.accessToken = accessToken
      this.refreshToken = refreshToken
      this.isOtpVerified = true
      this._persistSession()
    },

    initAuth() {
      if (this.authReady) return

      try {
        const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY)
        if (raw) {
          const session = JSON.parse(raw)
          this.user = session.user ?? null
          this.accessToken = session.accessToken ?? null
          this.refreshToken = session.refreshToken ?? null
          this.isOtpVerified = session.isOtpVerified ?? false
          this.phoneNumber = session.phoneNumber ?? null
        }
      } catch {
        // Corrupted data — wipe and force re-login
        localStorage.removeItem(SESSION_KEY)
        sessionStorage.removeItem(SESSION_KEY)
      } finally {
        this.authReady = true
      }
    },

    logout() {
      this.user = null
      this.phoneNumber = null
      this.isOtpVerified = false
      this.accessToken = null
      this.refreshToken = null
      this.authReady = false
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
    }
  },
})