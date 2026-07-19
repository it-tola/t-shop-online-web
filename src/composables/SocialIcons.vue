<template>
	<GoogleLogin v-if=" !isNative " :callback=" googleCallback "
		:idConfiguration=" { use_fedcm_for_prompt: false, auto_select: false } " />
	<button v-else @click=" nativeGoogleSignIn ">
		Sign in with Google
	</button>
</template>

<script setup lang="ts">
import { useAuthStore } from "../stores/auth.store"
import type { GoogleCredentialResponse } from "../types/google.ts"
import { useRouter } from "vue-router"
import Swal from "sweetalert2"
import { Capacitor } from "@capacitor/core"
import { GoogleAuth } from "@codetrix-studio/capacitor-google-auth"

const router = useRouter()
const authStore = useAuthStore()

const isNative = Capacitor.isNativePlatform()

const toast = Swal.mixin( {
	toast: true,
	position: "top-end",
	showConfirmButton: false,
	timer: 3000,
	timerProgressBar: true,
	didOpen: ( el ) =>
	{
		el.onmouseenter = Swal.stopTimer
		el.onmouseleave = Swal.resumeTimer
	},
} )

const finishLogin = async ( idToken: string ) =>
{
	try
	{
		const result = await authStore.loginWithGoogle( idToken )

		toast.fire( {
			icon: "success",
			title: result || "Google login success",
		} )

		await router.push( "/inventory" )
	} catch ( error )
	{
		toast.fire( {
			icon: "error",
			title: error instanceof Error ? error.message : "Google login failed",
		} )
	}
}

// Web flow — GIS callback
const googleCallback = async ( response: GoogleCredentialResponse ) =>
{
	await finishLogin( response.credential )
}

// Native flow — Capacitor plugin
const nativeGoogleSignIn = async () =>
{
	try
	{
		const googleUser = await GoogleAuth.signIn()
		await finishLogin( googleUser.authentication.idToken )
	}
	catch ( error )
	{
		toast.fire( {
			icon: "error",
			title: error instanceof Error ? error.message : "Google sign-in cancelled or failed",
		} )
	}
}
</script>