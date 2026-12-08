<template>
	<!-- Full-screen split-panel layout -->
	<div class="min-h-screen w-full flex items-center justify-center bg-gray-100">
		<div class="w-full max-w-5xl flex shadow-2xl rounded-2xl overflow-hidden min-h-[600px]">

			<!-- ===================== LEFT PANEL (desktop only) ===================== -->
			<div class="hidden md:flex md:w-5/12 bg-black text-white flex-col justify-between p-10 relative overflow-hidden shrink-0">

				<!-- Decorative: blurred vertical strips -->
				<div class="absolute inset-0 flex gap-3 px-4 opacity-20 pointer-events-none">
					<div class="flex-1 rounded-full bg-white/40 blur-2xl"></div>
					<div class="flex-1 rounded-full bg-white/20 blur-2xl mt-8"></div>
					<div class="flex-1 rounded-full bg-white/40 blur-2xl mt-16"></div>
					<div class="flex-1 rounded-full bg-white/20 blur-2xl mt-4"></div>
					<div class="flex-1 rounded-full bg-white/40 blur-2xl mt-12"></div>
					<div class="flex-1 rounded-full bg-white/20 blur-2xl"></div>
				</div>

				<!-- Decorative: coloured circles -->
				<div class="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-orange-400/50 blur-2xl pointer-events-none"></div>
				<div class="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-[#14A44D]/40 blur-2xl pointer-events-none"></div>

				<!-- Brand content (top) -->
				<div class="relative z-10">
					<div class="flex items-center gap-2 mb-8">
						<div class="w-9 h-9 rounded-lg bg-[#14A44D] flex items-center justify-center">
							<Leaf :size="20" class="text-white" />
						</div>
						<span class="font-bold text-lg tracking-wide">SkinCare Admin</span>
					</div>

					<h2 class="text-3xl font-bold leading-tight mb-3">
						{{ isSignUp ? 'Already have\nan account?' : 'New here?\nJoin us today!' }}
					</h2>
					<p class="text-sm text-white/60 leading-relaxed max-w-[220px]">
						{{ isSignUp
							? 'Welcome back! Sign in to continue managing your skincare store.'
							: 'Create your account and discover a world of possibilities!' }}
					</p>
				</div>

				<!-- Toggle button (bottom) -->
				<div class="relative z-10">
					<p class="text-xs text-white/50 mb-3">
						{{ isSignUp ? 'Already have an account?' : "Don't have an account?" }}
					</p>
					<button @click="isSignUp = !isSignUp"
						class="border border-white/60 text-white bg-transparent px-6 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 hover:bg-white/10 hover:-translate-y-0.5">
						{{ isSignUp ? 'Sign In' : 'Sign Up' }}
					</button>
				</div>
			</div>

			<!-- ===================== RIGHT PANEL ===================== -->
			<div class="w-full md:w-7/12 bg-white flex flex-col justify-center px-8 py-10 md:px-12 overflow-y-auto">

				<!-- Logo + Title -->
				<div class="mb-6 text-center">
					<div class="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#14A44D]/10 mb-3">
						<Leaf :size="24" class="text-[#14A44D]" />
					</div>
					<h1 class="text-2xl font-bold text-gray-800">
						{{ isSignUp ? 'Create Account' : 'Welcome Back' }}
					</h1>
					<p class="text-sm text-gray-500 mt-1">
						{{ isSignUp ? 'Fill in the details below to get started.' : 'Sign in to your admin account.' }}
					</p>
				</div>

				<!-- =================== LOGIN FORM =================== -->
				<form v-if="!isSignUp" class="flex flex-col gap-3 w-full max-w-sm mx-auto" @submit.prevent="handleLogin">

					<!-- Phone / Email -->
					<div class="flex flex-col gap-1">
						<div :class="loginErrors.phoneNumber ? 'ring-2 ring-red-400 bg-red-50' : 'bg-gray-100 focus-within:ring-2 focus-within:ring-[#14A44D]'"
							class="flex items-center gap-2 rounded-full px-4 h-12 transition-all focus-within:bg-gray-50">
							<Phone :size="18" class="text-gray-400 shrink-0" />
							<input
								aria-label="Phone Number or Email"
								v-model="loginForm.phoneNumber"
								type="text"
								placeholder="Phone Number or Email"
								@input="loginErrors.phoneNumber = ''"
								class="bg-transparent outline-none border-none text-sm text-gray-700 w-full placeholder:text-gray-400" />
						</div>
						<p v-if="loginErrors.phoneNumber" class="text-xs text-red-500 pl-4 leading-tight">
							{{ loginErrors.phoneNumber }}
						</p>
					</div>

					<!-- Password -->
					<div class="flex flex-col gap-1">
						<div :class="loginErrors.password ? 'ring-2 ring-red-400 bg-red-50' : 'bg-gray-100 focus-within:ring-2 focus-within:ring-[#14A44D]'"
							class="flex items-center gap-2 rounded-full px-4 h-12 transition-all focus-within:bg-gray-50">
							<Lock :size="18" class="text-gray-400 shrink-0" />
							<input
								aria-label="Password"
								v-model="loginForm.password"
								:type="showLoginPassword ? 'text' : 'password'"
								placeholder="Password"
								@input="loginErrors.password = ''"
								class="bg-transparent outline-none border-none text-sm text-gray-700 w-full placeholder:text-gray-400" />
							<button type="button" @click="showLoginPassword = !showLoginPassword"
								aria-label="toggle password visibility"
								class="shrink-0 text-gray-400 hover:text-[#14A44D] transition-colors">
								<component :is="showLoginPassword ? EyeOff : Eye" :size="18" />
							</button>
						</div>
						<p v-if="loginErrors.password" class="text-xs text-red-500 pl-4 leading-tight">
							{{ loginErrors.password }}
						</p>
					</div>

					<!-- Cloudflare Turnstile Verification -->
					<TurnstileWidget
						ref="loginTurnstileRef"
						action="login"
						@success="(t) => turnstileToken = t"
						@verify="(t) => turnstileToken = t"
						@expire="() => { turnstileToken = '' }"
						@expired="() => { turnstileToken = '' }"
						@error="(err) => { turnstileToken = ''; console.warn('[Turnstile Login Error]', err) }"
					/>

					<!-- Submit -->
					<button type="submit" :disabled="isLoggingIn" aria-label="login"
						class="w-full h-12 bg-[#14A44D] text-white font-semibold text-sm rounded-full transition-all duration-300 hover:bg-[#16a34a] hover:-translate-y-0.5 hover:shadow-[0_5px_15px_rgba(20,164,77,0.35)] disabled:opacity-60 disabled:cursor-not-allowed">
						<span v-if="!isLoggingIn">Sign In</span>
						<span v-else class="flex items-center justify-center gap-1">
							Signing in
							<span class="inline-flex">
								<span class="animate-bounce [animation-delay:-0.3s]">.</span>
								<span class="animate-bounce [animation-delay:-0.15s]">.</span>
								<span class="animate-bounce">.</span>
							</span>
						</span>
					</button>

					<!-- Social -->
					<div class="text-center">
						<p class="text-xs text-gray-400 mb-2">Or sign in with</p>
						<div class="flex justify-center gap-3">
							<SocialIcons />
						</div>
					</div>

					<!-- Mobile toggle -->
					<p class="text-center text-xs text-gray-500 mt-1 md:hidden">
						Don't have an account?
						<button type="button" @click="isSignUp = true"
							class="text-[#14A44D] font-semibold hover:underline">Sign up</button>
					</p>
				</form>

				<!-- =================== REGISTER FORM =================== -->
				<form v-else class="flex flex-col gap-3 w-full max-w-sm mx-auto" @submit.prevent="handleRegister()">

					<!-- First Name -->
					<div class="flex flex-col gap-1">
						<div :class="registerErrors.firstName ? 'ring-2 ring-red-400 bg-red-50' : 'bg-gray-100 focus-within:ring-2 focus-within:ring-[#14A44D]'"
							class="flex items-center gap-2 rounded-full px-4 h-11 transition-all focus-within:bg-gray-50">
							<User :size="17" class="text-gray-400 shrink-0" />
							<input
								aria-label="First Name"
								type="text"
								v-model="registerForm.firstName"
								placeholder="First name"
								@input="registerErrors.firstName = ''"
								class="bg-transparent outline-none border-none text-sm text-gray-700 w-full placeholder:text-gray-400" />
						</div>
						<p v-if="registerErrors.firstName" class="text-xs text-red-500 pl-4 leading-tight">
							{{ registerErrors.firstName }}
						</p>
					</div>

					<!-- Last Name (optional) -->
					<div class="flex items-center gap-2 bg-gray-100 rounded-full px-4 h-11 transition-colors focus-within:bg-gray-50 focus-within:ring-2 focus-within:ring-[#14A44D]">
						<User :size="17" class="text-gray-400 shrink-0" />
						<input
							aria-label="Last Name"
							type="text"
							v-model="registerForm.lastName"
							placeholder="Last name (optional)"
							class="bg-transparent outline-none border-none text-sm text-gray-700 w-full placeholder:text-gray-400" />
					</div>

					<!-- Gender -->
					<select
						id="gender"
						v-model="registerForm.gender"
						class="w-full h-11 px-4 text-sm rounded-full bg-gray-100 border border-transparent focus:outline-none focus:ring-2 focus:ring-[#14A44D] focus:bg-white transition text-gray-700">
						<option value="MALE">Male</option>
						<option value="FEMALE">Female</option>
					</select>

					<!-- Phone Number -->
					<div class="flex flex-col gap-1">
						<div :class="registerErrors.phoneNumber ? 'ring-2 ring-red-400 bg-red-50' : 'bg-gray-100 focus-within:ring-2 focus-within:ring-[#14A44D]'"
							class="flex items-center gap-2 rounded-full px-4 h-11 transition-all focus-within:bg-gray-50">
							<Phone :size="17" class="text-gray-400 shrink-0" />
							<input
								aria-label="Phone Number"
								type="text"
								v-model="registerForm.phoneNumber"
								placeholder="Phone Number"
								@input="registerErrors.phoneNumber = ''"
								class="bg-transparent outline-none border-none text-sm text-gray-700 w-full placeholder:text-gray-400" />
						</div>
						<p v-if="registerErrors.phoneNumber" class="text-xs text-red-500 pl-4 leading-tight">
							{{ registerErrors.phoneNumber }}
						</p>
					</div>

					<!-- Email + Send OTP -->
					<div class="flex flex-col gap-1">
						<div :class="registerErrors.email ? 'ring-2 ring-red-400 bg-red-50' : 'bg-gray-100 focus-within:ring-2 focus-within:ring-[#14A44D]'"
							class="flex items-center gap-2 rounded-full px-4 h-11 transition-all focus-within:bg-gray-50">
							<Mail :size="17" class="text-gray-400 shrink-0" />
							<input
								aria-label="Email Address"
								type="email"
								v-model="registerForm.email"
								placeholder="Email"
								@input="registerErrors.email = ''"
								class="bg-transparent outline-none border-none text-sm text-gray-700 w-full placeholder:text-gray-400" />
							<button
								v-if="registerForm.email && registerForm.email.includes('@')"
								type="button"
								@click="handleSendOtpOnly"
								:disabled="isSendingOtp"
								title="Send OTP to this email"
								class="shrink-0 text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 bg-white hover:bg-emerald-50 px-2.5 py-1 rounded-full shadow-xs transition disabled:opacity-50">
								{{ isSendingOtp ? 'Sending...' : 'Send OTP' }}
							</button>
						</div>
						<p v-if="registerErrors.email" class="text-xs text-red-500 pl-4 leading-tight">
							{{ registerErrors.email }}
						</p>
					</div>

					<!-- Password + strength bar -->
					<div class="flex flex-col gap-1">
						<div :class="registerErrors.password ? 'ring-2 ring-red-400 bg-red-50' : 'bg-gray-100 focus-within:ring-2 focus-within:ring-[#14A44D]'"
							class="flex items-center gap-2 rounded-full px-4 h-11 transition-all focus-within:bg-gray-50">
							<Lock :size="17" class="text-gray-400 shrink-0" />
							<input
								aria-label="Password"
								:type="showRegisterPassword ? 'text' : 'password'"
								v-model="registerForm.password"
								placeholder="Password (≥8 chars, A-z, 0-9, symbol)"
								@input="registerErrors.password = ''"
								class="bg-transparent outline-none border-none text-sm text-gray-700 w-full placeholder:text-gray-400" />
							<button type="button" @click="showRegisterPassword = !showRegisterPassword"
								aria-label="toggle password visibility"
								class="shrink-0 text-gray-400 hover:text-[#14A44D] transition-colors">
								<component :is="showRegisterPassword ? EyeOff : Eye" :size="17" />
							</button>
						</div>
						<!-- Password strength meter -->
						<div v-if="registerForm.password" class="px-4 flex items-center gap-2 mt-0.5">
							<div class="flex gap-1 flex-1">
								<div
									v-for="i in 5"
									:key="i"
									:class="i <= passwordStrength.level ? passwordStrength.color : 'bg-gray-200'"
									class="h-1 flex-1 rounded-full transition-all duration-300" />
							</div>
							<span class="text-xs font-medium min-w-[40px] text-right" :class="{
								'text-red-400':    passwordStrength.label === 'Weak',
								'text-yellow-500': passwordStrength.label === 'Fair',
								'text-blue-500':   passwordStrength.label === 'Good',
								'text-green-500':  passwordStrength.label === 'Strong',
							}">{{ passwordStrength.label }}</span>
						</div>
						<p v-if="registerErrors.password" class="text-xs text-red-500 pl-4 leading-tight">
							{{ registerErrors.password }}
						</p>
					</div>

					<!-- Cloudflare Turnstile Verification -->
					<TurnstileWidget
						ref="registerTurnstileRef"
						action="register"
						size="compact"
						@success="(t) => turnstileToken = t"
						@verify="(t) => turnstileToken = t"
						@expire="() => { turnstileToken = '' }"
						@expired="() => { turnstileToken = '' }"
						@error="(err) => { turnstileToken = ''; console.warn('[Turnstile Register Error]', err) }"
					/>

					<!-- Submit -->
					<button type="submit" :disabled="isRegistering" aria-label="submit registration"
						class="w-full h-12 bg-[#14A44D] text-white font-semibold text-sm rounded-full transition-all duration-300 hover:bg-[#16a34a] hover:-translate-y-0.5 hover:shadow-[0_5px_15px_rgba(20,164,77,0.35)] disabled:opacity-60 disabled:cursor-not-allowed">
						{{ isRegistering ? 'Submitting...' : 'Create Account' }}
					</button>

					<!-- Social -->
					<div class="text-center">
						<p class="text-xs text-gray-400 mb-2">Or sign up with</p>
						<div class="flex justify-center gap-3 z-10">
							<SocialIcons />
						</div>
					</div>

					<!-- Mobile toggle -->
					<p class="text-center text-xs text-gray-500 mt-1 md:hidden">
						Already have an account?
						<button type="button" @click="isSignUp = false"
							class="text-[#14A44D] font-semibold hover:underline">Sign in</button>
					</p>
				</form>

			</div>
			<!-- end RIGHT PANEL -->
		</div>

		<!-- =================== Admin MFA Verification Modal =================== -->
		<div v-if="showMfaModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
			<div class="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200">
				<!-- Shield Icon -->
				<div class="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mb-4 shadow-inner">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-7 h-7">
						<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
						<path d="m9 12 2 2 4-4"/>
					</svg>
				</div>

				<h3 class="text-xl font-bold text-slate-800 mb-1">Two-Factor Authentication</h3>
				<p class="text-sm text-slate-500 mb-6">
					{{ mfaNoticeMessage || "An MFA verification code has been sent to your registered email/phone. Enter the 6-digit code to complete login." }}
				</p>

				<!-- 6-digit OTP Input -->
				<div class="w-full mb-6">
					<input
						type="text"
						maxlength="6"
						inputmode="numeric"
						placeholder="••••••"
						v-model="mfaCode"
						@keyup.enter="handleMfaVerify"
						class="w-full text-center text-2xl tracking-[0.5em] font-bold py-3 px-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
						autofocus
					/>
				</div>

				<!-- Actions -->
				<div class="w-full flex flex-col gap-2">
					<button
						type="button"
						@click="handleMfaVerify"
						:disabled="isVerifyingMfa || mfaCode.trim().length !== 6"
						class="w-full py-3 bg-color text-white font-semibold text-sm rounded-xl transition-all hover:bg-[#16a34a] hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
					>
						<span v-if="isVerifyingMfa">Verifying...</span>
						<span v-else>Verify &amp; Sign In</span>
					</button>

					<button
						type="button"
						@click="cancelMfa"
						:disabled="isVerifyingMfa"
						class="w-full py-2.5 text-xs text-slate-500 hover:text-slate-800 transition"
					>
						Cancel
					</button>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { Mail, Lock, Phone, User, Eye, EyeOff, Leaf } from 'lucide-vue-next'
import SocialIcons from './SocialIcons.vue'
import TurnstileWidget from '../components/TurnstileWidget.vue'
import Swal from 'sweetalert2';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { login, register, sendEmailOtp, sendOtp } from '../services/authService'
import type { LoginRequest, RegisterRequest } from '../types/auth';

// ─── Validation helpers ────────────────────────────────────────────────────
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
const isValidPhone = (v: string) => /^[+]?\d{8,15}$/.test(v.trim().replace(/[\s\-()]/g, ''))
const isStrongPassword = (v: string) =>
	v.length >= 8 &&
	/[A-Z]/.test(v) &&
	/[a-z]/.test(v) &&
	/[0-9]/.test(v) &&
	/[^A-Za-z0-9]/.test(v)

// ─── Login validation errors ───────────────────────────────────────────────
const loginErrors = ref({ phoneNumber: '', password: '' })

function validateLogin(): boolean {
	loginErrors.value = { phoneNumber: '', password: '' }
	let ok = true
	const p = loginForm.value.phoneNumber.trim()
	if (!p) {
		loginErrors.value.phoneNumber = 'Phone number or email is required.'
		ok = false
	} else if (!isValidEmail(p) && !isValidPhone(p)) {
		loginErrors.value.phoneNumber = 'Enter a valid email address or phone number.'
		ok = false
	}
	if (!loginForm.value.password) {
		loginErrors.value.password = 'Password is required.'
		ok = false
	} else if (loginForm.value.password.length < 6) {
		loginErrors.value.password = 'Password must be at least 6 characters.'
		ok = false
	}
	return ok
}

// ─── Register validation errors ───────────────────────────────────────────
const registerErrors = ref({
	firstName: '',
	lastName: '',
	phoneNumber: '',
	email: '',
	password: '',
})

function validateRegister(): boolean {
	registerErrors.value = { firstName: '', lastName: '', phoneNumber: '', email: '', password: '' }
	let ok = true
	if (!registerForm.value.firstName.trim()) {
		registerErrors.value.firstName = 'First name is required.'
		ok = false
	} else if (registerForm.value.firstName.trim().length < 2) {
		registerErrors.value.firstName = 'First name must be at least 2 characters.'
		ok = false
	}
	if (!registerForm.value.phoneNumber.trim()) {
		registerErrors.value.phoneNumber = 'Phone number is required.'
		ok = false
	} else if (!isValidPhone(registerForm.value.phoneNumber)) {
		registerErrors.value.phoneNumber = 'Enter a valid phone number (8–15 digits).'
		ok = false
	}
	if (!registerForm.value.email.trim()) {
		registerErrors.value.email = 'Email is required.'
		ok = false
	} else if (!isValidEmail(registerForm.value.email)) {
		registerErrors.value.email = 'Enter a valid email address.'
		ok = false
	}
	if (!registerForm.value.password) {
		registerErrors.value.password = 'Password is required.'
		ok = false
	} else if (!isStrongPassword(registerForm.value.password)) {
		registerErrors.value.password = 'Password must be ≥8 chars with upper, lower, digit & special character.'
		ok = false
	}
	return ok
}

// Password strength indicator for register form
const passwordStrength = computed(() => {
	const p = registerForm.value.password
	if (!p) return { level: 0, label: '', color: '' }
	let score = 0
	if (p.length >= 8) score++
	if (/[A-Z]/.test(p)) score++
	if (/[a-z]/.test(p)) score++
	if (/[0-9]/.test(p)) score++
	if (/[^A-Za-z0-9]/.test(p)) score++
	if (score <= 2) return { level: score, label: 'Weak', color: 'bg-red-400' }
	if (score === 3) return { level: score, label: 'Fair', color: 'bg-yellow-400' }
	if (score === 4) return { level: score, label: 'Good', color: 'bg-blue-400' }
	return { level: score, label: 'Strong', color: 'bg-green-500' }
})

// ─── Core state ───────────────────────────────────────────────────────────
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// Cloudflare Turnstile token and widget references
const turnstileToken = ref<string>('')
const loginTurnstileRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)
const registerTurnstileRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)

onMounted(() => {
	if (route.query.verified === 'true') {
		isSignUp.value = false
		toast().fire({
			icon: 'success',
			title: 'Account activated! Please sign in to continue.'
		})
	}
})

const isSignUp = ref<boolean>(false)

watch(isSignUp, () => {
	turnstileToken.value = ''
	loginTurnstileRef.value?.reset()
	registerTurnstileRef.value?.reset()
	// Clear validation errors when switching between login/register
	loginErrors.value = { phoneNumber: '', password: '' }
	registerErrors.value = { firstName: '', lastName: '', phoneNumber: '', email: '', password: '' }
})

const errorMessage = ref<string | null>(null)
const showLoginPassword = ref<boolean>(false)
const showRegisterPassword = ref<boolean>(false)
const isLoggingIn = ref(false)
const isRegistering = ref(false)
const isSendingOtp = ref(false)

const showMfaModal = ref(false)
const mfaCode = ref('')
const mfaNoticeMessage = ref('')
const isVerifyingMfa = ref(false)

const registerForm = ref<RegisterRequest>({
	firstName: "",
	lastName: "",
	gender: "MALE",
	phoneNumber: "",
	email: "",
	password: "",
	role: "ROLE_USER"
})

const toast = () => Swal.mixin({
	toast: true,
	position: "top-end",
	showConfirmButton: false,
	timer: 3500,
	timerProgressBar: true,
	didOpen: (t) => {
		t.onmouseenter = Swal.stopTimer;
		t.onmouseleave = Swal.resumeTimer;
	}
})

const handleRegister = async () => {
	// Run frontend validation first — shows inline errors under each field
	if (!validateRegister()) {
		toast().fire({ icon: "warning", title: "Please fix the highlighted fields before continuing." })
		return
	}

	if (isRegistering.value) return
	isRegistering.value = true

	// Retrieve freshest token from widget if not already captured
	if (!turnstileToken.value && registerTurnstileRef.value) {
		const direct = registerTurnstileRef.value.getResponse()
		if (direct) turnstileToken.value = direct
	}

	if (!turnstileToken.value) {
		isRegistering.value = false
		toast().fire({
			icon: "warning",
			title: "Please complete the security check before registering."
		})
		return
	}

	try {
		await register({
			...registerForm.value,
			turnstileToken: turnstileToken.value,
		})

		const identifier = registerForm.value.email || registerForm.value.phoneNumber
		authStore.setPendingOtpIdentifier(identifier)
		if (registerForm.value.email) {
			localStorage.setItem('pending_otp_email', registerForm.value.email.trim())
		}

		toast().fire({
			icon: "success",
			title: "Registered successfully! Verify OTP before login."
		})

		// Reset Turnstile token so it is not re-used for subsequent OTP requests
		turnstileToken.value = ''
		registerTurnstileRef.value?.reset()

		router.push({
			name: "otp",
			query: { identifier, email: registerForm.value.email }
		})
	} catch (error: any) {
		// Reset Turnstile token & widget on submit error so user can retry smoothly
		turnstileToken.value = ''
		registerTurnstileRef.value?.reset()

		toast().fire({ icon: "error", title: error.message || "Registration failed" })
		errorMessage.value = error.message
		useAuthStore().logout()
	} finally {
		isRegistering.value = false
	}
}

const handleSendOtpOnly = async () => {
	const identifier = registerForm.value.email || registerForm.value.phoneNumber
	if (!identifier) {
		toast().fire({ icon: "warning", title: "Please enter your email or phone number first." })
		return
	}

	if (!turnstileToken.value && registerTurnstileRef.value) {
		const direct = registerTurnstileRef.value.getResponse()
		if (direct) turnstileToken.value = direct
	}

	if (!turnstileToken.value) {
		toast().fire({
			icon: "warning",
			title: "Please complete the security check before sending OTP."
		})
		return
	}

	if (isSendingOtp.value) return
	isSendingOtp.value = true

	try {
		await sendOtp(identifier, turnstileToken.value)
		toast().fire({
			icon: "success",
			title: `OTP sent to ${identifier}!`
		})
		authStore.setPendingOtpIdentifier(identifier)
		turnstileToken.value = ''
		registerTurnstileRef.value?.reset()
		router.push({
			name: "otp",
			query: { identifier, email: registerForm.value.email }
		})
	} catch (error: any) {
		toast().fire({ icon: "error", title: error.message || "Failed to send OTP" })
		turnstileToken.value = ''
		registerTurnstileRef.value?.reset()
	} finally {
		isSendingOtp.value = false
	}
}

const loginForm = ref<LoginRequest>({
	phoneNumber: "",
	password: ""
})

const handleLogin = async () => {
	if (isLoggingIn.value) return

	// Run frontend validation first — shows inline errors under each field
	if (!validateLogin()) {
		toast().fire({ icon: "warning", title: "Please fix the highlighted fields before continuing." })
		return
	}

	isLoggingIn.value = true

	// Retrieve freshest token from widget if not already captured
	if (!turnstileToken.value && loginTurnstileRef.value) {
		const direct = loginTurnstileRef.value.getResponse()
		if (direct) turnstileToken.value = direct
	}

	if (!turnstileToken.value) {
		isLoggingIn.value = false
		toast().fire({
			icon: "warning",
			title: "Please complete the security check before logging in."
		})
		return
	}

	try {
		const data = await authStore.login({
			...loginForm.value,
			turnstileToken: turnstileToken.value,
		})

		if (data.mfaRequired) {
			showMfaModal.value = true
			mfaNoticeMessage.value = data.message || "MFA verification code sent to your registered contact. Please verify to complete login."
			toast().fire({
				icon: "info",
				title: "MFA Code sent. Please verify."
			})
			return
		}

		toast().fire({
			icon: "success",
			title: `Welcome back, ${data.firstName || 'User'}`
		})

		// Reset Turnstile token on successful login
		turnstileToken.value = ''
		loginTurnstileRef.value?.reset()

		if (data.role === "ROLE_USER") {
			await router.replace("/")
		} else {
			await router.replace("/dashboard")
		}

	} catch (error: any) {
		// Reset Turnstile token & widget on submit error so user can retry smoothly
		turnstileToken.value = ''
		loginTurnstileRef.value?.reset()

		const errorMsg = error?.message || ""
		const isPendingActivation =
			error?.cause?.status === 403 ||
			error?.cause?.response?.status === 403 ||
			/not active|verify otp|disabled|pending/i.test(errorMsg)

		if (isPendingActivation) {
			toast().fire({
				icon: "warning",
				title: errorMsg || "Account is not active. Verify OTP before login."
			})

			const identifier = loginForm.value.phoneNumber.trim()
			authStore.setPendingOtpIdentifier(identifier)

			router.push({
				name: "otp",
				query: { identifier }
			})
			return
		}

		toast().fire({
			icon: "error",
			title: errorMsg || "Login failed. Please check credentials."
		})

		errorMessage.value = errorMsg
		useAuthStore().logout()

	} finally {
		isLoggingIn.value = false
	}
}

const handleMfaVerify = async () => {
	if (mfaCode.value.trim().length !== 6) return
	isVerifyingMfa.value = true

	try {
		const user = await authStore.verifyAdminMfa(mfaCode.value.trim())
		showMfaModal.value = false
		mfaCode.value = ''
		toast().fire({
			icon: "success",
			title: `Welcome back, ${user.firstName || 'Admin'}`
		})
		await router.replace("/dashboard")
	} catch (err: any) {
		toast().fire({
			icon: "error",
			title: err?.message || "Invalid or expired MFA code."
		})
	} finally {
		isVerifyingMfa.value = false
	}
}

const cancelMfa = () => {
	showMfaModal.value = false
	mfaCode.value = ''
	authStore.clearUserState()
}
// const handleLogin = async () => {
//   try {
//     const data = await login(loginForm.value)
//     toast().fire({ icon: "success", title: `Welcome back, ${data.firstName}` }); 

//     if (data.role === "ROLE_USER") 
//       router.push("/")
//     else
//       router.push("/dashboard")

//   } catch (error: any) {
//     toast().fire({ icon: "error", title: error.message });
//     errorMessage.value = error.message
//     useAuthStore().logout()
//   }
// }
</script>
