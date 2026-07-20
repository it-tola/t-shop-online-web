<script setup lang="ts">
import { ref, computed, provide, onMounted } from 'vue'
import { Bell, Search, ShoppingCart } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { useCartStore } from '../stores/cartStore.ts'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth.store.ts'
import { useI18n } from 'vue-i18n'
import { useLanguageStore } from '../stores/language.store'
import logo from "../assets/LogoStore.png"

const router = useRouter()
const route = useRoute()
const searchQuery = ref( '' )
const searchModal = ref<HTMLDialogElement | null>( null )
const { t, locale } = useI18n()
const languageStore = useLanguageStore()

const cartStore = useCartStore()
const { count } = storeToRefs( cartStore )
const authStore = useAuthStore()

// Viewport layout tracking reactive attributes
const isViewportLocked = computed( () => !!route.meta.lockViewport )
const isProductDetail = computed( () => !!route.meta.isProductDetail )

onMounted( async () =>
{
	const userId = authStore.user?.id
	if ( !userId )
	{
		console.warn( "No userId yet — skipping cart fetch" )
		return
	}
	cartStore.fetchCart( userId )
} );

const openModal = () =>
{
	searchModal.value?.showModal()
}

provide( 'searchQuery', searchQuery )

const activeNav = computed( () =>
{
	if ( route.path.startsWith( '/inventory' ) ) return 'home'
	if ( route.path.startsWith( '/orders' ) ) return 'orders'
	if ( route.path.startsWith( '/prices' ) ) return 'prices'
	if ( route.path.startsWith( '/user-suppliers' ) ) return 'shipping'
	if ( route.path.startsWith( '/profile' ) ) return 'me'
	return 'home'
} )

const navItems = computed( () => [
	{ id: 'home', label: t( 'nav.home' ), icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`, path: '/inventory' },
	{ id: 'orders', label: t( 'nav.orders' ), icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>`, path: '/orders' },
	{ id: 'prices', label: t( 'nav.prices' ), icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>`, path: '/prices' },
	{ id: 'shipping', label: t( 'nav.shipping' ), icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`, path: '/user-suppliers' },
	{ id: 'me', label: t( 'nav.me' ), icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`, path: '/profile' },
] )

const navigateTo = ( nav: string ) =>
{
	router.push( nav )
}
</script>

<template>
	<div class="h-screen w-full bg-slate-50/50 flex flex-col font-sans subpixel-antialiased overflow-hidden">

		<!-- Fixed Header Layer -->
		<div class="fixed top-0 left-0 right-0 z-50 bg-[#32b624] px-4 py-3.5 md:px-8 shadow-md shadow-emerald-900/5">
			<div class="max-w-7xl mx-auto flex items-center gap-4">
				<div
					class="hidden lg:flex flex-1 items-center gap-2.5 max-w-[420px] bg-white/10 backdrop-blur-md rounded-xl px-4 py-2 transition-all">
					<Search class="w-4 h-4 text-emerald-100 group-focus-within:text-slate-400 transition-colors" />
					<input v-model=" searchQuery " type="text" :placeholder=" t( 'header.searchPlaceholder' ) "
						class="flex-1 border-none outline-none text-sm text-white bg-transparent" />
				</div>
				<div class="flex items-center gap-4 ml-auto">
					<button class="lg:hidden text-white hover:opacity-85 transition p-1.5 hover:bg-white/10 rounded-lg"
						@click=" openModal ">
						<Search class="w-6 h-6" />
					</button>
					<button
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95"
						@click="navigateTo( '/add-to-cart' )">
						<ShoppingCart class="w-6 h-6" />
						<span
							class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-rose-500 text-white text-[10px] rounded-full font-bold shadow-sm animate-pulse">
							{{ count }}
						</span>
					</button>
					<button
						class="relative text-white p-1.5 hover:bg-white/10 rounded-lg transition-transform active:scale-95">
						<Bell class="w-6 h-6" />
						<span
							class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-rose-500 text-white text-[10px] rounded-full font-bold shadow-sm">
							1
						</span>
					</button>
				</div>
			</div>
		</div>

		<!-- Content Frame Matrix Container -->
		<!-- Change main wrapper height calculations -->
		<main class="relative flex flex-col w-full min-h-0 flex-1" :class=" [
			isViewportLocked
				? 'h-[calc(100dvh-68px-64px)] overflow-hidden mt-[68px] mb-[64px]'
				: 'min-h-0 pt-17 pb-20 overflow-y-auto'
		] ">
			<div class="w-full max-w-7xl mx-auto px-1 flex flex-col flex-1 min-h-0"
				:class=" [ isViewportLocked ? 'h-full' : '' ] ">
				<router-view v-slot=" { Component } ">
					<transition name="page-fade" appear>
						<component :is=" Component "
							:class=" [ isViewportLocked ? 'w-full h-full flex flex-col min-h-0' : 'w-full h-auto' ] " />
					</transition>
				</router-view>
			</div>
		</main>

		<!-- Navigation Panel Dock -->
		<nav
			class="bg-white/75 backdrop-blur-xl flex py-2.5 fixed bottom-0 right-0 left-0 z-50 shadow-[0_-8px_30px_rgb(0,0,0,0.04)] justify-around">
			<button v-for=" nav in navItems " :key=" nav.id " @click="navigateTo( nav.path )"
				class="flex-1 flex flex-col items-center gap-1.5 py-1 transition-all duration-300 hover:cursor-pointer group relative">
				<span
					:class=" [ 'w-6 h-6 flex items-center justify-center transition-all duration-500 ease-out raw-svg-container', activeNav === nav.id ? 'text-emerald-600 scale-110' : 'text-slate-400 group-hover:text-slate-600' ] "
					v-html=" nav.icon " />
				<span
					:class=" [ 'text-[10px] font-bold tracking-wide transition-all duration-500 ease-out', activeNav === nav.id ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600' ] ">
					{{ nav.label }}
				</span>
				<span v-if=" activeNav === nav.id "
					class="absolute bottom-0 w-1 h-1 rounded-full bg-emerald-500 shadow-sm shadow-emerald-400 animate-scale-up" />
			</button>
		</nav>
	</div>

	<!-- Mobile Search Modal Layout -->
	<dialog ref="searchModal" class="modal modal-top sm:modal-middle">
		<div class="modal-box w-full md:w-2xl relative bg-white text-slate-800">
			<form method="dialog">
				<div class="relative w-full">
					<Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
					<input type="text" :placeholder=" t( 'header.searchPlaceholder' ) "
						class="w-full pl-10 pr-10 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-300 bg-transparent text-slate-800" />
					<button class="btn btn-sm btn-circle btn-ghost absolute right-0 top-1/2 -translate-y-1/2">✕</button>
				</div>
			</form>
		</div>
	</dialog>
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