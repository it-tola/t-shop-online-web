<template>
	<!-- Background -->
	<div class="absolute inset-0 z-0">
		<img fetchpriority="high" src="https://media.giphy.com/media/xJT7pzbviKNqTqF1Ps/giphy.gif" alt="Tunnel animation"
			class="w-full h-full object-cover opacity-50" />
		<div class="absolute inset-0 bg-linear-to-b from-emerald-800/85 via-emerald-950/90 to-black/95" />
	</div>

	<!-- Content -->
	<div class="relative z-10 p-6 sm:p-8 py-14 max-w-md mx-auto w-full">

		<!-- Header -->
		<div class="text-center mb-8">
			<div class="w-12 h-12 mx-auto mb-5 text-emerald-400 flex items-center justify-center bg-white/10 rounded-full border border-white/20 backdrop-blur-xs shadow-md">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6">
					<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
					<path d="m9 12 2 2 4-4"/>
				</svg>
			</div>
			<h1 class="text-2xl font-bold text-white mb-2">Enter Verification Code</h1>
			<p class="text-white/80 text-sm leading-relaxed">
				{{ isEmail ? 'We sent a 6-digit code to your email' : 'We sent a 6-digit SMS code to your phone' }}<br />
				<span class="text-white font-semibold break-all text-base underline decoration-emerald-400 underline-offset-4">
					{{ currentIdentifier || 'your account' }}
				</span>
			</p>

			<!-- Edit / custom identifier toggle if needed -->
			<div class="mt-2" v-if="!currentIdentifier || isEditingIdentifier">
				<div class="flex items-center gap-2 max-w-xs mx-auto mt-2">
					<input
						type="text"
						v-model="manualIdentifier"
						placeholder="Email or Phone Number"
						class="w-full px-3 py-1.5 rounded-lg text-xs bg-white/15 border border-white/30 text-white placeholder-white/50 focus:outline-none focus:ring-1 focus:ring-emerald-400"
					/>
					<button
						type="button"
						@click="saveManualIdentifier"
						class="px-2.5 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition"
					>
						Set
					</button>
				</div>
			</div>
			<div v-else class="mt-1">
				<button
					type="button"
					@click="isEditingIdentifier = true; manualIdentifier = currentIdentifier"
					class="text-[11px] text-white/60 hover:text-white underline"
				>
					Change email/phone
				</button>
			</div>
		</div>

		<!-- OTP Inputs -->
		<div class="flex justify-center gap-2 sm:gap-3 mb-8">
			<div v-for="(digit, index) in otp" :key="index" class="relative">
				<input aria-label="OTP Input" :ref="(el) => setInputRef(el as HTMLInputElement | null, index)" type="text"
					inputmode="numeric" maxlength="1" :value="digit"
					@input="handleChange(index, ($event.target as HTMLInputElement).value)"
					@keydown="handleKeyDown(index, $event)"
					@paste="handlePaste($event)"
					class="w-11 h-12 sm:w-13 sm:h-14 text-center text-xl font-bold bg-white/10 border border-white/20 text-white placeholder-white/40 focus:bg-white/20 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40 focus:outline-none transition-all duration-200 shadow-lg rounded-xl"
					placeholder="" />
			</div>
		</div>

		<!-- Resend -->
		<div class="text-center mb-6">
			<span class="text-white/60 text-sm">Didn't get the code? </span>
			<button @click="handleResend" aria-label="resend code" :disabled="isResending || !currentIdentifier"
				class="text-emerald-300 hover:text-emerald-200 text-sm font-semibold transition-colors duration-200 underline disabled:opacity-50 cursor-pointer">
				{{ isResending ? 'Sending...' : 'Resend Code' }}
			</button>
		</div>

		<!-- Turnstile for OTP verify -->
		<div class="mb-4">
			<TurnstileWidget
				ref="turnstileRef"
				action="otp_verify"
				@success="(t) => otpToken = t"
				@verify="(t) => otpToken = t"
				@expired="() => otpToken = ''"
			/>
		</div>

		<!-- Verify Button -->
		<button @click="handleVerify" :disabled="isLoading || otp.join('').length !== 6 || !currentIdentifier" aria-label="verify code"
			class="w-full py-3.5 rounded-2xl bg-color text-white font-bold text-sm uppercase tracking-wide transition-all duration-200 hover:bg-[#16a34a] hover:shadow-[0_5px_15px_rgba(20,164,77,0.4)] disabled:opacity-40 disabled:cursor-not-allowed mb-6 shadow-md cursor-pointer flex items-center justify-center">
			<span v-if="isLoading" class="flex items-center justify-center gap-2">
				<svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
					<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
					<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
				</svg>
				Verifying…
			</span>
			<span v-else>Verify & Activate</span>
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
import { sendOtp, verifyOtp } from '../services/authService'
import TurnstileWidget from '../components/TurnstileWidget.vue'

const otp = ref<string[]>(['', '', '', '', '', ''])
const otpToken = ref<string>('')
const turnstileRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)
const isLoading = ref<boolean>(false)
const isResending = ref<boolean>(false)
const isEditingIdentifier = ref(false)
const manualIdentifier = ref('')
const inputRefs: (HTMLInputElement | null)[] = []
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const currentIdentifier = computed(() => {
	if (manualIdentifier.value.trim()) {
		return manualIdentifier.value.trim()
	}
	const qId = (route.query.identifier || route.query.email || route.query.phone || route.query.phoneNumber) as string
	if (qId && qId.trim()) {
		return qId.trim()
	}
	if (authStore.pendingOtpIdentifier) {
		return authStore.pendingOtpIdentifier
	}
	return authStore.user?.email || authStore.user?.phoneNumber || ''
})

const isEmail = computed(() => {
	return currentIdentifier.value.includes('@')
})

function saveManualIdentifier(): void {
	if (!manualIdentifier.value.trim()) return
	authStore.setPendingOtpIdentifier(manualIdentifier.value.trim())
	isEditingIdentifier.value = false
}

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
	timer: 3500,
	timerProgressBar: true,
})

async function handleVerify(): Promise<void> {
	const code = otp.value.join('')
	if (code.length !== 6) return

	const target = currentIdentifier.value
	if (!target) {
		Swal.fire({
			icon: 'warning',
			title: 'Target Required',
			text: 'No email or phone number found to verify. Please enter your email or phone.'
		})
		isEditingIdentifier.value = true
		return
	}

	isLoading.value = true
	try {
		const res = await verifyOtp(target, code, undefined, otpToken.value)

		toast().fire({
			icon: 'success',
			title: res?.message || 'Account activated successfully!'
		})

		authStore.setPendingOtpIdentifier(null)

		if (authStore.user) {
			authStore.user.isOtpVerified = true
			authStore.user.status = 'ACTIVE'
			if (authStore.user.role === 'ROLE_USER') {
				await router.replace('/')
			} else {
				await router.replace('/dashboard')
			}
		} else {
			// Redirect back to login with success notice
			await router.replace({ name: 'register', query: { verified: 'true' } })
		}
	} catch (error: any) {
		otpToken.value = ''
		turnstileRef.value?.reset()
		toast().fire({
			icon: 'error',
			title: error.message || 'Verification failed. Please check the OTP code.'
		})
	} finally {
		isLoading.value = false
	}
}

async function handleResend(): Promise<void> {
	const target = currentIdentifier.value
	if (!target) {
		toast().fire({
			icon: 'warning',
			title: 'No email or phone number provided.'
		})
		isEditingIdentifier.value = true
		return
	}

	isResending.value = true
	try {
		const res = await sendOtp(target)
		const infoMsg = res?.data ? ` (Mock OTP: ${res.data})` : ''
		toast().fire({
			icon: 'success',
			title: `New OTP sent to ${target}!${infoMsg}`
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
