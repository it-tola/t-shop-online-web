import { createApp } from "vue"
import { createPinia } from "pinia"
import { createHead } from "@vueuse/head"

import App from "./App.vue"
import router from "./router/app.route"
import { useAuthStore } from "./stores/auth.store"

const app = createApp( App )
const pinia = createPinia()
const head = createHead()

app.use( pinia )
app.use( head )

const auth = useAuthStore()

await auth.initAuth()

app.use( router )

await router.isReady()

app.mount( "#app" )