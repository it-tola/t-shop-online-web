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

    // If running on Android native app/emulator, relative paths don't have Vite proxy.
    // Map relative paths to backend target (handling localhost -> 10.0.2.2 for Android emulator).
    if (Capacitor.isNativePlatform() || Capacitor.getPlatform() === 'android' || Capacitor.getPlatform() === 'ios') {
        let url = rawUrl
        if (url.startsWith('/')) {
            url = 'https://skincarestoreapi.onrender.com' + url
        }
        return url.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2')
    }

    // On Web (browser dev or prod):
    // Always use relative '/api/v1' so the browser uses the same-origin proxy (http://localhost:5173/api/v1).
    // This allows HttpOnly SameSite=Lax session cookies (JSESSIONID) to work automatically without cross-site blocking.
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