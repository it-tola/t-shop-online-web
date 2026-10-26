<script setup lang="ts">
import { ref, computed } from "vue"
import { useClickOutside } from "../composables/useClickOutside.ts"
import UserAvatar from "../composables/UserAvatar.vue"
import { logout } from "../services/authService.ts"
import LogoStore from "../assets/LogoStore.png"
import type { UserProfile, MenuItem, StatusItem } from "../types/UserDropDown.ts"
import { LogOut, Activity, Settings, Bell, Star, Gift, Download, ExternalLink, User, ArrowLeftRight, Focus, MoonIcon, Smile, Globe } from "lucide-vue-next"
import { useRouter } from "vue-router"
import Swal from "sweetalert2"
import { useI18n } from "vue-i18n"
import { useAuthStore } from "../stores/auth.store"
import { useLanguageStore } from "../stores/language.store"

const router = useRouter()
const authStore = useAuthStore()
const languageStore = useLanguageStore()
const { t } = useI18n()

function navigateTo ( action: string )
{
	open.value = false
	if ( action === "profile" )
	{
		router.push( { name: "profile" } )
	}
	else if ( action === "notification" || action === "notifications" )
	{
		router.push( { name: "delivery-setting" } )
	}
	else if ( action === "settings" )
	{
		router.push( { name: "delivery-setting" } )
	}
	else if ( action === "switch" )
	{
		router.push( { name: "register" } )
	}
	else if ( action === "language" )
	{
		languageStore.toggleLocale()
	}
	// other actions (appearance, upgrade, referrals, download, whats-new, help) — no-op for now
}

const userData = computed( () => ( {
	firstName: authStore.user?.firstName ?? "",
	lastName: authStore.user?.lastName ?? "",
	email: authStore.user?.email ?? "",
	avatar: LogoStore
} ) )

const props = withDefaults( defineProps<{
	user?: UserProfile
	selectedStatus?: string
	promoDiscount?: string
}>(), {
	user: () => ( {
		name: "Ayman Echakar",
		username: "@aymanch-03",
		avatar: LogoStore,
		status: "online",
	} ),
	selectedStatus: "online",
	promoDiscount: "20% off",
} )

const emit = defineEmits<{
	action: [ action: string ]
	statusChange: [ status: string ]
}>()


const open = ref( false )
const statusOpen = ref( false )
const containerRef = ref<HTMLElement | null>( null )

useClickOutside( containerRef, () =>
{
	open.value = false
	statusOpen.value = false
} )

function toggleDropdown () { open.value = !open.value }
function toggleStatus () { statusOpen.value = !statusOpen.value }

function handleAction ( action: string )
{
	emit( "action", action )
	open.value = false
}

function handleStatusChange ( value: string )
{
	emit( "statusChange", value )
	statusOpen.value = false
}

const handleLogout = async () =>
{
	await Swal.fire( {
		title: t('profile.logout_confirm.title'),
		icon: "question",
		confirmButtonColor: '#14A44D',
		cancelButtonColor: '#ef4444',
		confirmButtonText: t('profile.logout_confirm.confirm'),
		cancelButtonText: t('profile.logout_confirm.cancel'),
		showCancelButton: true,
		showLoaderOnConfirm: true,
		preConfirm: async () =>
		{
			await logout()
			await router.push( { name: "register" } )
		}
	} )
}

const STATUS_COLORS: Record<string, string> = {
	online: "text-green-600 bg-green-100 border-green-300 dark:text-green-400 dark:bg-green-900/30 dark:border-green-500/50",
	offline: "text-gray-600 bg-gray-100 border-gray-300 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-600",
	busy: "text-red-600 bg-red-100 border-red-300 dark:text-red-400 dark:bg-red-900/30 dark:border-red-500/50",
}

const statusColor = computed( () =>
	STATUS_COLORS[ props.user.status ] ?? STATUS_COLORS.online
)


const STATUS_ITEMS = computed<StatusItem[]>(() => [
	{ value: "focus", icon: Focus, label: languageStore.currentLocale === 'km' ? "ផ្តោតអារម្មណ៍" : "Focus" },
	{ value: "offline", icon: MoonIcon, label: languageStore.currentLocale === 'km' ? "អត់នៅទេ" : "Offline" },
])

const MENU_SECTIONS = computed<{ key: string; items: MenuItem[] }[]>(() => [
	{
		key: "profile",
		items: [
			{ icon: User, label: languageStore.currentLocale === 'km' ? "ប្រវត្តិរូបរបស់អ្នក" : "Your profile", action: "profile" },
			{ icon: Activity, label: languageStore.currentLocale === 'km' ? "រូបរាង" : "Appearance", action: "appearance" },
			{ icon: Settings, label: t('admin.header.settings'), action: "settings" },
			{ icon: Bell, label: t('admin.header.notifications'), action: "notifications" },
			{
				icon: Globe,
				label: languageStore.currentLocale === 'km' ? "ភាសា (English)" : "Language (ខ្មែរ)",
				action: "language",
				badge: {
					text: languageStore.currentLocale === 'km' ? "🇰🇭 ខ្មែរ" : "🇺🇸 EN",
					className: "bg-emerald-600 text-white"
				}
			},
		],
	},
	{
		key: "premium",
		items: [
			{
				icon: Star,
				label: languageStore.currentLocale === 'km' ? "ដំឡើងទៅ Pro" : "Upgrade to Pro",
				action: "upgrade",
				iconClass: "text-amber-500",
				badge: { text: props.promoDiscount, className: "bg-amber-600 text-white" },
			},
			{ icon: Gift, label: languageStore.currentLocale === 'km' ? "ការណែនាំ" : "Referrals", action: "referrals" },
		],
	},
	{
		key: "support",
		items: [
			{ icon: Download, label: languageStore.currentLocale === 'km' ? "ទាញយកកម្មវិធី" : "Download app", action: "download" },
			{ icon: ExternalLink, label: languageStore.currentLocale === 'km' ? "អ្វីដែលថ្មី?" : "What's new?", action: "whats-new", rightIcon: "↗" },
			{ icon: Gift, label: languageStore.currentLocale === 'km' ? "ត្រូវការជំនួយ?" : "Get help?", action: "help", rightIcon: "↗" },
			{ icon: ArrowLeftRight, label: languageStore.currentLocale === 'km' ? "ប្ដូរគណនី" : "Switch account", action: "switch" },
			{ icon: LogOut, label: t('profile.logout'), action: "logout" }
		],
	},
])
</script>

<template>
	<div ref="containerRef" class="relative inline-block">

		<button type="button"
			class="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-400 rounded-full"
			@click=" toggleDropdown ">
			<UserAvatar :src=" user.avatar " :alt=" user.name " />
		</button>

		<Transition enter-active-class="transition duration-150 ease-out"
			enter-from-class="opacity-0 scale-95 translate-y-1" enter-to-class="opacity-100 scale-100 translate-y-0"
			leave-active-class="transition duration-100 ease-in" leave-from-class="opacity-100 scale-100 translate-y-0"
			leave-to-class="opacity-0 scale-95 translate-y-1">
			<div v-if=" open " class="absolute right-0 mt-2 w-[310px] z-50 rounded-2xl bg-gray-50 overflow-hidden">

				<section class="rounded-2xl m-1 p-1 shadow bg-gray-600">

					<div class="flex items-center gap-2 p-2">
						<UserAvatar :src=" user.avatar " :alt=" user.name " />
						<div class="flex-1 min-w-0">
							<p class="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">{{
								userData.firstName }} {{
									userData.lastName }}</p>
							<p class="text-xs text-gray-500 dark:text-gray-400 truncate">{{ userData.email }}</p>
						</div>
						<span
							:class=" [ statusColor, 'text-[11px] px-2 py-0.5 rounded-sm capitalize font-medium shrink-0' ] ">
							{{ user.status }}
						</span>
					</div>

					<div class="relative">
						<button type="button"
							class="w-full flex items-center justify-between gap-1.5 p-2 rounded-lg text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
							@click=" toggleStatus ">
							<span class="flex items-center gap-1.5">
								<span class="text-base leading-none">
									<Smile />
								</span>
								Update status
							</span>
							<svg class="size-4 transition-transform" :class=" statusOpen ? 'rotate-90' : '' "
								fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
									d="M9 5l7 7-7 7" />
							</svg>
						</button>

						<Transition enter-active-class="transition duration-100 ease-out"
							enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0"
							leave-active-class="transition duration-75 ease-in"
							leave-from-class="opacity-100 translate-y-0" leave-to-class="opacity-0 -translate-y-1">
							<div v-if=" statusOpen " class="mt-1 rounded-lg bg-gray-600 overflow-hidden">
								<button  v-for=" item in STATUS_ITEMS " :key=" item.value " type="button"
									class="w-full flex items-center gap-2 px-3 py-2 text-sm text-white hover:bg-gray-700 transition-colors cursor-pointer"
									:class=" selectedStatus === item.value ? 'font-semibold' : 'font-medium' "
									@click="handleStatusChange( item.value )">
									<span class="text-base leading-none">
										<Component :is=" item.icon " />
									</span>
									{{ item.label }}
									<span v-if=" selectedStatus === item.value " class="ml-auto text-white">✓</span>
								</button>
							</div>
						</Transition>
					</div>

					<template v-for=" section in MENU_SECTIONS " :key=" section.key ">
						<div>
							<button v-for=" ( item, i ) in section.items " :key=" i " type="button" aria-label="item.label"
								class="w-full flex items-center gap-1.5 p-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
								@click=" item.action === 'logout' ? handleLogout() : navigateTo( item.action )">
								<span :class=" [ 'text-base leading-none', item.iconClass ?? '' ] ">
									<component :is=" item.icon " class="w-4 h-4 text-center" />
								</span>
								<span class="flex-1 text-left">{{ item.label }}</span>
								<span v-if=" item.badge "
									:class=" [ item.badge.className, 'text-[11px] px-2 py-0.5 rounded-full font-semibold' ] ">
									{{ item.badge.text }}
								</span>
								<span v-if=" item.rightIcon " class="text-xs text-gray-400">{{ item.rightIcon }}</span>
							</button>
						</div>
					</template>
				</section>
			</div>
		</Transition>
	</div>
</template>