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
		<div class="text-center mb-6">
			<div class="w-14 h-14 mx-auto mb-4 text-emerald-400 flex items-center justify-center bg-white/10 rounded-full border border-white/20 backdrop-blur-xs shadow-md">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7">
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
					class="text-[11px] text-white/60 hover:text-white underline cursor-pointer"
				>
					Change email/phone
				</button>
			</div>
		</div>

		<!-- Alerts -->
		<div v-if="errorMessage" class="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs text-center backdrop-blur-xs">
			{{ errorMessage }}
		</div>
		<div v-if="successMessage" class="mb-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs text-center backdrop-blur-xs">
			{{ successMessage }}
		</div>

		<!-- 6-digit OTP Inputs (with auto-advance, backspace handling, paste & auto-verify) -->
		<div class="flex justify-center gap-2 sm:gap-3 mb-6" @paste="handlePaste">
			<div v-for="(digit, index) in otp" :key="index" class="relative">
				<input
					aria-label="OTP Input"
					:ref="(el) => setInputRef(el as HTMLInputElement | null, index)"
					type="text"
					inputmode="numeric"
					maxlength="1"
					:value="digit"
					:disabled="isLoading"
					@input="handleInput(index, ($event.target as HTMLInputElement).value)"
					@keydown="handleKeyDown(index, $event)"
					class="w-11 h-12 sm:w-13 sm:h-14 text-center text-xl font-bold bg-white/10 border border-white/20 text-white placeholder-white/40 focus:bg-white/20 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40 focus:outline-none transition-all duration-200 shadow-lg rounded-xl"
					:class="{ 'border-emerald-400 ring-1 ring-emerald-400 bg-emerald-400/10': digit }"
					placeholder=""
				/>
			</div>
		</div>

		<!-- Resend with 60s Cooldown Countdown -->
		<div class="text-center mb-6">
			<span class="text-white/60 text-sm">Didn't get the code? </span>
			<button
				type="button"
				@click="handleResend"
				aria-label="resend code"
				:disabled="cooldown > 0 || isResending || !currentIdentifier"
				class="text-emerald-300 hover:text-emerald-200 text-sm font-semibold transition-colors duration-200 underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
			>
				{{ isResending ? 'Sending...' : (cooldown > 0 ? `Resend Code (${cooldown}s)` : 'Resend Code') }}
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
		<button
			type="button"
			@click="handleVerify"
			:disabled="isLoading || !isComplete || !currentIdentifier"
			aria-label="verify code"
			class="w-full py-3.5 rounded-2xl bg-color text-white font-bold text-sm uppercase tracking-wide transition-all duration-200 hover:bg-[#16a34a] hover:shadow-[0_5px_15px_rgba(20,164,77,0.4)] disabled:opacity-40 disabled:cursor-not-allowed mb-6 shadow-md cursor-pointer flex items-center justify-center gap-2"
		>
			<span v-if="isLoading" class="flex items-center justify-center gap-2">
				<svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
					<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
					<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
				</svg>
				Verifying…
			</span>
			<span v-else>Verify &amp; Activate</span>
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
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Swal from 'sweetalert2'
import { useAuthStore } from '../stores/auth.store'
import { sendOtp, verifyOtp } from '../services/authService'
import TurnstileWidget from '../components/TurnstileWidget.vue'

const otp = ref<string[]>(['', '', '', '', '', ''])
const inputRefs = ref<(HTMLInputElement | null)[]>([])
const otpToken = ref<string>('')
const turnstileRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)
const isLoading = ref<boolean>(false)
const isResending = ref<boolean>(false)
const isEditingIdentifier = ref<boolean>(false)
const manualIdentifier = ref<string>('')
const errorMessage = ref<string>('')
const successMessage = ref<string>('')

// 60-second cooldown timer for resend
const cooldown = ref<number>(60)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// Combined 6-digit OTP code & completion validator
const fullOtp = computed(() => otp.value.join(''))
const isComplete = computed(() => fullOtp.value.length === 6 && /^\d{6}$/.test(fullOtp.value))

const currentIdentifier = computed(() => {
	if (manualIdentifier.value.trim()) {
		return manualIdentifier.value.trim()
	}
	const qId = (route.query.identifier || route.query.email || route.query.phone || route.query.phoneNumber) as string
	if (qId && qId.trim()) {
		return qId.trim()
	}
	const storedEmail = localStorage.getItem('pending_otp_email') || localStorage.getItem('pending_otp_identifier')
	if (storedEmail && storedEmail.trim()) {
		return storedEmail.trim()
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
	localStorage.setItem('pending_otp_email', manualIdentifier.value.trim())
	isEditingIdentifier.value = false
}

function setInputRef(el: HTMLInputElement | null, index: number): void {
	inputRefs.value[index] = el
}

function startCooldownTimer(seconds = 60) {
	cooldown.value = seconds
	if (cooldownTimer) clearInterval(cooldownTimer)
	cooldownTimer = setInterval(() => {
		if (cooldown.value > 0) {
			cooldown.value--
		} else {
			if (cooldownTimer) {
				clearInterval(cooldownTimer)
				cooldownTimer = null
			}
		}
	}, 1000)
}

// Single-digit entry with auto-advance and instant auto-verify on 6th digit
function handleInput(index: number, val: string): void {
	const clean = val.replace(/\D/g, '')
	otp.value[index] = clean ? clean.slice(-1) : ''
	errorMessage.value = ''

	if (clean && index < 5) {
		inputRefs.value[index + 1]?.focus()
	}

	// Auto-verify when all 6 digits are entered
	if (isComplete.value) {
		handleVerify()
	}
}

// Backspace navigation & arrow key navigation
function handleKeyDown(index: number, e: KeyboardEvent): void {
	if (e.key === 'Backspace') {
		if (!otp.value[index] && index > 0) {
			otp.value[index - 1] = ''
			inputRefs.value[index - 1]?.focus()
		}
	} else if (e.key === 'ArrowLeft' && index > 0) {
		inputRefs.value[index - 1]?.focus()
	} else if (e.key === 'ArrowRight' && index < 5) {
		inputRefs.value[index + 1]?.focus()
	}
}

// Paste handling: distributes 6 digits across all boxes and auto-verifies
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

	const nextIndex = Math.min(digits.length - 1, 5)
	inputRefs.value[nextIndex]?.focus()

	// If full 6 digits were pasted, automatically verify
	if (isComplete.value) {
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

// Submit Verification Request
async function handleVerify(): Promise<void> {
	if (!isComplete.value || isLoading.value) return

	const code = fullOtp.value
	const target = currentIdentifier.value
	if (!target) {
		errorMessage.value = 'Target identifier required. Please enter your email or phone.'
		toast().fire({
			icon: 'warning',
			title: 'Target Required',
			text: 'Please enter your email or phone number to verify.'
		})
		isEditingIdentifier.value = true
		return
	}

	// Retrieve freshest token from widget if available
	if (!otpToken.value && turnstileRef.value) {
		const direct = turnstileRef.value.getResponse()
		if (direct) otpToken.value = direct
	}

	if (!otpToken.value) {
		errorMessage.value = 'Please complete the Cloudflare security verification below before verifying.'
		toast().fire({
			icon: 'warning',
			title: 'Security Check Required',
			text: 'Please complete the Cloudflare security verification below.'
		})
		return
	}

	errorMessage.value = ''
	successMessage.value = ''
	isLoading.value = true

	try {
		const res = await verifyOtp(target, code, undefined, otpToken.value)
		const rawData = res?.data || res

		successMessage.value = res?.message || 'Account activated successfully! Redirecting...'
		toast().fire({
			icon: 'success',
			title: res?.message || 'Account activated successfully!'
		})

		// Reset Turnstile token so it's not reused
		otpToken.value = ''
		turnstileRef.value?.reset()

		// Store JWT tokens & user info if returned for automatic login
		if (rawData?.accessToken) {
			authStore.setTokens(rawData.accessToken, rawData.refreshToken)
			localStorage.setItem('accessToken', rawData.accessToken)
			if (rawData.refreshToken) {
				localStorage.setItem('refreshToken', rawData.refreshToken)
			}
		}

		if (rawData?.id || rawData?.email || rawData?.role) {
			const activeUser = {
				id: String(rawData.id || rawData.userId || ''),
				userId: String(rawData.id || rawData.userId || ''),
				email: rawData.email || target,
				role: rawData.role || 'ROLE_USER',
				roles: [rawData.role || 'ROLE_USER'],
				firstName: rawData.firstName || rawData.userName || '',
				lastName: rawData.lastName || '',
				phoneNumber: rawData.phoneNumber || null,
				avatar: rawData.avatar || null,
				gender: rawData.gender ?? 0,
				isOtpVerified: true,
				status: 'ACTIVE',
			}
			authStore.setUser(activeUser as any)
			localStorage.setItem('user', JSON.stringify(activeUser))
		}

		// Clear pending identifier from store & storage
		authStore.setPendingOtpIdentifier(null)
		localStorage.removeItem('pending_otp_email')
		localStorage.removeItem('pending_otp_identifier')

		// Auto-redirect to dashboard or home after 800ms
		setTimeout(async () => {
			const userRole = authStore.user?.role || rawData?.role || 'ROLE_USER'
			if (userRole === 'ROLE_USER') {
				await router.replace('/')
			} else {
				await router.replace('/dashboard')
			}
		}, 800)

	} catch (error: any) {
		errorMessage.value = error.message || 'Verification failed. Please check the OTP code.'
		otpToken.value = ''
		turnstileRef.value?.reset()

		// Clear inputs and refocus first box on failure
		otp.value = ['', '', '', '', '', '']
		inputRefs.value[0]?.focus()

		toast().fire({
			icon: 'error',
			title: error.message || 'Verification failed. Please check the OTP code.'
		})
	} finally {
		isLoading.value = false
	}
}

// Resend OTP with cooldown & Turnstile token
async function handleResend(): Promise<void> {
	if (cooldown.value > 0 || isResending.value) return

	const target = currentIdentifier.value
	if (!target) {
		toast().fire({
			icon: 'warning',
			title: 'No email or phone number provided.'
		})
		isEditingIdentifier.value = true
		return
	}

	// Retrieve freshest token from widget if available
	if (!otpToken.value && turnstileRef.value) {
		const direct = turnstileRef.value.getResponse()
		if (direct) otpToken.value = direct
	}

	if (!otpToken.value) {
		errorMessage.value = 'Please complete the Cloudflare security verification below before resending code.'
		toast().fire({
			icon: 'warning',
			title: 'Security Verification Required',
			text: 'Please complete the Cloudflare security verification below before requesting a new code.'
		})
		return
	}

	isResending.value = true
	errorMessage.value = ''
	successMessage.value = ''

	try {
		const res = await sendOtp(target, otpToken.value)
		const infoMsg = res?.data ? ` (Mock OTP: ${res.data})` : ''
		successMessage.value = `New OTP sent to ${target}!${infoMsg}`
		toast().fire({
			icon: 'success',
			title: `New OTP sent to ${target}!${infoMsg}`
		})

		// Reset inputs and focus first digit
		otp.value = ['', '', '', '', '', '']
		inputRefs.value[0]?.focus()

		// Restart 60s cooldown timer
		startCooldownTimer(60)

		// Reset Turnstile token for next attempt
		otpToken.value = ''
		turnstileRef.value?.reset()
	} catch (error: any) {
		errorMessage.value = error.message || 'Failed to resend OTP.'
		toast().fire({
			icon: 'error',
			title: error.message || 'Failed to resend OTP.'
		})
		otpToken.value = ''
		turnstileRef.value?.reset()
	} finally {
		isResending.value = false
	}
}

onMounted(() => {
	// Auto-focus the first box on mount
	inputRefs.value[0]?.focus()
	// Start initial cooldown
	startCooldownTimer(60)
})

onBeforeUnmount(() => {
	if (cooldownTimer) {
		clearInterval(cooldownTimer)
		cooldownTimer = null
	}
})
</script>
