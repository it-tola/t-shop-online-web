<template>
	<!-- Background -->
	<div class="absolute inset-0 z-0">
		<img fetchpriority="high" src="https://media.giphy.com/media/xJT7pzbviKNqTqF1Ps/giphy.gif" alt="Tunnel animation"
			class="w-full h-full object-cover opacity-60" />
		<div class="absolute inset-0 bg-linear-to-b from-blue-600/80 via-blue-800/90 to-black/95" />
	</div>

	<!-- Content -->
	<div class="relative z-10 p-8 py-14">

		<!-- Header -->
		<div class="text-center mb-8">
			<div class="w-8 h-8 mx-auto mb-6 text-white">
				<svg viewBox="0 0 24 24" fill="currentColor" class="w-full h-full">
					<path d="M13 0L4 14h6l-2 10 9-14h-6l2-10z" />
				</svg>
			</div>
			<h1 class="text-2xl font-semibold text-white mb-3">Enter verification code</h1>
			<p class="text-white/70 text-sm leading-relaxed">
				We Phoned you a verification code to<br />
				<!-- <span class="text-white">jamescarter@gmail.com</span> -->
				<span class="text-white">{{ authStore.user?.phoneNumber }}</span>
			</p>
		</div>

		<!-- OTP Inputs -->
		<div class="flex justify-center gap-4 mb-8">
			<div v-for=" ( digit, index ) in otp " :key=" index " class="relative">
				<input aria-label="OTP Input" :ref=" ( el ) => setInputRef( el as HTMLInputElement | null, index ) " type="text"
					inputmode="numeric" maxlength="1" :value=" digit "
					@input="handleChange( index, ( $event.target as HTMLInputElement ).value )"
					@keydown="handleKeyDown( index, $event )"
					class="w-10 h-10 sm:w-14 sm:h-14 text-center text-xl font-medium bg-white/10 border border-white/20 text-white placeholder-white/40 focus:bg-white/20 focus:border-white/40 focus:outline-none transition-all duration-200 shadow-lg rounded-2xl"
					placeholder="" />
			</div>
		</div>

		<!-- Resend -->
		<div class="text-center mb-8">
			<span class="text-white/60 text-sm">Didn't get the code? </span>
			<button @click=" handleResend " aria-label="resend code"
				class="text-white/80 hover:text-white text-sm font-medium transition-colors duration-200">
				Resend
			</button>
		</div>

		<!-- Verify Button -->
		<button @click=" handleVerify " :disabled=" isLoading || otp.join( '' ).length !== 6 " aria-label="verify code"
			class="w-full py-3 rounded-2xl bg-white text-blue-900 font-semibold text-sm transition-all duration-200 hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed mb-6">
			<span v-if=" isLoading " class="flex items-center justify-center gap-2">
				<svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
					<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
					<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
				</svg>
				Verifying…
			</span>
			<span v-else>Verify</span>
		</button>

		<!-- Footer -->
		<div class="text-center">
			<p class="text-white/50 text-xs leading-relaxed">
				By continuing, you agree to our
				<button aria-label="view terms of service" class="text-white/70 hover:text-white underline transition-colors">
					Terms of
					Service</button>
				&amp;
				<button aria-label="view privacy policy" class="text-white/70 hover:text-white underline transition-colors">
					Privacy
					Policy</button>
			</p>
		</div>

	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import { useAuthStore } from '../stores/auth.store'
import { sendOtp, verifyOtp } from '../services/authService'
import type { VerifyOtpRequest } from '../types/auth'
const otp = ref<string[]>( [ '', '', '', '', '', '' ] )
const isLoading = ref<boolean>( false )
const inputRefs: ( HTMLInputElement | null )[] = []
const router = useRouter()
const authStore = useAuthStore()
function setInputRef ( el: HTMLInputElement | null, index: number ): void
{
	inputRefs[ index ] = el
}

function handleChange ( index: number, value: string ): void
{
	if ( value.length > 1 ) return
	otp.value[ index ] = value
	if ( value && index < 6 )
	{
		inputRefs[ index + 1 ]?.focus()
	}
}

function handleKeyDown ( index: number, e: KeyboardEvent ): void
{
	if ( e.key === 'Backspace' && !otp.value[ index ] && index > 0 )
	{
		otp.value[ index - 1 ] = ''
		inputRefs[ index - 1 ]?.focus()
	}
}

const verifyOtpRequest = ref<VerifyOtpRequest>(
	{
		phoneNumber: authStore.user?.phoneNumber || '',
		code: ''
	}
)

async function handleVerify (): Promise<void>
{
	verifyOtpRequest.value.code = otp.value.join( '' )

	if ( verifyOtpRequest.value.code.length !== 6 ) return
	isLoading.value = true
	try
	{

		const data = await verifyOtp( verifyOtpRequest.value.phoneNumber, verifyOtpRequest.value.code )
		Swal.mixin( {
			toast: true,
			position: "top-end",
			showConfirmButton: false,
			timer: 3000,
			timerProgressBar: true,
			didOpen: ( toast ) =>
			{
				toast.onmouseenter = Swal.stopTimer;
				toast.onmouseleave = Swal.resumeTimer;
			}
		} ).fire( {
			icon: "success",
			title: data
		} );
		if ( data ) router.push( "/dashboard" )
		isLoading.value = false
	} catch ( error: any )
	{
		Swal.mixin( {
			toast: true,
			position: "top-end",
			showConfirmButton: false,
			timer: 3000,
			timerProgressBar: true,
			didOpen: ( toast ) =>
			{
				toast.onmouseenter = Swal.stopTimer;
				toast.onmouseleave = Swal.resumeTimer;
			}
		} ).fire( {
			icon: "error",
			title: error.message
		} );
	}
}
function handleResend (): void
{
	otp.value = [ '', '', '', '', '', '' ]
	inputRefs[ 0 ]?.focus()
}

const handleSendOtp = async () =>
{
	try
	{
		// const data = await sendOtp( useAuthStore.user?.phoneNumber! )
		// if ( data ) router.push( "/dashboard" )
	} catch ( error: any )
	{
		alert( error.message )
		useAuthStore().logout()
		router.push( "/register" )
	}
}
</script>