<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { ShoppingCart, Check } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { ProductResponse } from '../types/Product'
import { useCartStore } from '../stores/cartStore'
import { getAllProduct } from '../services/productService'
import type { AddToCartRequest } from '../types/addToCart'
import type { AddFavouriteRequest } from '@/types/AddFavourite'
import * as AddToCartService from "../services/addToCartService"
import * as AddFavouriteService from "../services/addFavouriteService"
import type { ErrorResponse } from '../types'
import type { CategoryResponse } from '../types/category'
import * as CategoryService from "../services/categoryService"
import Swal from 'sweetalert2'
const router = useRouter()
const addedToCart = ref( new Set() )
const productResponse = reactive<ProductResponse[]>( [] );
const userId = ref<string>( "" )
const categoryResponse = ref<CategoryResponse[]>( [] );
const cartStore = useCartStore()
const errorResponse = reactive<ErrorResponse>( {
	message: "",
	status: 0,
	error: null
} );
const favouriteRequest = reactive<AddFavouriteRequest>( {
	userId: "",
	productId: "",
} )
onMounted( async () =>
{
	await getCategory();
	const data = sessionStorage.getItem( "auth_session" )

	if ( data )
	{
		userId.value = JSON.parse( data ).user.id
		await cartStore.fetchCart( userId.value )
	}
} )

const getCategory = async () =>
{
	try
	{
		const response = await CategoryService.getCategory();
		categoryResponse.value = response.data;
	} catch ( errorResponse: any )
	{
		console.log( errorResponse.message )
	}
}

async function addToCart ( id: string )
{
	try
	{
		addedToCart.value.add( id )
		const payload: AddToCartRequest = {
			userId: userId.value,
			productId: id,
			quantity: 1
		}

		const response = await AddToCartService.AddToCart( payload )
		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "success",
			title: response.message,
			timer: 3000,
			showConfirmButton: false,
		} )
		await cartStore.fetchCart( userId.value )
		setTimeout( () =>
		{
			addedToCart.value.delete( id )
		}, 1500 )

	} catch ( error: any )
	{
		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "error",
			title: error.message,
			timer: 3000,
			showConfirmButton: false,
		} );
	}
}
async function handleAddFavourite ( id: string )
{
	try
	{
		favouriteRequest.userId = userId.value
		favouriteRequest.productId = id

		const isFav = wishlisted.value.has( id )

		// optimistic UI update
		if ( isFav )
		{
			wishlisted.value.delete( id )
		} else
		{
			wishlisted.value.add( id )
		}

		const response = await AddFavouriteService.addFavourite( favouriteRequest )
		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "success",
			title: response.message,
			timer: 3000,
			showConfirmButton: false,
		} )

	} catch ( error: any )
	{
		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "error",
			title: error.message,
			timer: 3000,
			showConfirmButton: false,
		} )
	}
}
onMounted( async () =>
{
	await getAllProducts()
}
)

const saleProducts = computed( () =>
	productResponse.filter( p => p.salePrice != null )
);

const getAllProducts = async () =>
{
	try
	{
		const response = await getAllProduct();
		productResponse.splice( 0, productResponse.length, ...response.data );
	} catch ( error: any )
	{
		console.log( error.message )
	}
}
const selectedCategories = ref<string[]>( [ 'Accessories' ] )

function toggleCategory ( id: string )
{
	const idx = selectedCategories.value.indexOf( id )
	if ( idx === -1 ) selectedCategories.value.push( id )
	else selectedCategories.value.splice( idx, 1 )
}

const priceMax = ref( 1000 )

const colorPalette = [
	{ name: 'Black', hex: '#1a1a1a' },
	{ name: 'Charcoal', hex: '#6b6b6b' },
	{ name: 'Ivory', hex: '#f4f1ea' },
	{ name: 'Navy', hex: '#2c4a7c' },
	{ name: 'Tan', hex: '#a9794f' },
]
const selectedColor = ref<string | null>( 'Navy' )

const wishlisted = ref<Set<string>>( new Set() )
function toggleWishlist ( id: string )
{
	if ( wishlisted.value.has( id ) ) wishlisted.value.delete( id )
	else wishlisted.value.add( id )
}

function clearFilters ()
{
	selectedCategories.value = []
	priceMax.value = 1000
	selectedColor.value = null
}
function goToProductDetail ( id: string )
{
	router.push( {
		name: 'product-detail',
		params: {
			id,
		}
	} )
}
</script>

<template>
	<div class="mx-auto max-w-7xl  lg:flex lg:gap-12">
		<aside class="w-full lg:w-64 shrink-0 space-y-10 hidden sm:block">
			<div>
				<h3 class="text-xs font-semibold tracking-widest text-stone-500 uppercase mb-4">Categories</h3>
				<ul class="space-y-3">
					<li v-for=" cat in categoryResponse " :key=" cat.id " class="flex items-center gap-3">
						<input :id=" `cat-${ cat.name }` " type="checkbox"
							class="h-4 w-4 rounded-sm border-stone-300 text-blue-700 focus:ring-blue-700"
							:checked=" selectedCategories.includes( cat.id ) " @change="toggleCategory( cat.id )" />
						<label :for=" `cat-${ cat.name }` " class="text-sm text-stone-700 cursor-pointer">{{ cat.name
						}}</label>
					</li>
				</ul>
			</div>

			<div>
				<h3 class="text-xs font-semibold tracking-widest text-stone-500 uppercase mb-4">Price range</h3>
				<input type="range" min="0" max="1000" step="10" v-model.number=" priceMax "
					class="w-full accent-blue-700" />
				<div class="flex justify-between text-xs text-stone-500 mt-2">
					<span>$0</span>
					<span>${{ priceMax >= 1000 ? '1,000+' : priceMax }}</span>
				</div>
			</div>

			<div>
				<h3 class="text-xs font-semibold tracking-widest text-stone-500 uppercase mb-4">Color palette</h3>
				<div class="flex gap-3">
					<button v-for=" c in colorPalette " :key=" c.name " :aria-label=" c.name "
						@click="selectedColor = selectedColor === c.name ? null : c.name"
						class="h-7 w-7 rounded-full border-2 transition"
						:class=" selectedColor === c.name ? 'border-blue-700' : 'border-transparent' "
						:style=" { backgroundColor: c.hex } " />
				</div>
			</div>

			<button @click=" clearFilters "
				class="w-full border border-stone-300 text-sm font-medium py-2.5 rounded-md hover:bg-stone-100 transition">
				Clear filters
			</button>
		</aside>

		<main class="flex-1 mt-10 lg:mt-0 ">
			<div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
				<article v-for=" p in saleProducts " :key=" p.id "
					class="bg-white rounded shadow p-2 border border-gray-200 text-xs cursor-pointer group"
					@click="goToProductDetail( p.id )">
					<div class="flex flex-col h-full">
						<div class="space-y-1 grow">

							<div class="relative h-30 w-full rounded overflow-hidden bg-stone-100">
								<img loading="lazy" :src=" p.thumbnail " :alt=" p.name "
									class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
								<span v-if=" p.availableStock <= 0 "
									class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
									Sold out
								</span>
								<span v-else
									class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
									Sale
								</span>

								<!-- Wishlist button -->
								<div @click.stop="handleAddFavourite( p.id )"
									:aria-label=" wishlisted.has( p.id ) ? 'Remove from wishlist' : 'Add to wishlist' "
									class="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white transition z-10">
									<svg v-if=" wishlisted.has( p.id ) " class="h-3 w-3 text-stone-900"
										viewBox="0 0 24 24" fill="currentColor">
										<path
											d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
									</svg>
									<svg v-else class="h-3 w-3 text-stone-700" viewBox="0 0 24 24" fill="none"
										stroke="currentColor" stroke-width="1.8">
										<path
											d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
									</svg>
								</div>
							</div>

							<!-- Category -->
							<div class="text-sm font-semibold tracking-wide text-stone-500 uppercase truncate">
								{{ p.name }}
							</div>

							<!-- Name + price -->
							<div class="flex items-center justify-between">
								<div class="text-[9px] font-semibold tracking-wide text-stone-500 uppercase truncate">
									{{ p.categoryName }}
								</div>
								<span class="font-semibold text-blue-800 shrink-0 ml-1">${{ p.salePrice }}</span>
							</div>
						</div>

						<!-- Add to cart -->
						<div class="mt-1">
							<button v-if=" p.isActive " @click.stop="addToCart( p.id )"
								class="w-full flex items-center justify-center gap-1 bg-[#2cbe24] text-white text-[10px] font-semibold uppercase px-1 py-1 rounded hover:bg-emerald-700 transition-colors">
								<template v-if=" addedToCart.has( p.id ) ">
									<Check :size=" 12 " /> Added
								</template>
								<template v-else>
									<ShoppingCart :size=" 12 " /> Add to cart
								</template>
							</button>
							<button v-else disabled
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
