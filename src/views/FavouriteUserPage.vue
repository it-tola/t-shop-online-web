<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { ShoppingCart, Check, CircleOff } from 'lucide-vue-next'
import *as AddFavourite from "../services/addFavouriteService"
import type { AddFavouriteResponse } from '../types/AddFavourite'
import { useRouter } from 'vue-router'
import { useCartStore } from '../stores/cartStore'
import { useAuthStore } from '../stores/auth.store'
import type { AddToCartRequest } from '../types/addToCart'
import Swal from 'sweetalert2'

const router = useRouter()
const authStore = useAuthStore()
const addedToCart = ref(new Set())
const userId = ref<string>("")
const cartStore = useCartStore()
const addFavouriteresponse = reactive<AddFavouriteResponse[]>([]);
const cartRequest = reactive<AddToCartRequest>({
	userId: "",
	productId: "",
	quantity: 0
})

const getResolvedUserId = () => {
	return authStore.userId || authStore.user?.id || (authStore.user as any)?.userId || ""
}

onMounted(() => {
	retrieveAddFavourite();
	userId.value = getResolvedUserId()
	if (userId.value) {
		cartStore.fetchCart(userId.value)
	}
})

async function addToCart(id: string) {
	const currentUserId = userId.value || getResolvedUserId()
	if (!currentUserId) {
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "warning",
			title: "Please log in to add items to your cart",
			timer: 3000,
			showConfirmButton: false,
		})
		return
	}
	userId.value = currentUserId

	try {
		addedToCart.value.add(id)
		const response = await cartStore.addToCart(id, 1, currentUserId)
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: response?.message || "Item added to cart",
			timer: 3000,
			showConfirmButton: false,
		})
		setTimeout(() => {
			addedToCart.value.delete(id)
		}, 1500)
	} catch (error: any) {
		addedToCart.value.delete(id)
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "error",
			title: error.message || "Failed to add to cart",
			timer: 3000,
			showConfirmButton: false,
		})
	}
}



// const saleProducts = computed( () =>
// 	productResponse.filter( p => p.salePrice != null )
// );

const retrieveAddFavourite = async () => {
	try {
		const response = await AddFavourite.viewFavouriteProduct(0, 10);

		addFavouriteresponse.splice(
			0,
			addFavouriteresponse.length,
			...response.content
		);

	} catch (error: any) {
		Swal.fire({
			icon: "error",
			title: "Error",
			text: error.response?.data?.message || "Something went wrong"
		});
	}
};
const wishlisted = ref<Set<string>>(new Set())
function toggleWishlist(id: string) {
	if (wishlisted.value.has(id)) wishlisted.value.delete(id)
	else wishlisted.value.add(id)
}

function goToProductDetail(product: AddFavouriteResponse) {
	router.push({
		name: 'product-detail',
		params: {
			id: product.id,
			name: product.productName,

		}
	})
}
</script>

<template>
	<!-- <div class="min-h-screen text-stone-900 font-sans"> -->
	<div class="mx-auto max-w-7xl lg:flex lg:gap-12">
		<main class="flex-1 mt-2 lg:mt-0 ">
			<div v-if="addFavouriteresponse.length === 0" class="rounded-lg p-10 text-center text-sm text-slate-500">
				<CircleOff aria-hidden="true" /> Your Favourite product is empty !!
			</div>
			<div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
				<article v-for="p in addFavouriteresponse" :key="p.id"
					class="bg-white rounded p-2 border border-gray-200 text-xs cursor-pointer group"
					@click="goToProductDetail(p)">
					<div class="flex flex-col h-full">
						<div class="space-y-1 grow">
							<div class="relative h-40 w-full rounded overflow-hidden bg-stone-100">
								<img decoding="async" fetchpriority="high" :src="p.thumbnail" :alt="p.productName"
									class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />

								<!-- Status / Sale badge -->
								<span v-if="p.availbleStock == 0"
									class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
									Sold out
								</span>
								<span v-else-if="!p.isActive"
									class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
									Sale
								</span>

								<button @click.stop="toggleWishlist(p.id)"
									:aria-label="wishlisted.has(p.id) ? 'Remove from wishlist' : 'Add to wishlist'"
									class="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white transition z-10">
									<svg aria-hidden="true" v-if="wishlisted.has(p.id)" class="h-3 w-3 text-stone-900" viewBox="0 0 24 24"
										fill="currentColor">
										<path
											d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
									</svg>
									<svg aria-hidden="true" v-else class="h-3 w-3 text-stone-700" viewBox="0 0 24 24" fill="none"
										stroke="currentColor" stroke-width="1.8">
										<path
											d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
									</svg>
								</button>
							</div>

							<!-- Category -->
							<div class="text-base font-semibold tracking-wide text-stone-500 uppercase truncate">
								{{ p.categoryName }}
							</div>

							<div class="flex items-center justify-between">
								<div class="truncate font-medium text-stone-900 text-sm">{{ p.productDescription }}
								</div>
								<span class="font-semibold text-blue-800 shrink-0 ml-1">${{ p.salePrice }}</span>
							</div>
						</div>

						<div class="mt-1">
							<button type="button" v-if="!p.isActive" @click.stop="addToCart(p.id)"
								class="w-full flex items-center justify-center gap-1 bg-color text-white text-[10px] font-semibold uppercase px-1 py-1 rounded hover:bg-emerald-700 transition-colors">
								<template v-if="addedToCart.has(p.id)">
									<Check :size="12" aria-hidden="true"/> Added
								</template>
								<template v-else>
									<ShoppingCart :size="12" aria-hidden="true" /> Add to cart
								</template>
							</button>
							<button type="button" aria-label="sold out" v-else disabled
								class="w-full flex items-center justify-center gap-1 bg-stone-200 text-stone-400 text-[10px] font-semibold uppercase px-1 py-1 rounded cursor-not-allowed">
								Sold out
							</button>
						</div>
					</div>
				</article>
			</div>

		</main>
	</div>
</template>

<style scoped>
.hide-scrollbar::-webkit-scrollbar {
	display: none;
}

.hide-scrollbar {
	-ms-overflow-style: none;
	scrollbar-width: none;
}
</style>
