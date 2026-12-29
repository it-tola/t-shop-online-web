<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bell, Heart, MessageSquare, Search, ShoppingCart, User } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.store'
import type { UserHeaderActionsProps } from '../types/props'

defineProps<UserHeaderActionsProps>()

const emit = defineEmits<{
	(e: 'open-search'): void
}>()

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const showSupportChat = computed(() => !authStore.isAdmin || authStore.canUseSupportChat)

const navLinks = [
	{ id: 'home', label: 'Home', to: '/inventory' },
	{ id: 'shop', label: 'Shop', to: '/inventory?view=categories' },
	{ id: 'about', label: 'About', to: '/profile-setting' },
	{ id: 'contact', label: 'Contact', to: '/contact' },
]

function isLinkActive(id: string): boolean {
	if (id === 'home') return route.path === '/inventory' && !route.query.view
	if (id === 'shop') return route.path === '/inventory' && route.query.view === 'categories'
	if (id === 'about') return route.path === '/profile-setting'
	if (id === 'contact') return route.path === '/contact'
	return false
}

const displayName = computed(() =>
	authStore.user?.firstName || authStore.user?.email?.split('@')[0] || 'Account',
)

function navigateTo(path: string) {
	void router.push(path)
}
</script>

<template>
	<div class="flex items-center gap-3 md:gap-5 ml-auto shrink-0">
		<!-- Desktop navigation links -->
		<nav aria-label="Main navigation" class="hidden md:flex items-center gap-5">
			<button v-for="link in navLinks" :key="link.id" type="button" @click="navigateTo(link.to)" :class="[
				'relative py-1.5 text-base font-medium whitespace-nowrap transition-colors cursor-pointer touch-manipulation',
				isLinkActive(link.id)
					? 'text-white font-semibold'
					: 'text-white/80 hover:text-white',
			]">
				{{ link.label }}
				<span v-if="isLinkActive(link.id)"
					class="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-white" aria-hidden="true" />
			</button>
		</nav>

		<!-- Action icons -->
		<div class="flex items-center gap-2 sm:gap-3">
			<!-- Mobile search trigger -->
			<button type="button" aria-label="Open product search"
				class="lg:hidden text-white hover:opacity-85 transition p-1.5 hover:bg-white/10 rounded-lg touch-manipulation cursor-pointer"
				@click="emit('open-search')">
				<Search aria-hidden="true" class="w-6 h-6" />
			</button>

			<!-- Wishlist / Favourite -->
			<button type="button" aria-label="Wishlist"
				class="hidden sm:inline-flex relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation cursor-pointer"
				@click="navigateTo('/favourite')">
				<Heart aria-hidden="true" class="w-6 h-6" />
			</button>

			<!-- Cart -->
			<button type="button" aria-label="Shopping Cart"
				class="relative text-white p-1.5 hover:bg-white/10 rounded-md transition-transform active:scale-95 touch-manipulation cursor-pointer"
				@click="navigateTo('/add-to-cart')">
				<ShoppingCart aria-hidden="true" class="w-6 h-6" />
				<span
					class="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center bg-rose-600 text-white text-base leading-none rounded-full font-semibold shadow-sm">
					{{ cartCount }}
				</span>
			</button>

			<!-- Support Chat -->
			<button v-if="showSupportChat" type="button" aria-label="Support Chat"
				class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation cursor-pointer"
				@click="navigateTo('/chart')">
				<MessageSquare aria-hidden="true" class="w-6 h-6" />
			</button>

			<!-- Orders & Notifications -->
			<button type="button" aria-label="Orders & Notifications"
				class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation cursor-pointer"
				@click="navigateTo('/orders')">
				<Bell aria-hidden="true" class="w-6 h-6" />
			</button>
		</div>

		<!-- Divider -->
		<span class="hidden md:block h-6 w-px bg-white/25 shrink-0" aria-hidden="true" />

		<!-- Sign in / Account pill -->
		<button v-if="!authStore.isLoggedIn" type="button" @click="navigateTo('/register')"
			class="hidden md:inline-flex items-center justify-center rounded-full bg-white px-5 py-1.5 text-base font-semibold text-brand-green shadow-sm transition-colors hover:bg-green-50 cursor-pointer whitespace-nowrap touch-manipulation">
			Sign in
		</button>
		<button v-else type="button" @click="navigateTo('/profile')"
			class="hidden md:inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-base font-semibold text-white transition-colors hover:bg-white/25 cursor-pointer whitespace-nowrap touch-manipulation">
			<img v-if="authStore.userAvatar || authStore.user?.avatar"
				:src="(authStore.userAvatar || authStore.user?.avatar) as string" :alt="displayName"
				class="h-6 w-6 rounded-full object-cover" />
			<User v-else aria-hidden="true" class="w-5 h-5" />
			<span class="max-w-28 truncate">{{ displayName }}</span>
		</button>
	</div>
</template>
