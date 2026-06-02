import { defineStore } from "pinia"
import type { User } from "../types/user"
import type { RefreshResponse } from "../types/auth"
import { env } from "../environments/environment"

// ─── In-Memory Token Storage ───────────────────────────────────────────────────
// The access token NEVER touches localStorage / sessionStorage / cookies.
// It lives only in this module-level variable and is lost on page reload
// (which forces the app to use the refresh token flow on next boot).
let _accessToken: string | null = null

export const useAuthStore = defineStore( "auth", {
  state: () => ( {
    user: null as User | null,
    /** true while a refresh request is in flight — prevents duplicate calls */
    isRefreshing: false,
  } ),

  getters: {
    isLoggedIn: () => !!_accessToken,
    role: ( state ) => state.user?.role,
    isAdmin: ( state ) => state.user?.role === "admin",
    /** Read-only access to the in-memory token (used by api.ts) */
    token: () => _accessToken,
  },

  actions: {
    // ── Set auth after login / register ─────────────────────────────────────
    setAuth ( user: User, accessToken: string )
    {
      this.user = user
      _accessToken = accessToken
    },

    // ── Read the token (used by api.ts to build Authorization header) ────────
    getToken (): string | null
    {
      return _accessToken
    },

    // ── Refresh access token using the httpOnly refresh-token cookie ─────────
    async refreshAccessToken (): Promise<string | null>
    {
      // Guard: only one refresh call at a time
      if ( this.isRefreshing ) return _accessToken

      this.isRefreshing = true

      try
      {
        const res = await fetch( env.refreshTokenEndpoint, {
          method: "POST",
          credentials: "include",   // sends the httpOnly refresh-token cookie
          headers: { "Content-Type": "application/json" }
        } )

        if ( !res.ok ) throw new Error( `Refresh failed: ${ res.status }` )

        const data: RefreshResponse = await res.json()
        _accessToken = data.accessToken

        if ( !env.isProd )
          console.log( "[auth] Access token refreshed successfully" )

        return _accessToken
      }
      catch ( err )
      {
        console.warn( "[auth] Token refresh failed — logging out", err )
        this.logout()
        return null
      }
      finally
      {
        this.isRefreshing = false
      }
    },

    // ── Load token on app boot — tries refresh if no in-memory token ─────────
    async initAuth ()
    {
      if ( _accessToken ) return   // already hydrated

      // Attempt a silent refresh (relies on httpOnly cookie being present)
      await this.refreshAccessToken()
    },

    // ── Clear everything ─────────────────────────────────────────────────────
    logout ()
    {
      this.user = null
      _accessToken = null
    }
  }
} )