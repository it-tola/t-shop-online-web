import { Capacitor } from '@capacitor/core'

interface Environment {
    readonly apiBaseUrl: string
    isProd: boolean
    googleClientIdWeb: string
    googleClientIdAndroid: string
}

function resolveApiBaseUrl(): string {
    let url = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:8080/api/v1' || 'https://skincarestoreapi.onrender.com/api/v1'

    // If running on Android native app/emulator, map localhost / 127.0.0.1 to 10.0.2.2
    if (Capacitor.isNativePlatform() || Capacitor.getPlatform() === 'android') {
        url = url.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2')
    }

    return url
}

export const env: Environment = {
    get apiBaseUrl() {
        return resolveApiBaseUrl()
    },
    isProd: import.meta.env.PROD,
    googleClientIdWeb: import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB || '',
    googleClientIdAndroid: import.meta.env.VITE_GOOGLE_CLIENT_ID_ANDROID || '',
}