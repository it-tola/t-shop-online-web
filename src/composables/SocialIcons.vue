<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '../stores/auth.store'
import type { GoogleCredentialResponse } from '../types/google.ts'
import { useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import { Capacitor } from '@capacitor/core'
import { SocialLogin } from '@capgo/capacitor-social-login'

const props = withDefaults(defineProps<{ disabled?: boolean }>(), { disabled: false })

const router = useRouter()
const authStore = useAuthStore()

// Check if platform is android or ios (ensures GIS web script never renders on mobile)
const platform = Capacitor.getPlatform()
const isNative = ref(platform === 'android' || platform === 'ios' || Capacitor.isNativePlatform())

onMounted(() => {
    if (Capacitor.isNativePlatform()) {
        isNative.value = true
    }
})

const isLoading = ref(false)

let mounted = true
onBeforeUnmount(() => {
    mounted = false
    ;(window as any).google?.accounts?.id?.cancel?.()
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

        if (authStore.isAdmin) await router.replace('/dashboard')
        else await router.replace('/inventory')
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

// ─── Web flow: GIS one-tap & button callback ────────────────────────────────
const googleCallback = async (response: any) => {
    if (!mounted) return
    // console.log('[Google Login Web] Received response:', response)

    const token = response?.credential || response?.id_token || response?.access_token || response?.code
    if (!token) {
        toast.fire({ icon: 'error', title: 'No credential received from Google' })
        return
    }
    await finishLogin(token)
}

const googleError = (err: any) => {
    console.warn('[Google Login Web Error]:', err)
}

//  Android flow: Capacitor Google Auth
const nativeGoogleSignIn = async () => {
    if (isLoading.value) return
    isLoading.value = true

    try {
        const { result: googleUser } = await SocialLogin.login({
            provider: 'google',
            options: {},
        })
        // console.log('Login Success:', googleUser)

        const idToken = 'idToken' in googleUser ? googleUser.idToken : null
        if (!idToken) throw new Error('No ID Token returned by Google')

        await finishLogin(idToken)
    } catch (error: any) {
        console.error('Google Sign In Error:', error)

        let errorMessage = error?.message || JSON.stringify(error)

        if (errorMessage.includes('10')) {
            errorMessage = 'Developer Error (Check SHA-1 Fingerprint in Google Console)'
        }

        if (!errorMessage.toLowerCase().includes('cancel') && !errorMessage.includes('12501')) {
            toast.fire({
                icon: 'error',
                title: 'Sign-in failed',
                text: errorMessage
            })
        }
    } finally {
        isLoading.value = false
    }
}
</script>

<template>
    <div class="google-auth-wrapper flex justify-center items-center w-full min-h-11" :class="{ 'opacity-50 pointer-events-none': props.disabled }" :aria-disabled="props.disabled">
        <!-- Web: Google Identity Services Official Rendered Button -->
        <div v-if="!isNative" class="flex justify-center items-center w-full">
            <GoogleLogin
                v-if="!props.disabled"
                :callback="googleCallback"
                :error="googleError"
                :buttonConfig="{
                    theme: 'outline',
                    size: 'large',
                    text: 'signin_with',
                    shape: 'pill',
                    width: 240,
                    logo_alignment: 'left'
                }"
            />
            <div v-else class="h-11 w-60 rounded-md border border-gray-200 bg-gray-50" aria-label="Google sign in disabled until security verification completes"></div>
        </div>

        <!-- Android/iOS Native Capacitor Button -->
        <button
            v-else
            type="button"
            class="google-btn"
            :disabled="isLoading || props.disabled"
            @click="nativeGoogleSignIn"
            aria-label="sign in with Google"
        >
            <span v-if="isLoading" class="google-btn__spinner" />
            <svg aria-hidden="true" v-else class="google-btn__icon" viewBox="0 0 24 24">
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
    </div>
</template>

<style scoped>
.google-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 20px;
    border: 1.5px solid #dadce0;
    /* border-radius: 20px; */
    background: #fff;
    color: #3c4043;
    font-size: 14px;
    font-weight: 600;
    /* font-family: inherit; */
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
    /* border-radius: 50%; */
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
</style>
