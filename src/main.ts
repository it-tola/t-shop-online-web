import { createApp } from "vue"
import { createPinia } from "pinia"
import { createHead } from "@vueuse/head"
import { Capacitor } from "@capacitor/core"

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
    try {
        const { StatusBar, Style } = await import("@capacitor/status-bar")
        await StatusBar.setOverlaysWebView({ overlay: false })
        await StatusBar.setBackgroundColor({ color: "#15803d" })
        await StatusBar.setStyle({ style: Style.Dark })
    } catch (err) {
        console.warn("[StatusBar] Failed to configure status bar:", err)
    }

    const webClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB
    if (webClientId) {
        try {
            const { SocialLogin } = await import("@capgo/capacitor-social-login")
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
}

const auth = useAuthStore()
// Mount public routes immediately; protected routes await this shared initialization.
void auth.initAuth()

// Router
let googleLoginInitialized = false
router.beforeEach(async (to) => {
    const webClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB
    if (to.name !== "register" || Capacitor.isNativePlatform() || !webClientId || googleLoginInitialized) {
        return true
    }

    const { default: vue3GoogleLogin } = await import("vue3-google-login")
    app.use(vue3GoogleLogin, {
        clientId: webClientId,
        idConfiguration: {
            use_fedcm_for_prompt: false,
            auto_select: false,
        },
    })
    googleLoginInitialized = true
    return true
})

app.use(router)
app.mount("#app")
