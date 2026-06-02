// ─── Environment Configuration ────────────────────────────────────────────────
// Reads VITE_* variables from the root .env file.
// Access anywhere: import { env } from '@/environments/environment'

interface Environment
{
	/** Full base URL for all API calls, e.g. http://localhost:8080/api/v1 */
	apiBaseUrl: string
	/** Path for refreshing the access token, relative to apiBaseUrl */
	refreshTokenUrl: string
	/** Derived: full refresh endpoint URL */
	refreshTokenEndpoint: string
	/** Whether we are running in production */
	isProd: boolean
}

export const env: Environment = {
	apiBaseUrl: import.meta.env.VITE_API_BASE_URL as string,
	refreshTokenUrl: import.meta.env.VITE_REFRESH_TOKEN_URL as string,
	refreshTokenEndpoint:
		( import.meta.env.VITE_API_BASE_URL as string ) +
		( import.meta.env.VITE_REFRESH_TOKEN_URL as string ),
	isProd: import.meta.env.PROD
}

// // ─── Dev-only sanity check ─────────────────────────────────────────────────────
// if ( !env.isProd )
// {
//   console.log( "[env] apiBaseUrl       :", env.apiBaseUrl )
//   console.log( "[env] refreshEndpoint  :", env.refreshTokenEndpoint )
// }