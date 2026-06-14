import { defineStore } from "pinia"
import type { User } from "../types/user"

const SESSION_KEY = "auth_session"

export const useAuthStore = defineStore( "auth", {
  state: () => ( {
    user: null as User | null,
    phoneNumber: null as string | null,
    isOtpVerified: false,
    accessToken: null as string | null,
    refreshToken: null as string | null,
    authReady: false,
  } ),

  getters: {
    isLoggedIn: ( state ) => !!state.accessToken,
    token: ( state ) => state.accessToken,
    role: ( state ) => state.user?.role,
    isAdmin: ( state ) => state.user?.role === "ROLE_ADMIN",
    isUser: ( state ) => state.user?.role === "ROLE_USER",
  },

  actions: {
    setAuth ( user: User, accessToken: string, refreshToken: string )
    {
      this.user = user
      this.accessToken = accessToken
      this.refreshToken = refreshToken
      this.isOtpVerified = true
      this._persistSession()
    },

    // ✅ Synchronous — sessionStorage is sync, no async/await needed
    initAuth ()
    {
      if ( this.authReady ) return

      try
      {
        const raw = sessionStorage.getItem( SESSION_KEY )
        if ( raw )
        {
          const session = JSON.parse( raw )
          this.user = session.user ?? null
          this.accessToken = session.accessToken ?? null
          this.refreshToken = session.refreshToken ?? null
          this.isOtpVerified = session.isOtpVerified ?? false
          this.phoneNumber = session.phoneNumber ?? null
        }
      } catch
      {
        // Corrupted data — wipe and force re-login
        sessionStorage.removeItem( SESSION_KEY )
      } finally
      {
        this.authReady = true
      }
    },

    logout ()
    {
      this.user = null
      this.phoneNumber = null
      this.isOtpVerified = false
      this.accessToken = null
      this.refreshToken = null
      this.authReady = false
      sessionStorage.removeItem( SESSION_KEY )
    },

    _persistSession ()
    {
      try
      {
        const payload = JSON.stringify( {
          user: this.user,
          accessToken: this.accessToken,
          refreshToken: this.refreshToken,
          isOtpVerified: this.isOtpVerified,
          phoneNumber: this.phoneNumber,
        } )
        sessionStorage.setItem( SESSION_KEY, payload )
      } catch ( err )
      {
        console.error( "Failed to persist session:", err )
      }
    },
  },
} )