<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
	Menu,
	Search,
	Bell,
	MessageSquare,
	Globe,
	PanelLeftOpen,
	Moon,
	Sun,
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.store'
import { useLanguageStore } from '../stores/language.store'
import { useTheme } from '../composables/useTheme'
import type { AdminHeaderProps } from '../types/props'

const UserDropdown = defineAsyncComponent(() => import('../composables/UserDropDown.vue'))

defineProps<AdminHeaderProps>()

const emit = defineEmits<{
	(e: 'update:searchQuery', value: string): void
	(e: 'open-sidebar'): void
	(e: 'expand-sidebar'): void
	(e: 'open-search'): void
	(e: 'search-input'): void
	(e: 'search-submit'): void
}>()

const router = useRouter()
const authSession = useAuthStore()
const languageStore = useLanguageStore()
const { t } = useI18n()
const { isDark, toggle: toggleTheme } = useTheme()

function onSearchInput(event: Event) {
	const target = event.target as HTMLInputElement
	emit('update:searchQuery', target.value)
	emit('search-input')
}
</script>

<template>
	<header
		class="bg-gray-50 dark:bg-[#111318]/95 backdrop-blur-md px-4 sm:px-6 pb-2.5 sm:pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-slate-100 dark:border-white/5 z-30 transition-colors duration-300"
		style="padding-top: calc(env(safe-area-inset-top, 0px) + 0.625rem);">
		<!-- Mobile hamburger drawer toggle -->
		<button type="button" aria-label="Open navigation menu" :aria-expanded="isSidebarOpen"
			aria-controls="admin-sidebar-drawer"
			class="md:hidden p-2 -ml-1 text-slate-600 dark:text-slate-400 hover:text-green-600 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-all active:scale-95 touch-manipulation cursor-pointer"
			@click="emit('open-sidebar')">
			<Menu class="w-5 h-5" aria-hidden="true" />
		</button>

		<!-- Desktop expand button when sidebar is collapsed -->
		<button v-if="isDesktopCollapsed" type="button" aria-label="Expand Sidebar"
			class="hidden md:flex p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition-all cursor-pointer"
			@click="emit('expand-sidebar')">
			<PanelLeftOpen class="w-5 h-5" aria-hidden="true" />
		</button>

		<!-- Desktop Search Bar -->
		<div class="flex-1 hidden md:block">
			<form @submit.prevent="emit('search-submit')" class="relative w-72 lg:w-80 max-w-full">
				<Search aria-hidden="true"
					class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
				<input id="site-search" aria-label="Search admin pages and products" :value="searchQuery" type="search"
					enterkeyhint="search" :placeholder="t('admin.header.searchPlaceholder')"
					class="w-full pl-9 pr-8 py-2 text-[16px] font-medium dark:bg-white/5 dark:hover:bg-white/8 focus:bg-white dark:focus:bg-white/10 border border-slate-200/90 dark:border-white/10 rounded-md text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-green-500 focus:border-green-500 transition-all"
					@input="onSearchInput" />
				<button type="submit" aria-label="Submit search"
					class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-green-600 transition-colors">
					<Search class="w-3.5 h-3.5" aria-hidden="true" />
				</button>
			</form>
		</div>

		<!-- Right Action Items -->
		<div class="flex items-center gap-1 sm:gap-2 ml-auto">
			<!-- Mobile Search Trigger -->
			<button type="button" aria-label="Search"
				class="md:hidden text-slate-500 dark:text-slate-400 hover:text-green-600 p-2 rounded-md hover:bg-slate-100 dark:hover:bg-white/5 transition active:scale-95 touch-manipulation"
				@click="emit('open-search')">
				<Search class="w-5 h-5" aria-hidden="true" />
			</button>

			<!-- Live Chat -->
			<button v-if="authSession.canUseSupportChat" type="button" aria-label="Live Chat"
				:title="t('admin.header.chat')"
				class="p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition active:scale-95 cursor-pointer touch-manipulation"
				@click="router.push('/chart')">
				<MessageSquare class="w-5 h-5" aria-hidden="true" />
			</button>

			<!-- Notifications -->
			<button type="button" aria-label="Reports & Notifications" :title="t('admin.header.notifications')"
				class="relative p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition active:scale-95 cursor-pointer touch-manipulation"
				@click="router.push('/reports')">
				<Bell class="w-5 h-5" aria-hidden="true" />
				<span
					class="absolute top-1.5 right-1.5 w-2 h-2 bg-green-500 rounded-full ring-2 ring-white dark:ring-[#111318]" />
			</button>

			<!-- Dark Mode Toggle -->
			<button type="button" aria-label="Toggle dark mode" :aria-pressed="isDark"
				class="p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition active:scale-95 cursor-pointer"
				@click="toggleTheme">
				<component :is="isDark ? Sun : Moon" class="w-5 h-5" aria-hidden="true" />
			</button>

			<!-- Language Switcher -->
			<button type="button" aria-label="Toggle language"
				:title="languageStore.currentLocale === 'km' ? 'ប្ដូរទៅជាភាសា English' : 'Switch to Khmer (ភាសាខ្មែរ)'"
				class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border-none dark:border-white/10 dark:bg-white/5 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-400 text-xs text-slate-700 dark:text-slate-300 transition-all cursor-pointer active:scale-95 touch-manipulation"
				@click="languageStore.toggleLocale()">
				<Globe class="w-3.5 h-3.5 text-green-500 dark:text-green-400" aria-hidden="true" />
				<span class="font-bold tracking-tight text-slate-800 dark:text-slate-200 text-base">
					{{ languageStore.currentLocale === 'km' ? 'ខ្មែរ' : 'EN' }}
				</span>
			</button>

			<!-- Profile Avatar Dropdown -->
			<UserDropdown placement="bottom-end" />
		</div>
	</header>
</template>
