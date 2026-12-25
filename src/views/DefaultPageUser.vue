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
import MotionTransition from '../components/MotionTransition.vue'
// @ts-ignore Vue single-file components are compiled by the Vue/Vite plugin.
import NavbarApp from '../utils/NavbarApp.vue'
import DesktopFooter from '@/utils/DesktopFooter.vue'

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

const navigateTo = (path: string) => {
	router.push(path)
}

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
					class="hidden lg:flex flex-1 items-center gap-2.5 max-w-105 bg-white/10 backdrop-blur-md rounded-md px-4 py-2 transition-all">
					<Search aria-hidden="true"
						class="w-4 h-4 text-green-100 group-focus-within:text-slate-400 transition-colors" />
					<input aria-label="Search" v-model="searchQuery" type="text"
						:placeholder="t('header.searchPlaceholder')" @input="onSearchInput"
						class="flex-1 border-none outline-none text-sm text-white bg-transparent" />
				</div>
				<div class="flex items-center gap-4 ml-auto">
					<!-- Mobile search button — type=button prevents accidental form submit on Android -->
					<button type="button"
						class="lg:hidden text-white hover:opacity-85 transition p-1.5 hover:bg-white/10 rounded-lg touch-manipulation"
						@click="openModal" aria-label="Open product search">
						<Search aria-hidden="true" class="w-6 h-6" />
					</button>
					<button type="button"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-md transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/add-to-cart')">
						<ShoppingCart aria-hidden="true" class="w-6 h-6" />
						<span
							class="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 flex items-center justify-center bg-rose-600 text-white text-[11px] rounded-full font-semibold shadow-sm">
							{{ count }}
						</span>
					</button>
					<button v-if="!authStore.isAdmin || authStore.canUseSupportChat" type="button"
						aria-label="Support Chat"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/chart')">
						<MessageSquare aria-hidden="true" class="w-6 h-6" />
					</button>
					<button type="button" aria-label="Orders & Notifications"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/orders')">
						<Bell aria-hidden="true" class="w-6 h-6" />
					</button>
				</div>
			</div>
			<!-- Product detail header: back + share + cart -->
			<div v-else class="max-w-7xl mx-auto flex items-center gap-4">
				<button type="button"
					class="text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
					@click="router.back()" aria-label="Go back">
					<ArrowLeft aria-hidden="true" class="w-6 h-6" />
				</button>

				<div class="flex items-center gap-4 ml-auto">
					<button type="button" @click="openShareDialog(currentProduct)"
						class="text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						aria-label="Share product">
						<Share2 aria-hidden="true" class="w-6 h-6" />
					</button>

					<button type="button"
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95 touch-manipulation"
						@click="navigateTo('/add-to-cart')">
						<ShoppingCart aria-hidden="true" class="w-6 h-6" />
						<span
							class="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 flex items-center justify-center bg-rose-600 text-white text-[11px] rounded-full font-semibold shadow-sm">
							{{ count }}
						</span>
					</button>
				</div>
			</div>
		</div>

		<ion-content class="flex-1 w-full" :scroll-y="!isViewportLocked" style="--background: transparent;">
			<ion-refresher slot="fixed" :disabled="isViewportLocked" @ionRefresh="handleRefresh($event)">
				<ion-refresher-content></ion-refresher-content>
			</ion-refresher>

			<div :class="[isViewportLocked ? 'h-full w-full flex flex-col' : 'min-h-full w-full flex flex-col']">
				<main class="relative flex flex-col w-full min-h-0 flex-1" :class="[
					isViewportLocked
						? 'h-[calc(100dvh-68px-64px)] overflow-hidden mt-17 mb-16'
						: 'pt-17 pb-20 md:pb-0'
				]">
					<div class="w-full max-w-7xl mx-auto px-1 md:px-8 flex flex-col flex-1 min-h-0"
						:class="[isViewportLocked ? 'h-full' : '']">
						<router-view v-slot="{ Component }">
							<MotionTransition appear>
								<component :is="Component" :key="userRefreshKey"
									:class="[isViewportLocked ? 'w-full h-full flex flex-col min-h-0' : 'w-full h-auto']" />
							</MotionTransition>
						</router-view>
					</div>
				</main>

				<!-- Desktop footer scrolls naturally after content -->
				<DesktopFooter v-if="!isViewportLocked" class="shrink-0" />
			</div>
		</ion-content>

		<!-- Mobile bottom navigation (unchanged) -->
		<NavbarApp />

	</div>

	<!-- Mobile Search Modal — placed outside main wrapper so dialog API works correctly -->
	<dialog ref="searchModal" class="modal modal-top sm:modal-middle">
		<div class="modal-box w-full md:w-2xl relative bg-white text-slate-800">
			<form @submit.prevent="handleSearchSubmit">
				<div class="relative w-full">
					<Search aria-hidden="true"
						class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
					<input aria-label="Search" type="search" enterkeyhint="search"
						:placeholder="t('header.searchPlaceholder')" @input="onSearchInput" v-model="searchQuery"
						class="w-full pl-10 pr-10 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-300 bg-transparent text-slate-800" />
					<button type="button" aria-label="Close" @click="searchModal?.close()"
						class="btn btn-sm btn-circle btn-ghost absolute right-0 top-1/2 -translate-y-1/2 touch-manipulation">✕</button>
				</div>
			</form>
		</div>
	</dialog>

	<!-- Product Share Modal -->
	<ShareModal :open="isShareOpen" :title="userProductShareTitle" :url="userProductShareUrl"
		:description="userProductShareDesc" @close="closeShareDialog" />
</template>

<style>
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
