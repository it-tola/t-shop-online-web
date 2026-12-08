import { Capacitor } from '@capacitor/core'

interface Environment {
    readonly apiBaseUrl: string
    readonly wsUrl: string
    isProd: boolean
    googleClientIdWeb: string
    googleClientIdAndroid: string
}

function resolveApiBaseUrl(): string {
    const rawUrl = (import.meta.env.VITE_API_BASE_URL as string) || (import.meta.env.VITE_API_REMOTE_URL as string) || '/api/v1'

    // 1. Android / iOS native apps (Capacitor):
    //    Native WebView has no Vite proxy or Cloudflare Worker — must use full backend URL directly.
    if (Capacitor.isNativePlatform() || Capacitor.getPlatform() === 'android' || Capacitor.getPlatform() === 'ios') {
        let url = rawUrl
        if (url.startsWith('/')) {
            url = 'https://skincarestoreapi.onrender.com' + url
        }
        return url.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2').replace(/\/+$/, '')
    }

    // 2. Web (BOTH Local Dev AND Production):
    //    ALWAYS use relative '/api/v1' so cookies remain same-origin.
    //
    //    Spring Boot session auth uses JSESSIONID cookies. If the frontend
    //    calls a different origin (e.g. https://skincarestoreapi.onrender.com),
    //    the browser BLOCKS the cookie on every request after login → 401.
    //
    //    How the proxy layer works:
    //    • Local Dev:  Vite proxy (vite.config.ts) forwards /api/* → backend from .env
    //    • Production: Cloudflare Worker (worker.js) forwards /api/* → Render backend
    //    • Vercel:     vercel.json rewrites forward /api/* → Render backend
    //
    //    The .env VITE_API_BASE_URL is used ONLY by vite.config.ts to know
    //    where to proxy to, and by Capacitor native above. Web browser code
    //    always uses the relative path.
    return '/api/v1'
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