<script setup lang="ts">
import { ref, computed, provide, onMounted, watch } from 'vue'
import { ArrowLeft, Share2, ShoppingCart, Bell, Search, MessageSquare } from 'lucide-vue-next'
import {
  IonContent,
  IonRefresher,
  IonRefresherContent,
  type RefresherCustomEvent,
} from '@ionic/vue'
import { storeToRefs } from 'pinia'
import { useCartStore } from '../stores/cartStore.ts'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth.store.ts'
import { useI18n } from 'vue-i18n'
import { useLanguageStore } from '../stores/language.store'
import { useProductStore } from '../stores/product.store.ts'
import ShareModal from '../components/ShareModal.vue'

const router = useRouter()
const route = useRoute()
const searchQuery = ref('')
const searchModal = ref<HTMLDialogElement | null>(null)
const { t, locale } = useI18n()
const languageStore = useLanguageStore()
const productStore = useProductStore()

const cartStore = useCartStore()
const { count } = storeToRefs(cartStore)
const authStore = useAuthStore()
const { productResponse } = storeToRefs(productStore)

const isViewportLocked = computed(() => !!route.meta.lockViewport)
const isProductDetail = computed(() => !!route.meta.isProductDetail)

const userRefreshKey = ref(0)

const handleRefresh = async (event: CustomEvent | RefresherCustomEvent) => {
	try {
		const userId = authStore.userId || authStore.user?.id || (authStore.user as any)?.userId
		if (userId) {
			await cartStore.fetchCart(userId)
		}
		userRefreshKey.value++
		await new Promise((r) => setTimeout(r, 400))
	} catch (e) {
		console.warn('User refresh failed', e)
	} finally {
		const target = (event as any).target
		if (target && typeof target.complete === 'function') {
			target.complete()
		}
	}
}

onMounted(async () => {
	const userId = authStore.userId || authStore.user?.id || (authStore.user as any)?.userId
	if (!userId) return
	cartStore.fetchCart(userId)
});

watch(
	() => authStore.userId || authStore.user?.id || (authStore.user as any)?.userId,
	(newId) => {
		if (newId) {
			cartStore.fetchCart(newId)
		}
	}
)

const openModal = () => {
	searchModal.value?.showModal()
}

provide('searchQuery', searchQuery)

const activeNav = computed(() => {
	if (route.path.startsWith('/inventory') || route.path === '/') return 'home'
	if (route.path.startsWith('/orders')) return 'orders'
	if (route.path.startsWith('/prices')) return 'scan'
	if (route.path.startsWith('/ai')) return 'ai'
	if (route.path.startsWith('/profile')) return 'me'
	return 'home'
})

const navItems = computed(() => [
	{ id: 'home', label: t('nav.home'), path: '/inventory' },
	{ id: 'orders', label: t('nav.orders'), path: '/orders' },
	{ id: 'scan', label: '', isCenter: true, path: '/prices' },
	{ id: 'ai', label: t('nav.ai'), path: '/ai' },
	{ id: 'me', label: t('nav.me'), path: '/profile' },
])

const navigateTo = (path: string) => {
	router.push(path)
}

// Only hide bottom nav on product-detail and chart — keep it visible on AI
const showBottomNav = computed(() => {
	const hiddenRoutes = ['product-detail', 'chart', 'add-to-cart', 'checkout', 'aba', 'paywatchout']
	const name = String(route.name || '')
	const path = String(route.path || '')
	if (hiddenRoutes.includes(name)) return false
	if (path.includes('add-to-cart') || path.includes('checkout') || path.includes('aba')) return false
	return true
})

// Show the normal top header (with search/cart/bell) unless on product-detail
const showMainHeader = computed(() => {
	return route.name !== 'product-detail'
})

const selectedProductForShare = ref<any>(null)
const isShareOpen = ref(false)
const currentProduct = computed(() => productResponse.value)

const userProductShareUrl = computed(() => {
	const id = selectedProductForShare.value?.id || (route.params.id as string)
	if (!id) return window.location.href
	return `${window.location.origin}/product-detail/${id}`
})

const userProductShareTitle = computed(() => {
	const anyProduct = selectedProductForShare.value || currentProduct.value
	return anyProduct?.name || anyProduct?.productName || 'Check out this product!'
})

const userProductShareDesc = computed(() => {
	const price = selectedProductForShare.value?.salePrice
	return price ? `Only $${price}` : ''
})

function openShareDialog(product: any) {
	selectedProductForShare.value = product
	isShareOpen.value = true
}

function closeShareDialog() {
	isShareOpen.value = false
}

let debounceTimer: ReturnType<typeof setTimeout>

const onSearchInput = () => {
	clearTimeout(debounceTimer)
	debounceTimer = setTimeout(() => {
		navigateToSearch(searchQuery.value)
	}, 300)
}

const handleSearchSubmit = () => {
	clearTimeout(debounceTimer)
	navigateToSearch(searchQuery.value)
}

const navigateToSearch = (search: string) => {
	const keyword = search.trim()
	if (!keyword) return
	searchModal.value?.close()
	router.push({ name: 'search', query: { search: keyword } })
}

</script>

<template>
	<div class="h-screen w-full bg-slate-50/50 flex flex-col font-sans subpixel-antialiased overflow-hidden">
		<div class="fixed top-0 left-0 right-0 z-50 bg-color px-4 py-3.5 md:px-8 shadow-md shadow-emerald-900/5">
			<!-- Normal header: inventory/orders/prices/ai/profile/me pages -->
			<div v-if="showMainHeader" class="max-w-7xl mx-auto flex items-center gap-4">
				<div
					class="hidden lg:flex flex-1 items-center gap-2.5 max-w-[420px] bg-white/10 backdrop-blur-md rounded-xl px-4 py-2 transition-all">
					<Search class="w-4 h-4 text-emerald-100 group-focus-within:text-slate-400 transition-colors" />
					<input aria-label="Search" v-model="searchQuery" type="text" :placeholder="t('header.searchPlaceholder')"
						@input="onSearchInput"
						class="flex-1 border-none outline-none text-sm text-white bg-transparent" />
				</div>
				<div class="flex items-center gap-4 ml-auto">
					<!-- Mobile search button — type=button prevents accidental form submit on Android -->
					<button type="button" class="lg:hidden text-white hover:opacity-85 transition p-1.5 hover:bg-white/10 rounded-lg touch-manipulation"
						@click="openModal">
						<Search class="w-6 h-6" />
					</button>
					<button type="button"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/add-to-cart')">
						<ShoppingCart class="w-6 h-6" />
						<span
							class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-rose-500 text-white text-[10px] rounded-full font-bold shadow-sm animate-pulse">
							{{ count }}
						</span>
					</button>
					<button type="button" aria-label="Support Chat"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/chart')">
						<MessageSquare class="w-6 h-6" />
					</button>
					<button type="button" aria-label="Orders & Notifications"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/orders')">
						<Bell class="w-6 h-6" />
					</button>
				</div>
			</div>
			<!-- Product detail header: back + share + cart -->
			<div v-else class="max-w-7xl mx-auto flex items-center gap-4">
				<button type="button" class="text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
					@click="router.back()">
					<ArrowLeft class="w-6 h-6" />
				</button>

				<div class="flex items-center gap-4 ml-auto">
					<button type="button" @click="openShareDialog(currentProduct)"
						class="text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation">
						<Share2 class="w-6 h-6" />
					</button>

					<button type="button"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/add-to-cart')">
						<ShoppingCart class="w-6 h-6" />
						<span
							class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-rose-500 text-white text-[10px] rounded-full font-bold shadow-sm animate-pulse">
							{{ count }}
						</span>
					</button>
				</div>
			</div>
		</div>

		<ion-content
			class="flex-1 w-full"
			:scroll-y="!isViewportLocked"
			style="--background: transparent;"
		>
			<ion-refresher slot="fixed" :disabled="isViewportLocked" @ionRefresh="handleRefresh($event)">
				<ion-refresher-content></ion-refresher-content>
			</ion-refresher>

			<main class="relative flex flex-col w-full min-h-0 flex-1" :class="[
				isViewportLocked
					? 'h-[calc(100dvh-68px-64px)] overflow-hidden mt-[68px] mb-[64px]'
					: 'min-h-0 pt-17 pb-20'
			]">
				<div class="w-full max-w-7xl mx-auto px-1 flex flex-col flex-1 min-h-0"
					:class="[isViewportLocked ? 'h-full' : '']">
					<router-view v-slot="{ Component }">
						<transition name="page-fade" appear>
							<component :is="Component" :key="userRefreshKey"
								:class="[isViewportLocked ? 'w-full h-full flex flex-col min-h-0' : 'w-full h-auto']" />
						</transition>
					</router-view>
				</div>
			</main>
		</ion-content>

		<!-- Navigation Panel Dock -->
		<nav v-if="showBottomNav"
			class="bg-white/95 backdrop-blur-xl flex py-2.5 fixed bottom-0 right-0 left-0 z-50 shadow-[0_-8px_30px_rgb(0,0,0,0.06)] justify-around items-end select-none"
			style="padding-bottom: max(env(safe-area-inset-bottom), 8px);">
			<button v-for="nav in navItems" :key="nav.id" type="button" @click="navigateTo(nav.path)" :class="[
				'flex-1 flex flex-col items-center justify-center transition-all duration-300 cursor-pointer group relative touch-manipulation',
				nav.isCenter ? '-translate-y-5' : 'gap-1.5 py-1'
			]">

				<span :class="[
					'flex items-center justify-center transition-all duration-300',
					nav.isCenter
						? 'w-13 h-13 rounded-full bg-green-700 text-white active:scale-95 shadow-md shadow-green-700/30'
						: 'w-6 h-6',
					activeNav === nav.id
						? nav.isCenter ? 'text-white' : 'text-emerald-600'
						: nav.isCenter ? 'text-white' : 'text-slate-400'
				]">
					<!-- Safe native SVG rendering instead of vulnerable v-html -->
					<svg v-if="nav.id === 'home'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
					<svg v-else-if="nav.id === 'orders'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
					<svg v-else-if="nav.id === 'scan'" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5a1 1 0 0 1 1-1h3"/><path d="M20 8V5a1 1 0 0 0-1-1h-3"/><path d="M4 16v3a1 1 0 0 0 1 1h3"/><path d="M20 16v3a1 1 0 0 1-1 1h-3"/><path d="M6 12h12"/></svg>
					<svg v-else-if="nav.id === 'ai'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.287 1.288L3 12l5.8 1.9a2 2 0 0 1 1.288 1.287L12 21l1.9-5.8a2 2 0 0 1 1.287-1.288L21 12l-5.8-1.9a2 2 0 0 1-1.288-1.287Z"/></svg>
					<svg v-else-if="nav.id === 'me'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
				</span>

				<span :class="[
					'text-[10px] font-bold tracking-wide transition-all duration-500 ease-out',
					nav.isCenter ? 'text-emerald-600 mt-1' : '',
					activeNav === nav.id ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600'
				]">
					{{ nav.label }}
				</span>

				<span v-if="activeNav === nav.id && !nav.isCenter"
					class="absolute -bottom-1 w-1 h-1 rounded-full bg-emerald-500 shadow-sm shadow-emerald-400 animate-scale-up" />
			</button>
		</nav>
	</div>

	<!-- Mobile Search Modal — placed outside main wrapper so dialog API works correctly -->
	<dialog ref="searchModal" class="modal modal-top sm:modal-middle">
		<div class="modal-box w-full md:w-2xl relative bg-white text-slate-800">
			<form @submit.prevent="handleSearchSubmit">
				<div class="relative w-full">
					<Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
					<input aria-label="Search" type="search" enterkeyhint="search" :placeholder="t('header.searchPlaceholder')" @input="onSearchInput"
						v-model="searchQuery"
						class="w-full pl-10 pr-10 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-300 bg-transparent text-slate-800" />
					<button type="button" aria-label="Close" @click="searchModal?.close()" class="btn btn-sm btn-circle btn-ghost absolute right-0 top-1/2 -translate-y-1/2 touch-manipulation">✕</button>
				</div>
			</form>
		</div>
	</dialog>

	<!-- Product Share Modal -->
	<ShareModal
		:open="isShareOpen"
		:title="userProductShareTitle"
		:url="userProductShareUrl"
		:description="userProductShareDesc"
		@close="closeShareDialog"
	/>
</template>

<style>
.page-fade-enter-active {
	transition: opacity 0.65s cubic-bezier(0.215, 0.610, 0.355, 1.000), transform 0.65s cubic-bezier(0.175, 0.885, 0.320, 1.100);
}

.page-fade-leave-active {
	transition: opacity 0.4s cubic-bezier(0.25, 1, 0.5, 1), transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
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