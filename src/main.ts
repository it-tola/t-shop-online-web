// import { createApp } from "vue"
// import { createPinia } from "pinia"
// import { createHead } from "@vueuse/head"
// import vue3GoogleLogin from "vue3-google-login"
// import { Capacitor } from "@capacitor/core"
// import { GoogleAuth } from "@codetrix-studio/capacitor-google-auth"

// import App from "./App.vue"
// import router from "./router/app.route"
// import { useAuthStore } from "./stores/auth.store"
// import i18n from "./i18n"

// const app = createApp(App)

// const pinia = createPinia()
// const head = createHead()

// app.use(pinia)
// app.use(head)
// app.use(i18n)

// if (Capacitor.isNativePlatform()) {
// 	try {
// 		await GoogleAuth.initialize()
// 	} catch (err) {
// 		console.error('[GoogleAuth] Failed to initialize on Android:', err)
// 	}
// } else {
// 	const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
// 	if (!clientId) {
// 		console.error('[GoogleLogin] VITE_GOOGLE_CLIENT_ID is not set in .env — Google login will not work on web.')
// 	} else {
// 		app.use(vue3GoogleLogin, {
// 			clientId,
// 			idConfiguration: {
// 				use_fedcm_for_prompt: false,
// 				auto_select: false,
// 			},
// 		})
// 	}
// }

// const auth = useAuthStore()
// await auth.initAuth()

// // Router
// app.use(router)
// await router.isReady()

// app.mount("#app")
// import { createApp } from "vue"
// import { createPinia } from "pinia"
// import { createHead } from "@vueuse/head"
// import vue3GoogleLogin from "vue3-google-login"
// import { Capacitor } from "@capacitor/core"
// import { GoogleAuth } from "@codetrix-studio/capacitor-google-auth"

// import App from "./App.vue"
// import router from "./router/app.route"
// import { useAuthStore } from "./stores/auth.store"
// import i18n from "./i18n"

// const app = createApp(App)

// const pinia = createPinia()
// const head = createHead()

// app.use(pinia)
// app.use(head)
// app.use(i18n)

// if (Capacitor.isNativePlatform()) {
//     try {
//         await GoogleAuth.initialize({
//             clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID_ANDROID,
//             scopes: ['profile', 'email'],
//             grantOfflineAccess: true,
//         })
//     } catch (err) {
//         console.error('[GoogleAuth] Failed to initialize on Android:', err)
//     }
// } else {
//     const webClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB
//     if (!webClientId) {
//         console.error('[GoogleLogin] VITE_GOOGLE_CLIENT_ID_WEB is not set in .env — Google login will not work on web.')
//     } else {
//         app.use(vue3GoogleLogin, {
//             clientId: webClientId,
//             idConfiguration: {
//                 use_fedcm_for_prompt: false,
//                 auto_select: false,
//             },
//         })
//     }
// }

// const auth = useAuthStore()
// await auth.initAuth()

// // Router
// app.use(router)
// await router.isReady()

// app.mount("#app")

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
    if (!webClientId) {
        console.error('[GoogleAuth] VITE_GOOGLE_CLIENT_ID_WEB is not set in .env — Google login will not work on Android.')
    } else {
        try {
            await GoogleAuth.initialize({
                clientId: webClientId, // must be the Web client ID, not the Android one
                scopes: ['profile', 'email'],
                grantOfflineAccess: true,
            })
        } catch (err) {
            console.error('[GoogleAuth] Failed to initialize on Android:', err)
        }
    }
} else {
    const webClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB
    if (!webClientId) {
        console.error('[GoogleLogin] VITE_GOOGLE_CLIENT_ID_WEB is not set in .env — Google login will not work on web.')
    } else {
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
await auth.initAuth()

// Router
app.use(router)
await router.isReady()

app.mount("#app")