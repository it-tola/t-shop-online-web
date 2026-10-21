<template>
	<!-- Background -->
	<div class="absolute inset-0 z-0">
		<img fetchpriority="high" src="https://media.giphy.com/media/xJT7pzbviKNqTqF1Ps/giphy.gif" alt="Tunnel animation"
			class="w-full h-full object-cover opacity-60" />
		<div class="absolute inset-0 bg-linear-to-b from-blue-600/80 via-blue-800/90 to-black/95" />
	</div>

	<!-- Content -->
	<div class="relative z-10 p-6 sm:p-8 py-14 max-w-md mx-auto w-full">

		<!-- Header -->
		<div class="text-center mb-8">
			<div class="w-10 h-10 mx-auto mb-6 text-white flex items-center justify-center bg-white/10 rounded-full border border-white/20">
				<svg viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6">
					<path d="M13 0L4 14h6l-2 10 9-14h-6l2-10z" />
				</svg>
			</div>
			<h1 class="text-2xl font-semibold text-white mb-3">Enter verification code</h1>
			<p class="text-white/70 text-sm leading-relaxed">
				We sent a verification code to<br />
				<span class="text-white font-medium break-all">{{ targetEmail || 'your email' }}</span>
			</p>
		</div>

		<!-- OTP Inputs -->
		<div class="flex justify-center gap-2 sm:gap-3 mb-8">
			<div v-for="(digit, index) in otp" :key="index" class="relative">
				<input aria-label="OTP Input" :ref="(el) => setInputRef(el as HTMLInputElement | null, index)" type="text"
					inputmode="numeric" maxlength="1" :value="digit"
					@input="handleChange(index, ($event.target as HTMLInputElement).value)"
					@keydown="handleKeyDown(index, $event)"
					@paste="handlePaste($event)"
					class="w-11 h-12 sm:w-13 sm:h-14 text-center text-xl font-bold bg-white/10 border border-white/20 text-white placeholder-white/40 focus:bg-white/20 focus:border-white/50 focus:outline-none transition-all duration-200 shadow-lg rounded-xl"
					placeholder="" />
			</div>
		</div>

		<!-- Resend -->
		<div class="text-center mb-8">
			<span class="text-white/60 text-sm">Didn't get the code? </span>
			<button @click="handleResend" aria-label="resend code" :disabled="isResending || !targetEmail"
				class="text-white/90 hover:text-white text-sm font-medium transition-colors duration-200 underline disabled:opacity-50 cursor-pointer">
				{{ isResending ? 'Sending...' : 'Resend' }}
			</button>
		</div>

		<!-- Verify Button -->
		<button @click="handleVerify" :disabled="isLoading || otp.join('').length !== 6 || !targetEmail" aria-label="verify code"
			class="w-full py-3.5 rounded-2xl bg-white text-blue-900 font-bold text-sm transition-all duration-200 hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed mb-6 shadow-md cursor-pointer">
			<span v-if="isLoading" class="flex items-center justify-center gap-2">
				<svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
					<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
					<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
				</svg>
				Verifying…
			</span>
			<span v-else>Verify</span>
		</button>

		<!-- Back / Switch link -->
		<div class="text-center">
			<button type="button" @click="router.push('/register')" class="text-white/70 hover:text-white text-xs underline cursor-pointer">
				Back to Sign in / Sign up
			</button>
		</div>

	</div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Swal from 'sweetalert2'
import { useAuthStore } from '../stores/auth.store'
import { sendEmailOtp, verifyEmailOtp } from '../services/authService'

const otp = ref<string[]>(['', '', '', '', '', ''])
const isLoading = ref<boolean>(false)
const isResending = ref<boolean>(false)
const inputRefs: (HTMLInputElement | null)[] = []
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const targetEmail = computed(() => {
	const queryEmail = route.query.email as string
	if (queryEmail && queryEmail.trim()) {
		return queryEmail.trim()
	}
	const storedEmail = localStorage.getItem('pending_otp_email')
	if (storedEmail && storedEmail.trim()) {
		return storedEmail.trim()
	}
	return authStore.user?.email || ''
})

function setInputRef(el: HTMLInputElement | null, index: number): void {
	inputRefs[index] = el
}

function handleChange(index: number, value: string): void {
	const clean = value.replace(/\D/g, '')
	if (!clean) {
		otp.value[index] = ''
		return
	}
	otp.value[index] = clean.slice(-1)
	if (index < 5) {
		inputRefs[index + 1]?.focus()
	}
}

function handleKeyDown(index: number, e: KeyboardEvent): void {
	if (e.key === 'Backspace' && !otp.value[index] && index > 0) {
		otp.value[index - 1] = ''
		inputRefs[index - 1]?.focus()
	}
}

function handlePaste(e: ClipboardEvent): void {
	e.preventDefault()
	const pasteData = e.clipboardData?.getData('text') || ''
	const digits = pasteData.replace(/\D/g, '').slice(0, 6).split('')
	if (!digits.length) return

	digits.forEach((digit, i) => {
		if (i < 6) {
			otp.value[i] = digit
		}
	})

	const nextIndex = Math.min(digits.length, 5)
	inputRefs[nextIndex]?.focus()

	// If full 6 digits were pasted, automatically verify
	if (digits.length === 6) {
		handleVerify()
	}
}

const toast = () => Swal.mixin({
	toast: true,
	position: 'top-end',
	showConfirmButton: false,
	timer: 3000,
	timerProgressBar: true,
})

async function handleVerify(): Promise<void> {
	const code = otp.value.join('')
	if (code.length !== 6) return

	if (!targetEmail.value) {
		Swal.fire({
			icon: 'warning',
			title: 'Email Required',
			text: 'No email found to verify. Please enter or register your email.'
		})
		return
	}

	isLoading.value = true
	try {
		const message = await verifyEmailOtp(targetEmail.value, code)

		toast().fire({
			icon: 'success',
			title: message || 'Email verified successfully!'
		})

		localStorage.removeItem('pending_otp_email')

		if (authStore.user) {
			authStore.user.isOtpVerified = true
			authStore._persistSession()
			if (authStore.user.role === 'ROLE_USER') {
				router.push('/')
			} else {
				router.push('/dashboard')
			}
		} else {
			// Redirect back to login with success notice
			router.push({ name: 'register', query: { verified: 'true' } })
		}
	} catch (error: any) {
		toast().fire({
			icon: 'error',
			title: error.message || 'Verification failed. Please check the OTP code.'
		})
	} finally {
		isLoading.value = false
	}
}

async function handleResend(): Promise<void> {
	if (!targetEmail.value) {
		toast().fire({
			icon: 'warning',
			title: 'No email provided.'
		})
		return
	}

	isResending.value = true
	try {
		await sendEmailOtp(targetEmail.value)
		toast().fire({
			icon: 'success',
			title: `New OTP sent to ${targetEmail.value}!`
		})
		otp.value = ['', '', '', '', '', '']
		inputRefs[0]?.focus()
	} catch (error: any) {
		toast().fire({
			icon: 'error',
			title: error.message || 'Failed to resend OTP.'
		})
	} finally {
		isResending.value = false
	}
}

onMounted(() => {
	inputRefs[0]?.focus()
})
</script>
