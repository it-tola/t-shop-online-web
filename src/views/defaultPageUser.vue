<template>
	<div class="min-h-screen w-full bg-slate-50 flex flex-col font-sans">
		<div class="fixed top-0 left-0 right-0 z-50 bg-[#32b624] px-4 py-3 md:px-8 shadow-sm">
			<div class="max-w-7xl mx-auto flex items-center gap-4">

				<!-- Search Input (Desktop only) -->
				<div
					class="hidden lg:flex flex-1 items-center gap-2.5 max-w-[420px] bg-white/95 border border-emerald-500/20 rounded-xl px-4 py-2 shadow-inner">
					<Search class="w-4 h-4 text-slate-400" />
					<input v-model=" searchQuery " type="text" placeholder="Search by name or brand…"
						class="flex-1 border-none outline-none text-sm text-slate-800 bg-transparent placeholder:text-slate-400" />
				</div>

				<!-- Icons -->
				<div class="flex items-center gap-4 ml-auto">
					<!-- Search Icon (Mobile only) -->
					<button class="lg:hidden text-white hover:opacity-85 transition p-1.5 hover:bg-white/10 rounded-lg"
						@click=" openModal ">
						<Search class="w-6 h-6" />
					</button>

					<button class="relative text-white p-1.5 hover:bg-white/10 rounded-lg"
						@click=" navigateTo( '/add-to-cart' )">
						<ShoppingCart class="w-6 h-6" />
						<span
							class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-rose-500 text-white text-[10px] rounded-full font-medium">
							1
						</span>
					</button>

					<button class="relative text-white p-1.5 hover:bg-white/10 rounded-lg">
						<Bell class="w-6 h-6" />
						<span
							class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-rose-500 text-white text-[10px] rounded-full font-medium">
							1
						</span>
					</button>
				</div>

			</div>
		</div>

		<!-- Main Content Area -->
		<main class="flex-1 w-full max-w-7xl mx-auto pt-20 px-4 md:px-8">
			<router-view v-slot=" { Component } ">
				<transition name="fade" mode="out-in">
					<component :is=" Component " :key=" route.fullPath " />
				</transition>
			</router-view>
		</main>

		<nav
			class="bg-white/80 backdrop-blur-md border-t border-slate-100 flex py-2 fixed bottom-0 right-0 left-0 z-50 shadow-lg justify-around">
			<button v-for=" nav in navItems " :key=" nav.id " @click="navigateTo( nav.path )"
				class="flex-1 flex flex-col items-center gap-1 py-1 transition-all duration-200 hover:text-emerald-600 hover:cursor-pointer">
				<span :class=" [ 'w-6 h-6 flex items-center justify-center transition-colors duration-200',
					activeNav === nav.id ? 'text-emerald-600 scale-110' : 'text-slate-400'
				] " v-html=" nav.icon " />
				<span :class=" [ 'text-[10px] font-semibold tracking-wider transition-colors duration-200',
					activeNav === nav.id ? 'text-emerald-600 font-bold' : 'text-slate-400'
				] ">
					{{ nav.label }}
				</span>
				<span v-if=" activeNav === nav.id " class="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-0.5" />
			</button>
		</nav>
	</div>
	<dialog ref="searchModal" class="modal modal-top sm:modal-middle">
		<div class="modal-box w-full md:w-2xl relative">
			<form method="dialog">
				<div class="relative w-full">
					<Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

					<input type="text" placeholder="ស្វែងរកផលិតផល..."
						class="w-full pl-10 pr-10 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-500" />

					<button class="btn btn-sm btn-circle btn-ghost absolute right-0 top-1/2 -translate-y-1/2">
						✕
					</button>
				</div>
			</form>
		</div>
	</dialog>
</template>

<script setup lang="ts">
import { ref, computed, provide } from 'vue'
import { Bell, Search, ShoppingCart } from 'lucide-vue-next'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()
const searchQuery = ref( '' )
const searchModal = ref<HTMLDialogElement | null>( null )

const openModal = () =>
{
	searchModal.value?.showModal()
}
// Provide the search query to child components (e.g. UserInventory)
provide( 'searchQuery', searchQuery )

const activeNav = computed( () =>
{
	if ( route.path.startsWith( '/inventory' ) ) return 'inventory'
	if ( route.path.startsWith( '/orders' ) ) return 'orders'
	if ( route.path.startsWith( '/prices' ) ) return 'prices'
	if ( route.path.startsWith( '/user-suppliers' ) ) return 'Shipping'
	if ( route.path.startsWith( '/profile' ) ) return 'Me'
	return 'inventory'
} )

const navItems = [
	{ id: 'inventory', label: 'Inventory', icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`, path: '/inventory' },
	{ id: 'orders', label: 'Orders', icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>`, path: '/orders' },
	{ id: 'prices', label: 'Prices', icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>`, path: '/prices' },
	{ id: 'Shipping', label: 'Shipping', icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`, path: '/user-suppliers' },
	{ id: 'Me', label: 'Me', icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`, path: '/profile' },
]

const navigateTo = ( nav: string ) =>
{
	router.push( nav )
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.15s ease, transform 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
	opacity: 0;
	transform: translateY(4px);
}
</style>