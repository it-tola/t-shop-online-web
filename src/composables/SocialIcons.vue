<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '../stores/auth.store'
import type { GoogleCredentialResponse } from '../types/google.ts'
import { useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import { Capacitor } from '@capacitor/core'
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth'

const router = useRouter()
const authStore = useAuthStore()

// Check if platform is android or ios (ensures GIS web script never renders on mobile)
const platform = Capacitor.getPlatform()
const isNative = ref(platform === 'android' || platform === 'ios' || Capacitor.isNativePlatform())

onMounted(() => {
    if (Capacitor.isNativePlatform()) {
        isNative.value = true

        // Add this initialization:
        GoogleAuth.initialize({
            clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID_WEB,
            scopes: ['profile', 'email'],
            grantOfflineAccess: true,
        })
    }
})

const isLoading = ref(false)

let mounted = true
onBeforeUnmount(() => {
    mounted = false
    window.google?.accounts?.id?.cancel?.()
})

// ─── Shared toast mixin ───────────────────────────────────────────────────────
const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3500,
    timerProgressBar: true,
    didOpen: (el) => {
        el.onmouseenter = Swal.stopTimer
        el.onmouseleave = Swal.resumeTimer
    },
})

// ─── Shared: send idToken to backend & navigate ───────────────────────────────
const finishLogin = async (idToken: string) => {
    isLoading.value = true
    try {
        const message = await authStore.loginWithGoogle(idToken)

        if (!mounted) return

        toast.fire({
            icon: 'success',
            title: message || 'Signed in with Google!',
        })

        if (authStore.isAdmin) await router.push('/dashboard')
        else await router.push('/inventory')
    } catch (error) {
        if (!mounted) return
        toast.fire({
            icon: 'error',
            title: error instanceof Error ? error.message : 'Google login failed',
        })
    } finally {
        if (mounted) isLoading.value = false
    }
}

// ─── Web flow: GIS one-tap callback ──────────────────────────────────────────
const googleCallback = async (response: GoogleCredentialResponse) => {
    if (!mounted) return

    if (!response?.credential) {
        toast.fire({ icon: 'error', title: 'No credential received from Google' })
        return
    }
    await finishLogin(response.credential)
}

// ─── Android flow: Capacitor Google Auth ─────────────────────────────────────
// const nativeGoogleSignIn = async () => {
//     if (isLoading.value) return

//     try {
//         const googleUser = await GoogleAuth.signIn()
//         if (!mounted) return

//         const idToken = googleUser?.authentication?.idToken
//         if (!idToken) {
//             toast.fire({ icon: 'error', title: 'Google did not return an ID token' })
//             return
//         }

//         await finishLogin(idToken)
//     } catch (error: unknown) {
//         if (!mounted) return
//         const msg = error instanceof Error ? error.message : String(error)
//         const isCancelled = msg.toLowerCase().includes('cancel')
//             || msg.toLowerCase().includes('12501')
//             || msg.toLowerCase().includes('sign_in_cancelled')

//         if (!isCancelled) {
//             toast.fire({
//                 icon: 'error',
//                 title: msg || 'Google sign-in failed',
//             })
//         }
//     }
// }


// Add this to catch the specific error code
const nativeGoogleSignIn = async () => {
    if (isLoading.value) return
    isLoading.value = true

    try {
        const googleUser = await GoogleAuth.signIn()
        console.log('Login Success:', googleUser)

        const idToken = googleUser?.authentication?.idToken
        if (!idToken) throw new Error('No ID Token')

        await finishLogin(idToken)
    } catch (error: any) {
        console.error('Google Sign In Error:', error)

        // This is the important part: see the error code in the toast
        let errorMessage = error.message || JSON.stringify(error)

        // Common Android Error Codes:
        // 10: Developer Error (Usually SHA-1 or Client ID mismatch)
        // 7: Network Error
        // 12501: Cancelled by user

        if (errorMessage.includes('10')) {
            errorMessage = 'Developer Error (Check SHA-1 Fingerprint in Google Console)'
        }

        if (!errorMessage.toLowerCase().includes('cancel')) {
            toast.fire({
                icon: 'error',
                title: 'Sign-in failed',
                text: errorMessage // Show detailed error
            })
        }
    } finally {
        isLoading.value = false
    }
}
</script>

<template>
    <GoogleLogin v-if="!isNative" ref="googleLoginRef" :callback="googleCallback" />
    <button v-else class="google-btn" :disabled="isLoading" @click="nativeGoogleSignIn"
        aria-label="sign in with Google">
        <span v-if="isLoading" class="google-btn__spinner" />
        <svg v-else class="google-btn__icon" viewBox="0 0 24 24">
            <path fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
            <path fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        <span>{{ isLoading ? 'Signing in…' : 'Sign in with Google' }}</span>
    </button>
</template>

<style scoped>
.google-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 20px;
    border: 1.5px solid #dadce0;
    border-radius: 50px;
    background: #fff;
    color: #3c4043;
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: box-shadow 0.2s, border-color 0.2s;
    white-space: nowrap;
    user-select: none;
}

.google-btn:hover:not(:disabled) {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    border-color: #c6c6c6;
}

.google-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
}

.google-btn__icon {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
}

.google-btn__spinner {
    width: 18px;
    height: 18px;
    border: 2.5px solid #dadce0;
    border-top-color: #4285F4;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
</style>