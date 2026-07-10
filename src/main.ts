import { createApp } from "vue"
import { createPinia } from "pinia"
import { createHead } from "@vueuse/head"
import vue3GoogleLogin from 'vue3-google-login'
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
app.use( vue3GoogleLogin, {
	clientId: '731941916866-ddbasncoom4l5s6bl88rl48pe2l7f1cd.apps.googleusercontent.com'
} )

app.mount( "#app" )