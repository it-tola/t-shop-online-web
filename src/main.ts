import { createApp } from "vue"
import { createPinia } from "pinia"
import App from "./App.vue"
import router from "./router/app.route"
import { useAuthStore } from "./stores/auth.store"

const app = createApp( App )
const pinia = createPinia()

app.use( pinia )

// ✅ CRITICAL: restore session BEFORE installing the router.
// The router's first beforeEach fires the moment app.use(router) is called.
// If initAuth() runs after that, the store is still empty on the first
// navigation and the guard redirects you to /register every time you refresh.
const auth = useAuthStore()
auth.initAuth()   // synchronous — reads localStorage, no await needed

app.use( router )
app.mount( "#app" )