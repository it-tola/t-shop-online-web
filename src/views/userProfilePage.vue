<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { ProfileMenuItem } from '../types/UserDropDown'
import { useAuthStore } from '../stores/auth.store'
import { LogOut, Wallet, ChevronRight, Heart, Settings, Info, BookCheck } from 'lucide-vue-next'
import Swal from 'sweetalert2'
const router = useRouter()
const authStore = useAuthStore()

const navigate = ( route: string ) =>
{
	router.push( route );
}

const fullName = computed( () =>
{
	if ( authStore.user )
	{
		return `${ authStore.user.firstName } ${ authStore.user.lastName }`
	}
	return 'Guest User'
} )

const email = computed( () => authStore.user?.email || 'No email associated' )
const role = computed( () => authStore.user?.role || 'Guest' )

const userInitials = computed( () =>
{
	if ( authStore.user )
	{
		const first = authStore.user.firstName ? authStore.user.firstName.charAt( 0 ) : ''
		const last = authStore.user.lastName ? authStore.user.lastName.charAt( 0 ) : ''
		return ( first + last ).toUpperCase() || 'GU'
	}
	return 'GU'
} )

const handleLogout = () =>
{
	Swal.fire( {
		title: 'តើអ្នកពិតជាចង់ចេញពីគណនីនេះមែនទេ ?',
		icon: 'question',
		showCancelButton: true,
		confirmButtonColor: '#0f766e',
		cancelButtonColor: '#ef4444',
		confirmButtonText: 'ចេញពីគណនី',
		cancelButtonText: 'បោះបង់'
	} ).then( ( result ) =>
	{
		if ( result.isConfirmed )
		{
			authStore.logout()
			router.push( '/register' )
		}
	} )
}



const menuItems: ProfileMenuItem[] = [
	{
		label: 'About Skin Care Store',
		subtitle: 'Our origins, organic philosophy, and vision',
		icon: Info,
		iconBg: 'rgba(16, 185, 129, 0.1)',
		route: ''
	},
	{
		label: 'Language Settings',
		subtitle: 'Choose your preferred language / ភាសា',
		icon: Settings,
		iconBg: 'rgba(59, 130, 246, 0.1)',
		route: ''

	},
	{
		label: 'My Favorites',
		subtitle: 'Skincare products and routines you saved',
		icon: Heart,
		iconBg: 'rgba(244, 63, 94, 0.1)',
		route: '/favourite'

	},
	{
		label: 'Security & Settings',
		subtitle: 'Manage OTP verification, password, and alerts',
		icon: Settings,
		iconBg: 'rgba(107, 114, 128, 0.1)',
		route: ''

	},
]

const legalItems: ProfileMenuItem[] = [
	{
		label: 'FAQ & Support',
		subtitle: 'Payments, shipping, and return policies',
		icon: Info,
		iconBg: 'rgba(59, 130, 246, 0.1)',
		route: ''

	},
	{
		label: 'Terms of Use',
		subtitle: 'Read our store rules and conditions',
		icon: BookCheck,
		iconBg: 'rgba(139, 92, 246, 0.1)',
		route: ''

	},
	{
		label: 'Privacy Policy',
		subtitle: 'How we protect your account details',
		icon: BookCheck,
		iconBg: 'rgba(20, 184, 166, 0.1)',
		route: ''

	},
]
</script>

<template>
	<div class="max-w-2xl mx-auto space-y-6 pb-24 animate-fade-in">
		<!-- Profile Header Card -->
		<div
			class="bg-linear-to-br from-emerald-600 to-teal-700 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
			<div class="relative z-10 flex items-center justify-between">
				<div class="flex items-center gap-4">
					<div class="relative">
						<div
							class="w-16 h-16 rounded-full overflow-hidden bg-white/20 flex items-center justify-center text-2xl font-bold uppercase border-2 border-white/30 shadow-lg transition-all duration-300 hover:scale-105">
							<img v-if=" authStore.user?.avatar " :src=" authStore.user.avatar " alt="User Avatar"
								class="w-full h-full object-cover" />

							<span v-else
								class="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600 text-white">
								{{ userInitials }}
							</span>
						</div>
						<span
							class="absolute bottom-0 right-0 w-4.5 h-4.5 bg-emerald-400 border-2 border-emerald-600 rounded-full"></span>
					</div>
					<div>
						<h2 class="text-xl font-bold tracking-tight">{{ fullName }}</h2>
						<p class="text-emerald-100 text-xs mt-0.5">{{ email }}</p>
						<p
							class="text-emerald-200/80 text-[10px] font-semibold tracking-wider uppercase mt-1 bg-white/10 px-2 py-0.5 rounded-full inline-block">
							{{ role }}
						</p>
					</div>
				</div>
				<button @click=" handleLogout "
					class="w-10 h-10 rounded-xl bg-white/10 hover:bg-rose-500/20 hover:text-rose-200 flex items-center justify-center transition-colors"
					title="Log Out">
					<LogOut class="w-5 h-5" />
				</button>
			</div>
			<!-- Subtle background shapes -->
			<div class="absolute -right-8 -bottom-8 w-36 h-36 bg-white/5 rounded-full blur-xl"></div>
		</div>

		<!-- Wallet Balance Card -->
		<div class="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
			<div class="flex items-center gap-4">
				<div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
					<Wallet class="w-6 h-6" />
				</div>
				<div>
					<p class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Wallet Balance</p>
					<p class="text-slate-700 text-sm font-semibold mt-0.5">Available Funds</p>
				</div>
			</div>
			<span class="text-slate-800 font-black text-xl">$560.00</span>
		</div>

		<!-- Account Management Options -->
		<div class="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
			<div v-for=" ( item, index ) in menuItems " :key=" item.label " @click="navigate( item.route )"
				class="flex items-center justify-between px-6 py-4 hover:bg-slate-50 cursor-pointer transition-colors group"
				:class=" { 'border-b border-slate-100': index < menuItems.length - 1 } ">
				<div class="flex items-center gap-4">
					<div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
						:style=" { background: item.iconBg } ">
						<component :is=" item.icon " />
					</div>
					<div>
						<h4 class="text-slate-800 font-bold text-sm">{{ item.label }}</h4>
						<p class="text-slate-400 text-xs mt-0.5">{{ item.subtitle }}</p>
					</div>
				</div>
				<ChevronRight class="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
			</div>
		</div>

		<!-- Legal / Information Options -->
		<div class="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
			<div v-for=" ( item, index ) in legalItems " :key=" item.label "
				class="flex items-center justify-between px-6 py-4 hover:bg-slate-50 cursor-pointer transition-colors group"
				:class=" { 'border-b border-slate-100': index < legalItems.length - 1 } ">
				<div class="flex items-center gap-4">
					<div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
						:style=" { background: item.iconBg } ">
						<component :is=" item.icon " />
					</div>
					<div>
						<h4 class="text-slate-800 font-bold text-sm">{{ item.label }}</h4>
						<p class="text-slate-400 text-xs mt-0.5">{{ item.subtitle }}</p>
					</div>
				</div>
				<ChevronRight class="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
			</div>
		</div>
	</div>
</template>

<style scoped>
.animate-fade-in {
	animation: fadeIn 0.35s ease-out forwards;
}

@keyframes fadeIn {
	from {
		opacity: 0;
		transform: translateY(8px);
	}

	to {
		opacity: 1;
		transform: translateY(0);
	}
}
</style>