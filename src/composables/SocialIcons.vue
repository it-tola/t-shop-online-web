<template>
	<GoogleLogin :callback=" googleCallback " />
</template>


<script setup lang="ts">

import { useAuthStore } from "../stores/auth.store"
import type { GoogleCredentialResponse } from "../types/google.ts"
import { useRouter } from "vue-router"
import Swal from "sweetalert2"

const router = useRouter()
const authStore = useAuthStore()

const googleCallback =
	async ( response: GoogleCredentialResponse ) =>
	{
		try
		{
			const result = await authStore.loginWithGoogle( response.credential )
			Swal.fire( {
				toast: true,
				position: "top-end",
				icon: "success",
				title: result || "Google login success",
				showConfirmButton: false,
			} )
			await router.push( "/inventory" )
		} catch ( error )
		{
			Swal.fire( {
				toast: true,
				position: "top-end",
				icon: "error",
				title: error || "Google login failed",
				showConfirmButton: false,
			} )
		}
	}

</script>