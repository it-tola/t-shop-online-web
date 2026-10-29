import { Capacitor } from '@capacitor/core'

interface Environment {
    readonly apiBaseUrl: string
    readonly wsUrl: string
    isProd: boolean
    googleClientIdWeb: string
    googleClientIdAndroid: string
}

function resolveApiBaseUrl(): string {
    const rawUrl = (import.meta.env.VITE_API_BASE_URL as string) || (import.meta.env.VITE_API_REMOTE_URL as string) || 'http://localhost:8080/api/v1'

    // Android / iOS native apps (Capacitor):
    if (Capacitor.isNativePlatform() || Capacitor.getPlatform() === 'android' || Capacitor.getPlatform() === 'ios') {
        let url = rawUrl
        if (url.startsWith('/')) {
            url = 'https://skincarestoreapi.onrender.com' + url
        }
        return url.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2').replace(/\/+$/, '')
    }

    // Web Local Development (npm run dev on http://localhost:5173):
    // MUST use relative '/api/v1' to route through Vite's local BFF proxy (vite.config.ts).
    // Why: Spring Boot session authentication uses the JSESSIONID cookie. Modern browsers
    // (Chrome, Safari, Edge) block cross-origin cookies between http://localhost:5173 and
    // external or cross-port backends (SameSite/CORS cookie policy), causing HTTP 401 Unauthorized
    // immediately after login. Vite's proxy receives the request same-origin and forwards it
    // seamlessly to the backend target configured in your .env file.
    if (import.meta.env.DEV) {
        return '/api/v1'
    }

    // Web Production Build (npm run build):
    // Uses the configured URL from .env (or relative '/api/v1' if using reverse proxy like Vercel/Cloudflare).
    return rawUrl.replace(/\/+$/, '')
}

function resolveWsUrl(): string {
    const apiBase = resolveApiBaseUrl()
    // Note: SockJS requires an 'http:' or 'https:' scheme (never 'ws:' or 'wss:').
    // It initiates connection via HTTP handshake and automatically upgrades to WebSocket.
    if (apiBase.startsWith('/')) {
        const proto = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https:' : 'http:'
        const host = typeof window !== 'undefined' ? window.location.host : 'localhost:5173'
        return `${proto}//${host}${apiBase.replace(/\/+$/, '')}/ws`
    }

    let url = apiBase
    if (url.startsWith('ws://')) {
        url = 'http://' + url.slice(5)
    } else if (url.startsWith('wss://')) {
        url = 'https://' + url.slice(6)
    }
    return `${url.replace(/\/+$/, '')}/ws`
}

export const env: Environment = {
    get apiBaseUrl() {
        return resolveApiBaseUrl()
    },
    get wsUrl() {
        return resolveWsUrl()
    },
    isProd: import.meta.env.PROD,
    googleClientIdWeb: import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB || '',
    googleClientIdAndroid: import.meta.env.VITE_GOOGLE_CLIENT_ID_ANDROID || '',
}