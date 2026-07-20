import { createApp } from "vue"
import { createPinia } from "pinia"
import { createHead } from "@vueuse/head"
import vue3GoogleLogin from "vue3-google-login"
import { Capacitor } from "@capacitor/core"
import { GoogleAuth } from "@codetrix-studio/capacitor-google-auth"

import App from "./App.vue"
import router from "./router/app.route"
import { useAuthStore } from "./stores/auth.store"
import i18n from "./i18n"

const app = createApp( App )

const pinia = createPinia()
const head = createHead()

app.use( pinia )
app.use( head )
app.use( i18n )

if ( Capacitor.isNativePlatform() )
{
	// Native Android — initialize Capacitor Google Auth plugin
	// This reads serverClientId from capacitor.config.ts (GoogleAuth plugin section)
	try
	{
		await GoogleAuth.initialize()
	}
	catch ( err )
	{
		console.error( '[GoogleAuth] Failed to initialize on Android:', err )
	}
}
else
{
	// Web — register GIS (Google Identity Services) plugin
	const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
	if ( !clientId )
	{
		console.error( '[GoogleLogin] VITE_GOOGLE_CLIENT_ID is not set in .env — Google login will not work on web.' )
	}
	else
	{
		app.use( vue3GoogleLogin, { clientId } )
	}
}

// Restore authentication
const auth = useAuthStore()
await auth.initAuth()

// Router
app.use( router )
await router.isReady()

app.mount( "#app" )