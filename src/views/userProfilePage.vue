<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { ProfileMenuItem } from '../types/UserDropDown'
import { useAuthStore } from '../stores/auth.store'
import { LogOut, Wallet, ChevronRight, Heart, Settings, Info, BookCheck, BadgeCheck } from 'lucide-vue-next'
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
		label: 'About Store',
		subtitle: 'Our origins, organic philosophy, and vision',
		icon: Info,
		iconBg: 'rgba(16, 185, 129, 0.1)',
		route: ''
	},
	{
		label: 'Language',
		subtitle: 'Choose your preferred language / ភាសា',
		icon: Settings,
		iconBg: 'rgba(59, 130, 246, 0.1)',
		route: ''
	},
	{
		label: 'Favorites',
		subtitle: 'Skincare products and routines you saved',
		icon: Heart,
		iconBg: 'rgba(244, 63, 94, 0.1)',
		route: '/favourite'
	},
	{
		label: 'Wallet',
		subtitle: 'Available funds and transaction history',
		icon: Wallet,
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
	<div class="w-full h-full overflow-y-auto pb-12 bg-slate-50/30 generic-scrollbar">
		<div class="relative">
			<div class="relative w-full h-64 overflow-hidden">
				<img src="https://imgs.search.brave.com/uCzn1zNPYv3mBSrI4sSj1LKfcKbd-bsav2rZun6pVPw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9waG90/b3N3ZWVrLmluL3dw/LWNvbnRlbnQvdXBs/b2Fkcy9DdXRlLVdo/YXRzQXBwLUdpcmwt/UGljLTEuanBn"
					alt="Cover" class="w-full h-full object-cover" />

				<svg class="absolute inset-0 w-full h-full opacity-[0.15] mix-blend-overlay pointer-events-none"
					preserveAspectRatio="none">
					<defs>
						<pattern id="cover-dots" width="18" height="18" patternUnits="userSpaceOnUse">
							<circle cx="2" cy="2" r="1.4" fill="white" />
						</pattern>
					</defs>
					<rect width="100%" height="100%" fill="url(#cover-dots)" />
				</svg>
			</div>

			<!-- Avatar overlay setup positioning -->
			<div class="flex flex-col items-center -mt-14 px-6">
				<div class="relative">
					<div
						class="w-28 h-28 rounded-full overflow-hidden bg-white flex items-center justify-center text-3xl font-bold uppercase border-4 border-white shadow-lg transition-all duration-300 hover:scale-105">
						<img v-if=" authStore.user?.avatar " :src=" authStore.user.avatar " alt="User Avatar"
							class="w-full h-full object-cover" />
						<span v-else
							class="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600 text-white">
							{{ userInitials }}
						</span>
					</div>
					<span
						class="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-emerald-600 border-4 border-white flex items-center justify-center">
						<BadgeCheck class="w-4 h-4 text-white" />
					</span>
				</div>

				<h2 class="mt-3 text-2xl font-bold tracking-tight text-slate-900">{{ fullName }}</h2>
				<p
					class="mt-2.5 text-[11px] font-semibold tracking-wider uppercase text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
					<BadgeCheck class="w-3.5 h-3.5" />
					{{ role }}
				</p>
			</div>
		</div>

		<div class="px-1 mt-6 max-w-md mx-auto">
			<!-- Action Menu Grid -->
			<div class="grid grid-cols-2 gap-3">
				<div v-for=" item in menuItems " :key=" item.label " @click="navigate( item.route )"
					class="bg-white rounded-xl border border-slate-100 shadow-sm p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all">
					<div class="w-11 h-11 rounded-xl flex items-center justify-center"
						:style=" { background: item.iconBg } ">
						<component :is=" item.icon " class="w-5 h-5 text-slate-700" />
					</div>
					<h4 class="text-slate-800 font-bold text-sm">{{ item.label }}</h4>
				</div>
			</div>

			<p class="mt-7 mb-2 text-[11px] font-bold tracking-wider uppercase text-slate-400 px-1">
				Account Settings
			</p>

			<!-- Settings List Menu Panel Layout -->
			<div class="bg-white rounded border border-slate-100 shadow-sm overflow-hidden">
				<div v-for=" ( item, index ) in legalItems " :key=" item.label "
					class="flex items-center justify-between px-5 py-4 hover:bg-slate-50 cursor-pointer transition-colors group"
					:class=" { 'border-b border-slate-100': index < legalItems.length - 1 } ">
					<div class="flex items-center gap-1">
						<component :is=" item.icon " class="w-4.5 h-4.5 text-slate-400 shrink-0" />
						<h4 class="text-slate-800 font-semibold text-sm">{{ item.label }}</h4>
					</div>
					<ChevronRight class="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
				</div>
			</div>

			<!-- Logout Button Control element -->
			<button @click=" handleLogout "
				class="mt-4 w-full bg-white rounded-2xl border border-rose-100 shadow-sm px-5 py-4 flex items-center gap-3.5 text-rose-600 font-semibold text-sm hover:bg-rose-50 transition-colors">
				<LogOut class="w-4.5 h-4.5" />
				Logout
			</button>

			<p class="mt-6 mb-4 text-[10px] font-bold tracking-wider uppercase text-slate-400 text-center">
				TLK-STORE v.1.0.0
			</p>
		</div>
	</div>
</template>