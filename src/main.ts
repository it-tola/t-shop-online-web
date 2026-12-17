import { createApp } from "vue"
import { createPinia } from "pinia"
import { createHead } from "@vueuse/head"
import vue3GoogleLogin from "vue3-google-login"
import { Capacitor } from "@capacitor/core"
import { SocialLogin } from "@capgo/capacitor-social-login"

import App from "./App.vue"
import router from "./router/app.route"
import { useAuthStore } from "./stores/auth.store"
import i18n from "./i18n"
import { IonicVue } from "@ionic/vue"
import "@ionic/vue/css/core.css"

const app = createApp(App)

const pinia = createPinia()
const head = createHead()

app.use(pinia)
app.use(head)
app.use(i18n)
app.use(IonicVue)

if (Capacitor.isNativePlatform()) {
    const webClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB
    if (webClientId) {
        try {
            await SocialLogin.initialize({
                google: {
                    webClientId,
                    mode: 'online',
                },
            })
        } catch (err) {
            console.error('[SocialLogin] Failed to initialize Google sign-in:', err)
        }
    }
} else {
    const webClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB
    if (webClientId) {
        app.use(vue3GoogleLogin, {
            clientId: webClientId,
            idConfiguration: {
                use_fedcm_for_prompt: false,
                auto_select: false,
            },
        })
    }
}

const auth = useAuthStore()
// Mount public routes immediately; protected routes await this shared initialization.
void auth.initAuth()

// Router
app.use(router)
app.mount("#app")
