import { createApp } from "vue"
import { createPinia } from "pinia"
import App from "./App.vue"
import router from "./router/app.route"
import { useAuthStore } from "./stores/auth.store"

const app = createApp( App )
const pinia = createPinia()

app.use( pinia )
app.use( router )

// ─── Silent auth restore on page load ─────────────────────────────────────────
// initAuth() attempts a silent token refresh using the httpOnly cookie.
// If the cookie is valid → access token is loaded into memory.
// If not → user stays logged out, no error is shown.
const auth = useAuthStore()
auth.initAuth().finally( () =>
{
  // Mount the app AFTER the auth check so the router guards have a token
  app.mount( "#app" )
} )