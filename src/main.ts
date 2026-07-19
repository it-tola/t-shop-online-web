import { createApp } from "vue"
import { createPinia } from "pinia"
import { createHead } from "@vueuse/head"
import vue3GoogleLogin from "vue3-google-login"
import { Capacitor } from "@capacitor/core"
import { GoogleAuth } from "@codetrix-studio/capacitor-google-auth"

import App from "./App.vue"
import router from "./router/app.route"
import { useAuthStore } from "./stores/auth.store"

const app = createApp( App )

const pinia = createPinia()
const head = createHead()

app.use( pinia )
app.use( head )

if ( Capacitor.isNativePlatform() )
{
	// Native Android — initialize Capacitor Google Auth plugin
	await GoogleAuth.initialize()
}
else
{
	// Web — initialize GIS-based plugin
	app.use( vue3GoogleLogin, {
		clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
	} )
}

// Restore authentication
const auth = useAuthStore()
await auth.initAuth()

// Router
app.use( router )
await router.isReady()

app.mount( "#app" )