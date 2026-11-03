<template>
	<div
		class="relative w-full max-w-[900px] h-[750px] max-[870px]:h-full max-[870px]:min-h-screen bg-white rounded-[20px] shadow-[0_25px_50px_rgba(0,0,0,0.2)] overflow-x-hidden overflow-y-auto no-scrollbar">
		<!-- Background circle (Shifted down further on mobile to give room for icons) -->
		<div class="absolute w-[2000px] h-[2000px] -top-[10%] bg-gradient-to-br from-[#22c55e] to-[#15803d] rounded-full transition-all duration-[1800ms] ease-in-out z-[6]
				max-[870px]:w-[1500px] max-[870px]:h-[1500px] max-[870px]:top-auto max-[870px]:right-auto max-[870px]:left-[50%] max-[870px]:-translate-x-1/2 max-[870px]:duration-[2000ms]"
			:class="isSignUp
				? 'translate-x-full -translate-y-1/2 right-[52%] max-[870px]:translate-y-full max-[870px]:bottom-[18%]'
				: 'translate-x-0 -translate-y-1/2 right-[48%] max-[870px]:translate-y-0 max-[870px]:bottom-[75%]'" />

		<!-- Forms Container -->
		<div class="absolute w-full h-full top-0 left-0">
			<div class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 grid grid-cols-1 z-[5] transition-all duration-1000 delay-[700ms] ease-in-out
					w-1/2
					max-[870px]:w-full max-[870px]:left-1/2 max-[870px]:delay-[800ms]" :class="isSignUp
						? 'left-[25%] max-[870px]:top-[0%] max-[870px]:translate-y-0'
						: 'left-[75%] max-[870px]:top-[98%] max-[870px]:-translate-y-full'">
				<!-- Sign In Form -->
				<form
					class="col-start-1 col-end-2 row-start-1 row-end-2 flex flex-col items-center justify-center px-20 max-[570px]:px-6 transition-all duration-200 delay-[700ms] py-4 pb-8 max-[870px]:pb-10"
					:class="isSignUp ? 'opacity-0 z-[1] pointer-events-none' : 'opacity-100 z-[2] pointer-events-auto'">
					<h2 class="text-[2.2rem] max-[870px]:text-[1.8rem] font-bold text-[#444] mb-2">Sign in</h2>

					<div
						class="relative flex items-center gap-2 max-w-[380px] w-full bg-[#f0f0f0] my-2 h-[55px] max-[870px]:h-[44px] rounded-full px-5 transition-colors duration-300 focus-within:bg-[#e8e8e8] focus-within:ring-2 focus-within:ring-[#22c55e]">
						<Phone :size="20" class="text-[#666] shrink-0" />
						<input aria-label="Phone Number or Email" v-model="loginForm.phoneNumber" type="text" placeholder="Phone Number or Email"
							class="bg-transparent outline-none border-none font-medium text-base text-[#333] w-full placeholder:text-[#aaa] placeholder:font-normal" />
					</div>

					<div
						class="relative flex items-center gap-2 max-w-[380px] w-full bg-[#f0f0f0] my-2 h-[55px] max-[870px]:h-[44px] rounded-full px-5 transition-colors duration-300 focus-within:bg-[#e8e8e8] focus-within:ring-2 focus-within:ring-[#22c55e]">
						<Lock :size="20" class="text-[#666] shrink-0" />
						<input aria-label="Password" v-model="loginForm.password" :type="showLoginPassword ? 'text' : 'password'"
							placeholder="Password"
							class="bg-transparent outline-none border-none font-medium text-base text-[#333] w-full placeholder:text-[#aaa] placeholder:font-normal" />
						<button type="button" @click="showLoginPassword = !showLoginPassword"
							aria-label="toggle password visibility"
							class="shrink-0 text-[#999] hover:text-[#22c55e] transition-colors">
							<component :is="showLoginPassword ? EyeOff : Eye" :size="20" />
						</button>
					</div>

					<!-- Cloudflare Turnstile Verification -->
					<TurnstileWidget
						v-if="!isSignUp"
						ref="loginTurnstileRef"
						action="login"
						@success="(t) => turnstileToken = t"
						@verify="(t) => turnstileToken = t"
						@expire="() => { turnstileToken = '' }"
						@expired="() => { turnstileToken = '' }"
						@error="(err) => { turnstileToken = ''; console.warn('[Turnstile Login Error]', err) }"
					/>

					<button type="button" @click="handleLogin" :disabled="isLoggingIn" aria-label="login"
						class="w-[150px] h-[45px] max-[870px]:h-[40px] my-2.5 bg-color text-white uppercase font-semibold text-sm rounded-full transition-all duration-500 hover:bg-[#16a34a] hover:-translate-y-0.5 hover:shadow-[0_5px_15px_rgba(34,197,94,0.4)] shrink-0 disabled:opacity-70 disabled:cursor-not-allowed">
						<span v-if="!isLoggingIn">
							Login
						</span>

						<span v-else class="flex items-center justify-center">
							Logging in
							<span class="ml-1 inline-flex">
								<span class="animate-bounce [animation-delay:-0.3s]">.</span>
								<span class="animate-bounce [animation-delay:-0.15s]">.</span>
								<span class="animate-bounce">.</span>
							</span>
						</span>
					</button>

					<p class="py-1 text-sm text-[#666]">Or sign in with social platforms</p>
					<div class="flex justify-center gap-4 my-1">
						<SocialIcons v-if="!isSignUp" />
					</div>
				</form>

				<!-- Sign Up Form (Compacted for mobile screens) -->
				<form
					class="col-start-1 col-end-2 row-start-1 row-end-2 flex flex-col items-center justify-center px-20 max-[570px]:px-6 transition-all duration-200 delay-[700ms] pt-2 pb-6"
					:class="isSignUp ? 'opacity-100 z-[2] pointer-events-auto' : 'opacity-0 z-[1] pointer-events-none'">
					<h2 class="text-[2.2rem] max-[870px]:text-[1.6rem] font-bold text-[#444] mb-1">Sign up</h2>

					<div
						class="relative flex items-center gap-2 max-w-[380px] w-full bg-[#f0f0f0] my-1 h-[42px] rounded-full px-4 transition-colors duration-300 focus-within:bg-[#e8e8e8] focus-within:ring-2 focus-within:ring-[#22c55e]">
						<User :size="18" class="text-[#666] shrink-0" />
						<input aria-label="First Name" type="text" v-model="registerForm.firstName" placeholder="First name"
							class="bg-transparent outline-none border-none font-medium text-sm text-[#333] w-full placeholder:text-[#aaa] placeholder:font-normal" />
					</div>

					<div
						class="relative flex items-center gap-2 max-w-[380px] w-full bg-[#f0f0f0] my-1 h-[42px] rounded-full px-4 transition-colors duration-300 focus-within:bg-[#e8e8e8] focus-within:ring-2 focus-within:ring-[#22c55e]">
						<User :size="18" class="text-[#666] shrink-0" />
						<input aria-label="Last Name" type="text" v-model="registerForm.lastName" placeholder="Last name"
							class="bg-transparent outline-none border-none font-medium text-sm text-[#333] w-full placeholder:text-[#aaa] placeholder:font-normal" />
					</div>

					<div class="w-full max-w-[380px] my-1">
						<select id="gender" v-model="registerForm.gender"
							class="w-full h-[42px] px-4 text-sm rounded-full bg-[#f0f0f0] border border-transparent focus:outline-none focus:ring-2 focus:ring-[#22c55e] focus:bg-white transition text-[#333]">
							<option value="MALE">Male</option>
							<option value="FEMALE">Female</option>
						</select>
					</div>

					<div
						class="relative flex items-center gap-2 max-w-[380px] w-full bg-[#f0f0f0] my-1 h-[42px] rounded-full px-4 transition-colors duration-300 focus-within:bg-[#e8e8e8] focus-within:ring-2 focus-within:ring-[#22c55e]">
						<Phone :size="18" class="text-[#666] shrink-0" />
						<input aria-label="Phone Number" type="text" v-model="registerForm.phoneNumber" placeholder="Phone Number"
							class="bg-transparent outline-none border-none font-medium text-sm text-[#333] w-full placeholder:text-[#aaa] placeholder:font-normal" />
					</div>

					<div
						class="relative flex items-center gap-2 max-w-[380px] w-full bg-[#f0f0f0] my-1 h-[42px] rounded-full px-4 transition-colors duration-300 focus-within:bg-[#e8e8e8] focus-within:ring-2 focus-within:ring-[#22c55e]">
						<Mail :size="18" class="text-[#666] shrink-0" />
						<input aria-label="Email Address" type="email" v-model="registerForm.email" placeholder="Email"
							class="bg-transparent outline-none border-none font-medium text-sm text-[#333] w-full placeholder:text-[#aaa] placeholder:font-normal" />
						<button v-if="registerForm.email && registerForm.email.includes('@')" type="button" @click="handleSendOtpOnly"
							:disabled="isSendingOtp"
							class="shrink-0 text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 bg-white hover:bg-emerald-50 px-2.5 py-1 rounded-full shadow-xs transition disabled:opacity-50"
							title="Send OTP to this email">
							{{ isSendingOtp ? 'Sending...' : 'Send OTP' }}
						</button>
					</div>

					<div
						class="relative flex items-center gap-2 max-w-[380px] w-full bg-[#f0f0f0] my-1 h-[42px] rounded-full px-4 transition-colors duration-300 focus-within:bg-[#e8e8e8] focus-within:ring-2 focus-within:ring-[#22c55e]">
						<Lock :size="18" class="text-[#666] shrink-0" />
						<input aria-label="Password" :type="showRegisterPassword ? 'text' : 'password'" v-model="registerForm.password"
							placeholder="Password"
							class="bg-transparent outline-none border-none font-medium text-sm text-[#333] w-full placeholder:text-[#aaa] placeholder:font-normal" />
						<button type="button" @click="showRegisterPassword = !showRegisterPassword"
							aria-label="toggle password visibility"
							class="shrink-0 text-[#999] hover:text-[#22c55e] transition-colors">
							<component :is="showRegisterPassword ? EyeOff : Eye" :size="18" />
						</button>
					</div>

					<!-- Cloudflare Turnstile Verification -->
					<TurnstileWidget
						v-if="isSignUp"
						ref="registerTurnstileRef"
						action="register"
						size="compact"
						@success="(t) => turnstileToken = t"
						@verify="(t) => turnstileToken = t"
						@expire="() => { turnstileToken = '' }"
						@expired="() => { turnstileToken = '' }"
						@error="(err) => { turnstileToken = ''; console.warn('[Turnstile Register Error]', err) }"
					/>

					<button type="button" @click="handleRegister()" :disabled="isRegistering" aria-label="submit registration"
						class="w-[140px] h-[40px] my-2 bg-color text-white uppercase font-semibold text-xs rounded-full transition-all duration-500 hover:bg-[#16a34a] hover:-translate-y-0.5 hover:shadow-[0_5px_15px_rgba(34,197,94,0.4)] shrink-0 z-10 disabled:opacity-60 disabled:cursor-not-allowed">
						{{ isRegistering ? 'Submitting...' : 'Submit' }}
					</button>

					<p class="py-0.5 text-xs text-[#666]">Or sign up with social platforms</p>
					<div class="flex justify-center gap-4 my-1 z-10">
						<SocialIcons v-if="isSignUp" />
					</div>
				</form>
			</div>
		</div>

		<!-- Bottom Panels -->
		<div
			class="absolute h-full w-full top-0 left-0 grid grid-cols-2 max-[870px]:grid-cols-1 max-[870px]:grid-rows-[auto_1fr_auto] pointer-events-none">
			<div class="flex flex-col items-end justify-around text-center z-[6] py-12 pr-[17%] pl-[12%]
					max-[870px]:flex-row max-[870px]:items-center max-[870px]:justify-around max-[870px]:px-[5%] max-[870px]:py-4 max-[870px]:col-start-1 max-[870px]:row-start-1 max-[870px]:row-end-2"
				:class="isSignUp ? 'pointer-events-none' : 'pointer-events-auto'">
				<div class="text-white transition-transform duration-[900ms] ease-in-out delay-[600ms] max-[870px]:delay-[800ms]"
					:class="isSignUp ? '-translate-x-[800px] max-[870px]:-translate-y-[300px]' : ''">
					<h3 class="font-semibold leading-none text-2xl max-[870px]:text-base mb-1">New here?</h3>
					<p class="text-[0.95rem] max-[870px]:text-xs py-1 max-w-[280px]">Join us today and discover a world
						of possibilities!</p>
					<button @click="isSignUp = true"
						class="border-2 border-white text-white bg-transparent w-[130px] h-[41px] max-[870px]:w-[95px] max-[870px]:h-[30px] font-semibold text-[0.8rem] max-[870px]:text-[0.68rem] rounded-full transition-all duration-500 hover:bg-white/10 hover:-translate-y-0.5">
						Sign up
					</button>
				</div>
			</div>

			<div class="flex flex-col items-end justify-around text-center z-[6] py-12 pl-[17%] pr-[12%]
					max-[870px]:flex-row max-[870px]:items-center max-[870px]:justify-around max-[870px]:px-[5%] max-[870px]:py-4 max-[870px]:col-start-1 max-[870px]:row-start-3 max-[870px]:row-end-4"
				:class="isSignUp ? 'pointer-events-auto' : 'pointer-events-none'">
				<div class="text-white transition-transform duration-[900ms] ease-in-out delay-[600ms] max-[870px]:translate-x-0 max-[870px]:delay-[800ms]"
					:class="isSignUp
						? 'translate-x-0 max-[870px]:translate-y-0'
						: 'translate-x-[800px] max-[870px]:translate-y-[300px]'">
					<h3 class="font-semibold leading-none text-2xl max-[870px]:text-base mb-1">One of us?</h3>
					<p class="text-[0.95rem] max-[870px]:text-xs py-1 max-w-[280px]">Welcome back! Sign in to continue
						your journey.</p>
					<button @click="isSignUp = false"
						class="border-2 border-white text-white bg-transparent w-[130px] h-[41px] max-[870px]:w-[95px] max-[870px]:h-[30px] font-semibold text-[0.8rem] max-[870px]:text-[0.68rem] rounded-full transition-all duration-500 hover:bg-white/10 hover:-translate-y-0.5">
						Sign in
					</button>
				</div>
			</div>
		</div>

		<!-- Admin MFA Verification Modal -->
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
						<span v-else>Verify & Sign In</span>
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
import { ref, onMounted, watch } from 'vue'
import { Mail, Lock, Phone, User, Eye, EyeOff } from 'lucide-vue-next'
import SocialIcons from './SocialIcons.vue'
import TurnstileWidget from '../components/TurnstileWidget.vue'
import Swal from 'sweetalert2';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { login, register, sendEmailOtp, sendOtp } from '../services/authService'
import type { LoginRequest, RegisterRequest } from '../types/auth';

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
	if (!registerForm.value.email || !registerForm.value.password || !registerForm.value.firstName || !registerForm.value.phoneNumber) {
		toast().fire({ icon: "warning", title: "Please fill in all required fields." })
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

		// Trigger OTP dispatch to registered contact
		try {
			await sendOtp(identifier)
		} catch (otpErr) {
			console.warn("[Register] OTP auto-send notice:", otpErr)
		}

		toast().fire({
			icon: "success",
			title: "Registered successfully! Verify OTP before login."
		})

		router.push({
			name: "otp",
			query: { identifier }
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

	if (isSendingOtp.value) return
	isSendingOtp.value = true

	try {
		await sendOtp(identifier)
		toast().fire({
			icon: "success",
			title: `OTP sent to ${identifier}!`
		})
		authStore.setPendingOtpIdentifier(identifier)
		router.push({
			name: "otp",
			query: { identifier }
		})
	} catch (error: any) {
		toast().fire({ icon: "error", title: error.message || "Failed to send OTP" })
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
	if (!loginForm.value.phoneNumber || !loginForm.value.password) {
		toast().fire({ icon: "warning", title: "Please enter both credentials and password." })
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

			// Proactively send OTP so user has the code ready
			try {
				await sendOtp(identifier)
			} catch (otpErr) {
				console.warn("[Login 403] Auto OTP dispatch warning:", otpErr)
			}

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