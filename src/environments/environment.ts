// import { Capacitor } from '@capacitor/core'

// interface Environment
// {
// 	apiBaseUrl: string
// 	isProd: boolean
// }

// let apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined

// if ( !apiBaseUrl )
// {
// 	throw new Error( "[env] VITE_API_BASE_URL is not defined. Add it to your .env file." )
// }

// // Map localhost to 10.0.2.2 for Android Emulator
// if ( Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android' )
// {
// 	apiBaseUrl = apiBaseUrl.replace( 'localhost', '10.0.2.2' ).replace( '127.0.0.1', '10.0.2.2' )
// }

// export const env: Environment = {
// 	apiBaseUrl,
// 	isProd: import.meta.env.PROD,
// }

import { Capacitor } from '@capacitor/core'

interface Environment {
    apiBaseUrl: string
    isProd: boolean
    googleClientIdWeb: string
    googleClientIdAndroid: string
}

let apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined

if (!apiBaseUrl) {
    throw new Error("[env] VITE_API_BASE_URL is not defined. Add it to your .env file.")
}

// Map localhost / 127.0.0.1 to 10.0.2.2 ONLY if using Android Emulator
if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    apiBaseUrl = apiBaseUrl.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2')
}

export const env: Environment = {
    apiBaseUrl,
    isProd: import.meta.env.PROD,
    googleClientIdWeb: import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB || '',
    googleClientIdAndroid: import.meta.env.VITE_GOOGLE_CLIENT_ID_ANDROID || '',
}