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
						<input aria-label="Phone Number" v-model="loginForm.phoneNumber" type="text" placeholder="Phone Number"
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
							<option value="">Gender</option>
							<option :value="0">Male</option>
							<option :value="1">Female</option>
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
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Mail, Lock, Phone, User, Eye, EyeOff } from 'lucide-vue-next'
import SocialIcons from './SocialIcons.vue'
import Swal from 'sweetalert2';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { login, register, sendEmailOtp } from '../services/authService'
import type { LoginRequest } from '../types/auth.ts';
import type { RegisterRequest } from '../types/auth.ts';

const route = useRoute()
const router = useRouter()

onMounted(() => {
	if (route.query.verified === 'true') {
		isSignUp.value = false
		toast().fire({
			icon: 'success',
			title: 'Email verified! Please sign in to continue.'
		})
	}
})

const isSignUp = ref<boolean>(false)
const errorMessage = ref<string | null>(null)
const showLoginPassword = ref<boolean>(false)
const showRegisterPassword = ref<boolean>(false)
const isLoggingIn = ref(false)
const isRegistering = ref(false)
const isSendingOtp = ref(false)

const registerForm = ref<RegisterRequest>({
	firstName: "",
	lastName: "",
	gender: 0,
	phoneNumber: "",
	email: "",
	password: "",
	role: ""
})

const toast = () => Swal.mixin({
	toast: true,
	position: "top-end",
	showConfirmButton: false,
	timer: 3000,
	timerProgressBar: true,
	didOpen: (t) => {
		t.onmouseenter = Swal.stopTimer;
		t.onmouseleave = Swal.resumeTimer;
	}
})

const handleRegister = async () => {
	if (!registerForm.value.email || !registerForm.value.password || !registerForm.value.firstName) {
		toast().fire({ icon: "warning", title: "Please fill in all required fields." })
		return
	}

	if (isRegistering.value) return
	isRegistering.value = true

	try {
		await register(registerForm.value)
		await sendEmailOtp(registerForm.value.email)

		toast().fire({
			icon: "success",
			title: "Registration successful! OTP sent to your email."
		})

		localStorage.setItem("pending_otp_email", registerForm.value.email)
		router.push({
			name: "otp",
			query: { email: registerForm.value.email }
		})
	} catch (error: any) {
		toast().fire({ icon: "error", title: error.message || "Registration failed" })
		errorMessage.value = error.message
		useAuthStore().logout()
	} finally {
		isRegistering.value = false
	}
}

const handleSendOtpOnly = async () => {
	if (!registerForm.value.email) {
		toast().fire({ icon: "warning", title: "Please enter your email first." })
		return
	}

	if (isSendingOtp.value) return
	isSendingOtp.value = true

	try {
		await sendEmailOtp(registerForm.value.email)
		toast().fire({
			icon: "success",
			title: `OTP sent to ${registerForm.value.email}!`
		})
		localStorage.setItem("pending_otp_email", registerForm.value.email)
		router.push({
			name: "otp",
			query: { email: registerForm.value.email }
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

	isLoggingIn.value = true

	try {
		const data = await login(loginForm.value)

		toast().fire({
			icon: "success",
			title: `Welcome back, ${data.firstName}`
		})

		if (data.role === "ROLE_USER") {
			await router.replace("/")
		} else {
			await router.replace("/dashboard")
		}

	} catch (error: any) {
		toast().fire({
			icon: "error",
			title: error.message
		})

		errorMessage.value = error.message
		useAuthStore().logout()

	} finally {
		isLoggingIn.value = false
	}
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