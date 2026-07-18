<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { storeToRefs } from 'pinia';
import { useProductStore } from '../stores/product.store';
import { useRoute, useRouter } from 'vue-router';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core'
import Swal from 'sweetalert2';
import * as AddToCartService from "../services/addToCartService"
import type { AddToCartRequest } from '../types/addToCart'
import { useCartStore } from '../stores/cartStore.ts'
import type { AuthSession } from '../types/auth.ts'
const router = useRoute();
const router1 = useRouter();
const productStore = useProductStore();
const { productResponse } = storeToRefs( productStore );
const zoomScale = 2
const addedToCart = ref( new Set() )
const loadError = ref<string | null>( null )
const isLoading = ref( true )
const cartStore = useCartStore()
const activeImage = ref( -1 )
const imgStyle = reactive( {
	transform: 'scale(1)',
	transformOrigin: 'center center'
} )
const authSession: AuthSession = JSON.parse(
	sessionStorage.getItem( "auth_session" ) || "{}"
);
function handleMouseMove ( e: MouseEvent )
{
	const rect = ( e.currentTarget as HTMLElement ).getBoundingClientRect()
	const x = ( ( e.clientX - rect.left ) / rect.width ) * 100
	const y = ( ( e.clientY - rect.top ) / rect.height ) * 100

	imgStyle.transformOrigin = `${ x }% ${ y }%`
	imgStyle.transform = `scale(${ zoomScale })`
}

function resetZoom ()
{
	imgStyle.transform = 'scale(1)'
	imgStyle.transformOrigin = 'center center'
}
interface ColorOption
{
	name: string
	hex: string
}

onMounted( async () =>
{
	await productStore.filterProduct( router.params.id as string );
	await productStore.fetchProductByCategoryId( productResponse.value[ activeThumbnail.value ]?.categoryId );
	console.log( "CateProductResonse", productStore.productResponse );
} )

const rating = 4.8
const reviewCount = 132
const price = 1250

const colors: ColorOption[] = [
	{ name: 'Charcoal', hex: '#3a3a3a' },
	{ name: 'Stone', hex: '#9b9b9b' },
	{ name: 'Midnight', hex: '#1f2937' },
]
const selectedColor = ref( colors[ 0 ].name )

// const sizes = [ 'S', 'M', 'L', 'XL' ]
// const selectedSize = ref( 'M' )
async function addToCart ( id: string )
{
	try
	{
		addedToCart.value.add( id )
		const payload: AddToCartRequest = {
			userId: authSession.user?.id,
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
		await cartStore.fetchCart( authSession.user?.id )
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
const activeThumbnail = ref( 0 )
const isWishlisted = ref( false )
function toggleWishlist ()
{
	isWishlisted.value = !isWishlisted.value
}

const tabs = [ 'Detailed specs', 'Sustainability', 'Care instructions', 'Reviews (132)' ]
const activeTab = ref( tabs[ 0 ] )

const craftBullets = [
	'100% Grade-A Mongolian cashmere',
	'Italian silk lining, fully breathable',
	'Horn buttons, sustainably sourced',
	'Hidden interior pocket',
]

const quantity = ref( 1 )
function increment ()
{
	if ( quantity.value >= productResponse.value[ activeThumbnail.value ].availableStock )
	{

		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "warning",
			title: `Maximum stock reached, You can only buy ${ productResponse.value[ activeThumbnail.value ].availableStock } items`,
			timer: 3000,
			showConfirmButton: false,
		} );
	} else
	{
		quantity.value += 1

	}

}
function decrement ()
{
	if ( quantity.value > 1 ) quantity.value -= 1
}

const isAdding = ref( false )
// async function addToCart ( id: string )
// {
// 	isAdding.value = true
// 	await new Promise( ( resolve ) => setTimeout( resolve, 600 ) )
// 	isAdding.value = false
// }

async function shareProduct ()
{
	const product = productResponse.value[ activeThumbnail.value ]

	if ( !product ) return

	const shareData = {
		title: product.name,
		text: `${ product.name }\nPrice: $${ product.salePrice }`,
		url: `${ import.meta.env.VITE_API_URL }/product/${ product.id }`
	}

	try
	{
		if ( Capacitor.isNativePlatform() )
		{
			// Android/iOS app
			await Share.share( {
				...shareData,
				dialogTitle: 'Share Product'
			} )
		} else if ( navigator.share )
		{
			// Mobile browser
			await navigator.share( shareData )
		} else
		{
			// Desktop fallback
			await navigator.clipboard.writeText( shareData.url )
			Swal.fire( {
				icon: 'success',
				title: 'Link copied!',
				toast: true,
				timer: 2000,
				position: 'top-end',
				showConfirmButton: false
			} )
		}
	} catch ( err )
	{
		console.log( 'Share cancelled', err )
	}
}
function goToProductDetail ( id: string )
{
	router1.push( { name: 'product-detail', params: { id } } )
}
const formattedPrice = computed( () =>
	new Intl.NumberFormat( 'en-US', { style: 'currency', currency: 'USD' } ).format( price )
)
</script>

<template>
	<!-- <div class="min-h-screen text-base-content"> -->
	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
		<div class="">
			<div class="p-thumb images relative aspect-4/5 bg-neutral-200 rounded-lg overflow-hidden group"
				@mousemove=" handleMouseMove " @mouseleave=" resetZoom ">
				<img loading="lazy" :src=" activeImage === -1 ||
					!productResponse[ 0 ]?.productImages?.length
					? productResponse[ 0 ]?.thumbnail
					: productResponse[ 0 ]?.productImages[ activeImage ]?.url
					" class="absolute inset-0 h-full w-full object-cover" :style=" imgStyle " />

				<span v-if=" productResponse[ 0 ]?.availableStock === 0 "
					class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
					Sold out
				</span>
				<span v-else-if=" productResponse[ 0 ]?.availableStock > 0 && productResponse[ 0 ]?.salePrice "
					class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
					Sale
				</span>
			</div>
			<div class="flex gap-2 mt-4 overflow-x-auto pr-1">
				<button @click="activeImage = -1" class="w-10 h-10 rounded-md overflow-hidden border-2"
					:class=" activeImage === -1 ? 'border-primary' : 'border-transparent' ">
					<img loading="lazy" :src=" productResponse[ 0 ]?.thumbnail " class="w-full h-full object-cover">
				</button>

				<!-- Additional product images -->
				<button v-for=" ( image, index ) in productResponse[ 0 ]?.productImages " :key=" image.id "
					@click=" activeImage = index" class="w-10 h-10 rounded-md overflow-hidden border-2"
					:class=" activeImage === index ? 'border-primary' : 'border-transparent' ">
					<img loading="lazy" :src=" image.url " class="w-full h-full object-cover">
				</button>
			</div>
		</div>

		<div>
			<h1 class="text-2xl font-semibold">{{ productResponse[ activeThumbnail ]?.name }}</h1>
			<div class="flex items-center gap-2 mt-2">
				<div class="rating rating-sm">
					<input v-for=" n in 5 " :key=" n " type="radio" name="rating" class="mask mask-star-2 bg-amber-400"
						:checked=" n <= Math.round( rating ) " disabled />
				</div>
				<span class="text-xs text-neutral-500">{{ rating }} ({{ reviewCount }})</span>
			</div>
			<p class="text-2xl font-medium mt-4">${{ productResponse[ activeThumbnail ]?.salePrice }}</p>
			<!-- Color -->
			<div class="mt-6">
				<p class="text-sm font-medium mb-2">Color: <span class="text-neutral-500">{{ selectedColor
						}}</span></p>
				<div class="flex gap-3">
					<button v-for=" color in productResponse[ activeThumbnail ]?.colourDto " :key=" color.id "
						:aria-label=" color.name " @click="selectedColor = color.name"
						class="h-7 w-7 rounded-full border-2 transition"
						:class=" selectedColor === color.name ? 'border-primary' : 'border-secondary' "
						:style=" { backgroundColor: color.name } ">
					</button>
				</div>
			</div>

			<!-- Size -->
			<!-- <div class="mt-6">
					<div class="flex items-center justify-between mb-2">
						<p class="text-sm font-medium">Select size</p>
						<a href="#" class="text-xs link link-primary">Size guide</a>
					</div>
					<div class="flex gap-2">
						<button v-for=" s in sizes " :key=" s " @click="selectedSize = s" class="btn btn-sm w-12"
							:class=" selectedSize === s ? 'btn-primary' : 'btn-outline' ">
							{{ s }}
						</button>
					</div>
				</div> -->

			<!-- Quantity + Add to cart -->
			<div class="flex items-center gap-3 mt-6">
				<div class="join">
					<button class="btn btn-sm join-item" @click=" decrement " aria-label="Decrease quantity">-</button>
					<span class="btn btn-sm join-item btn-disabled w-10 pointer-events-none">{{ quantity
					}}</span>
					<button class="btn btn-sm join-item" @click=" increment " aria-label="Increase quantity">+</button>
				</div>
				<button class="btn btn-primary flex-1" :class=" { loading: isAdding } "
					@click.stop="addToCart( productResponse[ activeThumbnail ]?.id )">
					{{ isAdding ? '' : 'Add to cart' }}
				</button>
			</div>

			<!-- Wishlist + share -->
			<div class="flex gap-3 mt-3">
				<button class="btn btn-outline btn-sm flex-1" @click=" toggleWishlist ">
					<svg class="h-4 w-4" :fill=" isWishlisted ? 'currentColor' : 'none' " viewBox="0 0 24 24"
						stroke="currentColor" stroke-width="1.8">
						<path
							d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
					</svg>
					{{ isWishlisted ? 'Wishlisted' : 'Wishlist' }}
				</button>
				<button class="btn btn-outline btn-sm flex-1" @click=" shareProduct ">
					Share
				</button>
			</div>

			<div class="text-xs text-neutral-500 mt-4 space-y-1 bg-gray-100">
				<p class="text-sm text-neutral-500 leading-relaxed mt-3">{{
					productResponse[ activeThumbnail ]?.description }}</p>
			</div>
		</div>
	</div>

	<!-- Tabs section -->
	<div class="mt-16">
		<div class="tabs tabs-bordered">
			<a v-for=" tab in tabs " :key=" tab " class="tab" :class=" { 'tab-active font-medium': activeTab === tab } "
				@click="activeTab = tab">
				{{ tab }}
			</a>
		</div>

		<div v-if=" activeTab === 'Detailed specs' " class="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8 items-center">
			<div>
				<h2 class="text-lg font-semibold mb-2">Mastering the elements</h2>
				<p class="text-sm text-neutral-500 leading-relaxed mb-4">
					The Aether Cashmere overcoat is engineered for the discerning traveler. Its unique weaving
					technique provides natural wind resistance while maintaining the breathable properties of
					100% pure wool fibers.
				</p>
				<ul class="text-sm space-y-2">
					<li v-for=" bullet in craftBullets " :key=" bullet " class="flex gap-2">
						<span class="text-primary">•</span>
						<span>{{ bullet }}</span>
					</li>
				</ul>
			</div>
			<div class="aspect-square bg-neutral-900 rounded-lg"></div>
		</div>

		<div v-else class="py-8 text-sm text-neutral-500">
			Content for "{{ activeTab }}" goes here.
		</div>
	</div>

	<!-- Complete the look -->
	<div class="mt-16">
		<div class="flex items-center justify-between mb-4">
			<div>
				<h2 class="text-lg font-semibold">Complete the look</h2>
				<p class="text-sm text-neutral-500">Pieces that perfectly complement the Aether silhouette</p>
			</div>
			<div class="join">
				<button class="btn btn-sm btn-outline join-item" aria-label="Previous">‹</button>
				<button class="btn btn-sm btn-outline join-item" aria-label="Next">›</button>
			</div>
		</div>
		<div v-if=" loadError "
			class="mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
			<span>{{ loadError }}</span>
			<button type="button" class="font-medium underline"
				@click=" productStore.fetchProductByCategoryId( productResponse[ activeThumbnail ]?.categoryId )">Retry</button>
		</div>
		<div v-if=" isLoading " class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
			<div v-for=" n in 8 " :key=" n " class="animate-pulse rounded border border-gray-200 bg-white p-2">
				<div class="aspect-4/3 w-full rounded bg-stone-200" />
				<div class="mt-2 h-3 w-1/2 rounded bg-stone-200" />
				<div class="mt-2 h-4 w-3/4 rounded bg-stone-200" />
			</div>
		</div>
		<div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
			<article v-for=" p in productStore.productResponse " :key=" p.id " @click="goToProductDetail( p.id )"
				class="bg-white rounded shadow p-2 border border-gray-200 text-xs cursor-pointer group">
				<div class="flex flex-col h-full">
					<div class="space-y-1 grow">
						<div class="relative aspect-4/3 w-full rounded overflow-hidden bg-stone-100">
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

							<!-- <button type="button"
								:aria-label=" wishlisted.has( p.id ) ? 'Remove from wishlist' : 'Add to wishlist' "
								:aria-pressed=" wishlisted.has( p.id ) "
								class="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white transition z-10">
								<Heart :size=" 12 " :fill=" wishlisted.has( p.id ) ? 'currentColor' : 'none' "
									class="text-stone-900" />
							</button> -->
						</div>

						<p class="text-[10px] font-semibold tracking-wide text-stone-500 uppercase truncate">
							{{ p.categoryName }}
						</p>
						<div class="flex items-center justify-between gap-2">
							<p class="text-sm font-semibold text-stone-900 truncate">{{ p.name }}</p>
							<span class="font-semibold text-blue-800 shrink-0">${{ p.salePrice }}</span>
						</div>
					</div>

					<div class="mt-1">
						<button v-if=" p.isActive && p.availableStock > 0 " type="button"
							@click.stop="addToCart( p.id )"
							class="w-full flex items-center justify-center gap-1 bg-[#2cbe24] text-white text-[10px] font-semibold uppercase px-1 py-1 rounded hover:bg-emerald-700 transition-colors disabled:opacity-60"
							:disabled=" addedToCart.has( p.id ) ">
							<template v-if=" addedToCart.has( p.id ) ">
								<Check :size=" 12 " /> Added
							</template>
							<template v-else>
								<ShoppingCart :size=" 12 " /> Add to cart
							</template>
						</button>
						<button v-else type="button" disabled
							class="w-full flex items-center justify-center gap-1 bg-stone-200 text-stone-400 text-[10px] font-semibold uppercase px-1 py-1 rounded cursor-not-allowed">
							Sold out
						</button>
					</div>
				</div>
			</article>
		</div>
	</div>
	<!-- </div> -->
</template>

<style scoped>
.p-thumb {
	overflow: hidden;
}

.sp-pr-gallery__img {
	background-size: cover;
	background-position: center;
	transition: transform 0.4s ease;
}

.p-thumb:hover .sp-pr-gallery__img {
	transform: scale(1.2);
}
</style>