<template>
	<div class="container" :class=" { 'sign-up-mode': isSignUp } ">
		<!-- Forms -->
		<div class="forms-container">
			<div class="signin-signup">
				<!-- Sign In -->
				<form class="sign-in-form">
					<h2 class="title">Sign in</h2>
					<div class="input-field">
						<i>📧</i>
						<input v-model=" loginForm.phoneNumber " type="text" placeholder="Phone Number" />
					</div>
					<div class="input-field">
						<i>🔒</i>
						<input v-model=" loginForm.password " type="password" placeholder="Password" />
					</div>
					<button type="button" class="btn solid" @click="handleLogin()">Login</button>
					<p class="social-text">Or sign in with social platforms</p>
					<div class="social-media">
						<SocialIcons />
					</div>

				</form>

				<!-- Sign Up -->
				<form class="sign-up-form">
					<h2 class="title">Sign up</h2>
					<div class="input-field">
						<i>📧</i>
						<input type="text" v-model=" registerForm.firstName " placeholder="First name" />
					</div>
					<div class="input-field">
						<i>📧</i>
						<input type="text" v-model=" registerForm.lastName " placeholder="Last name" />
					</div>
					<div class="w-full max-w-md">
						<select id="gender" v-model=" registerForm.gender "
							class="select w-full h-14 px-5 rounded-full bg-slate-100 border border-transparent focus:outline-none focus:ring-2 focus:ring-[#667eea] focus:bg-white transition">
							<option value="">Gender</option>
							<option :value=" 0 ">Male</option>
							<option :value=" 1 ">Female</option>
						</select>
					</div>
					<div class="input-field">
						<i>📞</i>
						<input type="text" v-model=" registerForm.phoneNumber " placeholder="Phone Number" />
					</div>
					<div class="input-field">
						<i>📧</i>
						<input type="email" v-model=" registerForm.email " placeholder="Email" />
					</div>

					<div class="input-field">
						<i>🔒</i>
						<input type="password" v-model=" registerForm.password " placeholder="Password" />
					</div>
					<input type="submit" @click="handleRegister()" class="btn" />
					<p class="social-text">Or sign up with social platforms</p>
					<div class="social-media">
						<SocialIcons />
					</div>
				</form>
			</div>
		</div>

		<!-- Panels -->
		<div class="panels-container">
			<div class="panel left-panel">
				<div class="content">
					<h3>New here?</h3>
					<p>Join us today and discover a world of possibilities. Create your account in seconds!</p>
					<button class="btn transparent" @click="isSignUp = true">Sign up</button>
				</div>
			</div>

			<div class="panel right-panel">
				<div class="content">
					<h3>One of us?</h3>
					<p>Welcome back! Sign in to continue your journey with us.</p>
					<button class="btn transparent" @click="isSignUp = false">Sign in</button>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import SocialIcons from './SocialIcons.vue';
import Swal from 'sweetalert2';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { login, register } from '../services/authService'
import type { LoginRequest } from '../types/auth.ts';
import type { RegisterRequest } from '../types/auth.ts';
const isSignUp = ref<boolean>( false )
const errorMessage = ref<string | null>( null )
const registerForm = ref<RegisterRequest>( {
	firstName: "",
	lastName: "",
	gender: 0,
	phoneNumber: "",
	email: "",
	password: "",
	role: ""
}
)

const handleRegister = async () =>
{
	try
	{
		await register( registerForm.value )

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
		errorMessage.value = error.message
		useAuthStore().logout()
	}
}

const loginForm = ref<LoginRequest>( {
	phoneNumber: "",
	password: ""
} )

const router = useRouter()
const handleLogin = async () =>
{
	try
	{
		const data = await login( loginForm.value )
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

				icon: "success",

				title: data.message
			} );

			if ( data.data.role === "ROLE_USER" )
				router.push( "/" )
			else
				router.push( "/dashboard" )
		}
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
		errorMessage.value = error.message
		useAuthStore().logout()
	}
}
</script>

<style scoped>
.container {
	position: relative;
	width: 100%;
	max-width: 900px;
	height: 750px;
	background: white;
	border-radius: 20px;
	box-shadow: 0 25px 50px rgba(0, 0, 0, 0.2);
	overflow: hidden;
}

.forms-container {
	position: absolute;
	width: 100%;
	height: 100%;
	top: 0;
	left: 0;
}

.signin-signup {
	position: absolute;
	top: 50%;
	transform: translate(-50%, -50%);
	left: 75%;
	width: 50%;
	transition: 1s 0.7s ease-in-out;
	display: grid;
	grid-template-columns: 1fr;
	z-index: 5;
}

form {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	padding: 0 5rem;
	transition: all 0.2s 0.7s;
	overflow: hidden;
	grid-column: 1 / 2;
	grid-row: 1 / 2;
}

form.sign-up-form {
	opacity: 0;
	z-index: 1;
}

form.sign-in-form {
	z-index: 2;
}

.title {
	font-size: 2.2rem;
	color: #444;
	margin-bottom: 10px;
	font-weight: 700;
}

.input-field {
	max-width: 380px;
	width: 100%;
	background-color: #f0f0f0;
	margin: 10px 0;
	height: 55px;
	border-radius: 55px;
	display: grid;
	grid-template-columns: 15% 85%;
	padding: 0 0.4rem;
	position: relative;
	transition: 0.3s;
}

.no-border {
	border: none;
	outline: none;
	background: transparent;
	width: 100%;
	font-size: 1rem;
	color: #333;
	appearance: none;
	/* removes default browser style */
}

.no-border:focus {
	outline: none;
}

.input-field:focus-within {
	background-color: #e8e8e8;
	box-shadow: 0 0 0 2px #667eea;
}

.input-field i {
	text-align: center;
	line-height: 55px;
	color: #666;
	transition: 0.5s;
	font-size: 1.1rem;
}

.input-field input {
	background: none;
	outline: none;
	border: none;
	line-height: 1;
	font-weight: 500;
	font-size: 1rem;
	color: #333;
	width: 100%;
}

.input-field input::placeholder {
	color: #aaa;
	font-weight: 400;
}

.btn {
	width: 150px;
	background-color: #667eea;
	border: none;
	outline: none;
	height: 49px;
	border-radius: 49px;
	color: #fff;
	text-transform: uppercase;
	font-weight: 600;
	margin: 10px 0;
	cursor: pointer;
	transition: 0.5s;
	font-size: 0.9rem;
}

.btn:hover {
	background-color: #5568d3;
	transform: translateY(-2px);
	box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
}

.panels-container {
	position: absolute;
	height: 100%;
	width: 100%;
	top: 0;
	left: 0;
	display: grid;
	grid-template-columns: repeat(2, 1fr);
}

.panel {
	display: flex;
	flex-direction: column;
	align-items: flex-end;
	justify-content: space-around;
	text-align: center;
	z-index: 6;
}

.left-panel {
	pointer-events: all;
	padding: 3rem 17% 2rem 12%;
}

.right-panel {
	pointer-events: none;
	padding: 3rem 12% 2rem 17%;
}

.panel .content {
	color: #fff;
	transition: transform 0.9s ease-in-out;
	transition-delay: 0.6s;
}

.panel h3 {
	font-weight: 600;
	line-height: 1;
	font-size: 1.5rem;
	margin-bottom: 10px;
}

.panel p {
	font-size: 0.95rem;
	padding: 0.7rem 0;
}

.btn.transparent {
	margin: 0;
	background: none;
	border: 2px solid #fff;
	width: 130px;
	height: 41px;
	font-weight: 600;
	font-size: 0.8rem;
}

.btn.transparent:hover {
	background: rgba(255, 255, 255, 0.1);
	transform: translateY(-2px);
}

.right-panel .content {
	transform: translateX(800px);
}

.container::before {
	content: '';
	position: absolute;
	height: 2000px;
	width: 2000px;
	top: -10%;
	right: 48%;
	transform: translateY(-50%);
	background: linear-gradient(-45deg, #667eea 0%, #764ba2 100%);
	transition: 1.8s ease-in-out;
	border-radius: 50%;
	z-index: 6;
}

.social-text {
	padding: 0.7rem 0;
	font-size: 1rem;
	color: #666;
}

.social-media {
	display: flex;
	justify-content: center;
	gap: 15px;
}

.social-icon {
	height: 46px;
	width: 46px;
	display: flex;
	justify-content: center;
	align-items: center;
	border: 1px solid #ddd;
	border-radius: 50%;
	color: #667eea;
	font-size: 1.2rem;
	transition: 0.3s;
	cursor: pointer;
	text-decoration: none;
}

.social-icon:hover {
	border-color: #764ba2;
	transform: translateY(-3px);
	box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

/* Sign-up mode transitions */
.container.sign-up-mode::before {
	transform: translate(100%, -50%);
	right: 52%;
}

.container.sign-up-mode .left-panel .content {
	transform: translateX(-800px);
}

.container.sign-up-mode .signin-signup {
	left: 25%;
}

.container.sign-up-mode form.sign-up-form {
	opacity: 1;
	z-index: 2;
}

.container.sign-up-mode form.sign-in-form {
	opacity: 0;
	z-index: 1;
}

.container.sign-up-mode .right-panel .content {
	transform: translateX(0%);
}

.container.sign-up-mode .left-panel {
	pointer-events: none;
}

.container.sign-up-mode .right-panel {
	pointer-events: all;
}

@media (max-width: 870px) {
	.container {
		min-height: 800px;
		height: 100vh;
	}

	.signin-signup {
		width: 100%;
		top: 95%;
		transform: translate(-50%, -100%);
		transition: 1s 0.8s ease-in-out;
	}

	.signin-signup,
	.container.sign-up-mode .signin-signup {
		left: 50%;
	}

	.panels-container {
		grid-template-columns: 1fr;
		grid-template-rows: 1fr 2fr 1fr;
	}

	.panel {
		flex-direction: row;
		justify-content: space-around;
		align-items: center;
		padding: 2.5rem 8%;
		grid-column: 1 / 2;
	}

	.right-panel {
		grid-row: 3 / 4;
	}

	.left-panel {
		grid-row: 1 / 2;
	}

	.panel .content {
		padding-right: 15%;
		transition: transform 0.9s ease-in-out;
		transition-delay: 0.8s;
	}

	.panel h3 {
		font-size: 1.2rem;
	}

	.panel p {
		font-size: 0.7rem;
		padding: 0.5rem 0;
	}

	.btn.transparent {
		width: 110px;
		height: 35px;
		font-size: 0.7rem;
	}

	.no-border {
		border: none;
		outline: none;
		/* Removes the focus outline */
		background: transparent;
		/* Optional */
	}

	.container::before {
		width: 1500px;
		height: 1500px;
		transform: translateX(-50%);
		left: 30%;
		bottom: 68%;
		right: initial;
		top: initial;
		transition: 2s ease-in-out;
	}

	.container.sign-up-mode::before {
		transform: translate(-50%, 100%);
		bottom: 32%;
		right: initial;
	}

	.container.sign-up-mode .left-panel .content {
		transform: translateY(-300px);
	}

	.container.sign-up-mode .right-panel .content {
		transform: translateY(0px);
	}

	.right-panel .content {
		transform: translateY(300px);
	}

	.container.sign-up-mode .signin-signup {
		top: 5%;
		transform: translate(-50%, 0);
	}
}

@media (max-width: 570px) {
	form {
		padding: 0 1.5rem;
	}

	.panel .content {
		padding: 0.5rem 1rem;
	}
}

.page-fade-enter-active {
	transition: opacity 0.65s cubic-bezier(0.215, 0.610, 0.355, 1.000),
		transform 0.65s cubic-bezier(0.175, 0.885, 0.320, 1.100);
}

.page-fade-leave-active {
	transition: opacity 0.4s cubic-bezier(0.25, 1, 0.5, 1),
		transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
	position: absolute;
	width: 100%;
}

.page-fade-enter-from {
	opacity: 0;
	transform: translateY(24px) scale(0.97);
}

.page-fade-leave-to {
	opacity: 0;
	transform: translateY(-8px) scale(0.99);
}

@keyframes scaleUp {
	from {
		transform: scale(0);
		opacity: 0;
	}

	to {
		transform: scale(1);
		opacity: 1;
	}
}

.animate-scale-up {
	animation: scaleUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}
</style>