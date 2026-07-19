<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick, reactive } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { Check, ShoppingCart } from 'lucide-vue-next'
import { Share } from '@capacitor/share'
import { Capacitor } from '@capacitor/core'
import Swal from 'sweetalert2'

import { useProductStore } from '../stores/product.store'
import { useCartStore } from '../stores/cartStore'
import * as AddToCartService from '../services/addToCartService'
import type { AddToCartRequest } from '../types/addToCart'
import type { AuthSession } from '../types/auth'

const route = useRoute()
const router = useRouter()
const productStore = useProductStore()
const cartStore = useCartStore()
const { productResponse } = storeToRefs( productStore )

const authSession: AuthSession = JSON.parse( sessionStorage.getItem( 'auth_session' ) || '{}' )

const isLoading = ref( true )
const loadError = ref<string | null>( null )
const activeThumbnail = ref( 0 )
const rating = 4.8
const reviewCount = 132

const currentProduct = computed( () => productResponse.value[ activeThumbnail.value ] )

async function loadProduct ()
{
	try
	{
		isLoading.value = true
		loadError.value = null
		await productStore.filterProduct( route.params.id as string )
		await productStore.fetchProductByCategoryId( currentProduct.value?.categoryId )
	} catch ( e: any )
	{
		loadError.value = e?.message ?? 'Failed to load recommendations'
	} finally
	{
		isLoading.value = false
	}
}

onMounted( loadProduct )

const activeImage = ref( 0 )
const galleryContainerRef = ref<HTMLElement | null>( null )
let isSyncingScroll = false
let scrollRaf: number | null = null

const allImages = computed( () =>
{
	if ( !currentProduct.value ) return []
	const gallery = currentProduct.value.productImages?.map( ( img: any ) => ( { id: img.id, url: img.url } ) ) ?? []
	return [ { id: 'thumbnail', url: currentProduct.value.thumbnail }, ...gallery ]
} )

function scrollToImage ( index: number )
{
	const container = galleryContainerRef.value
	if ( !container ) return
	isSyncingScroll = true
	activeImage.value = index
	container.scrollTo( { left: index * container.clientWidth, behavior: 'smooth' } )
	setTimeout( () => { isSyncingScroll = false }, 400 )
}

function goPrevImage ()
{
	if ( activeImage.value > 0 ) scrollToImage( activeImage.value - 1 )
}

function goNextImage ()
{
	if ( activeImage.value < allImages.value.length - 1 ) scrollToImage( activeImage.value + 1 )
}

function handleGalleryScroll ()
{
	if ( isSyncingScroll ) return
	const container = galleryContainerRef.value
	if ( !container ) return
	if ( scrollRaf ) cancelAnimationFrame( scrollRaf )
	scrollRaf = requestAnimationFrame( () =>
	{
		const index = Math.round( container.scrollLeft / container.clientWidth )
		if ( index !== activeImage.value ) activeImage.value = index
	} )
}

watch( currentProduct, () =>
{
	activeImage.value = 0
	quantity.value = 1
	selectedColorId.value = null
	nextTick( () =>
	{
		galleryContainerRef.value?.scrollTo( { left: 0 } )
	} )
} )

const isFullscreenOpen = ref( false )
const fullscreenIndex = ref( 0 )
const fullscreenScale = ref( 1 )
const fullscreenTranslate = reactive( { x: 0, y: 0 } )

const fullscreenImages = computed( () => allImages.value.map( ( img ) => img.url ) )

function resetFullscreenTransform ()
{
	fullscreenScale.value = 1
	fullscreenTranslate.x = 0
	fullscreenTranslate.y = 0
}

function openFullscreen ()
{
	fullscreenIndex.value = activeImage.value
	resetFullscreenTransform()
	isFullscreenOpen.value = true
	document.body.style.overflow = 'hidden'
}

function closeFullscreen ()
{
	isFullscreenOpen.value = false
	document.body.style.overflow = ''
	scrollToImage( fullscreenIndex.value )
}

function nextFullscreenImage ()
{
	resetFullscreenTransform()
	fullscreenIndex.value = ( fullscreenIndex.value + 1 ) % fullscreenImages.value.length
}

function prevFullscreenImage ()
{
	resetFullscreenTransform()
	fullscreenIndex.value =
		( fullscreenIndex.value - 1 + fullscreenImages.value.length ) % fullscreenImages.value.length
}

function toggleDoubleTapZoom ()
{
	if ( fullscreenScale.value > 1 )
	{
		resetFullscreenTransform()
	} else
	{
		fullscreenScale.value = 2.5
	}
}

function handleWheelZoom ( e: WheelEvent )
{
	const delta = e.deltaY > 0 ? -0.15 : 0.15
	fullscreenScale.value = Math.min( 4, Math.max( 1, fullscreenScale.value + delta ) )
	if ( fullscreenScale.value === 1 )
	{
		fullscreenTranslate.x = 0
		fullscreenTranslate.y = 0
	}
}

const touchState = reactive( {
	startX: 0,
	startY: 0,
	startDistance: 0,
	startScale: 1,
	pinching: false,
	panning: false,
	panStartX: 0,
	panStartY: 0
} )

function getTouchDistance ( touches: TouchList )
{
	const [ a, b ] = [ touches[ 0 ], touches[ 1 ] ]
	return Math.hypot( a.clientX - b.clientX, a.clientY - b.clientY )
}

function handleTouchStart ( e: TouchEvent )
{
	if ( e.touches.length === 2 )
	{
		touchState.pinching = true
		touchState.startDistance = getTouchDistance( e.touches )
		touchState.startScale = fullscreenScale.value
	} else if ( e.touches.length === 1 )
	{
		touchState.startX = e.touches[ 0 ].clientX
		touchState.startY = e.touches[ 0 ].clientY
		if ( fullscreenScale.value > 1 )
		{
			touchState.panning = true
			touchState.panStartX = fullscreenTranslate.x
			touchState.panStartY = fullscreenTranslate.y
		}
	}
}

function handleTouchMove ( e: TouchEvent )
{
	if ( touchState.pinching && e.touches.length === 2 )
	{
		const ratio = getTouchDistance( e.touches ) / touchState.startDistance
		fullscreenScale.value = Math.min( 4, Math.max( 1, touchState.startScale * ratio ) )
	} else if ( touchState.panning && e.touches.length === 1 )
	{
		const dx = e.touches[ 0 ].clientX - touchState.startX
		const dy = e.touches[ 0 ].clientY - touchState.startY
		fullscreenTranslate.x = touchState.panStartX + dx / fullscreenScale.value
		fullscreenTranslate.y = touchState.panStartY + dy / fullscreenScale.value
	}
}

function handleTouchEnd ( e: TouchEvent )
{
	if ( fullscreenScale.value === 1 && !touchState.pinching && e.changedTouches.length )
	{
		const dy = e.changedTouches[ 0 ].clientY - touchState.startY
		const dx = e.changedTouches[ 0 ].clientX - touchState.startX
		if ( Math.abs( dy ) > 100 && Math.abs( dy ) > Math.abs( dx ) )
		{
			closeFullscreen()
		} else if ( Math.abs( dx ) > 80 && Math.abs( dx ) > Math.abs( dy ) )
		{
			dx < 0 ? nextFullscreenImage() : prevFullscreenImage()
		}
	}
	touchState.pinching = false
	touchState.panning = false
	if ( fullscreenScale.value <= 1 ) resetFullscreenTransform()
}

const fullscreenImgStyle = computed( () => ( {
	transform: `scale(${ fullscreenScale.value }) translate(${ fullscreenTranslate.x }px, ${ fullscreenTranslate.y }px)`,
	transition: touchState.pinching || touchState.panning ? 'none' : 'transform 0.2s ease',
	cursor: fullscreenScale.value > 1 ? 'grab' : 'default'
} ) )

const selectedColorId = ref<string | null>( null )

function selectColor ( colorId: string )
{
	selectedColorId.value = colorId
}

function swatchStyle ( color: { hex?: string; name: string } )
{
	return { backgroundColor: color.hex ?? color.name }
}

const quantity = ref( 1 )

function increment ()
{
	const stock = currentProduct.value?.availableStock ?? 0
	if ( quantity.value >= stock )
	{
		Swal.fire( {
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: `Maximum stock reached, you can only buy ${ stock } items`,
			timer: 3000,
			showConfirmButton: false
		} )
		return
	}
	quantity.value += 1
}

function decrement ()
{
	if ( quantity.value > 1 ) quantity.value -= 1
}

const isWishlisted = ref( false )
function toggleWishlist ()
{
	isWishlisted.value = !isWishlisted.value
}

const tabs = [ 'Description', 'Reviews (132)' ]
const activeTab = ref( tabs[ 0 ] )

const craftBullets = [
	'100% Grade-A Mongolian cashmere',
	'Italian silk lining, fully breathable',
	'Horn buttons, sustainably sourced',
	'Hidden interior pocket'
]

const addedToCart = ref( new Set<string>() )
const isAdding = ref( false )

async function addToCart ( id?: string )
{
	if ( !id ) return

	if ( !authSession.user?.id )
	{
		Swal.fire( {
			toast: true,
			position: 'top-end',
			icon: 'info',
			title: 'Please log in to add items to your cart',
			timer: 3000,
			showConfirmButton: false
		} )
		return
	}

	try
	{
		addedToCart.value.add( id )
		isAdding.value = true

		const payload: AddToCartRequest = {
			userId: authSession.user.id,
			productId: id,
			quantity: 1
		}

		const response = await AddToCartService.AddToCart( payload )
		Swal.fire( {
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: response.message,
			timer: 3000,
			showConfirmButton: false
		} )

		await cartStore.fetchCart( authSession.user.id )
		setTimeout( () => addedToCart.value.delete( id ), 1500 )
	} catch ( error: any )
	{
		Swal.fire( {
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: error.message,
			timer: 3000,
			showConfirmButton: false
		} )
	} finally
	{
		isAdding.value = false
	}
}

async function shareProduct ()
{
	const product = currentProduct.value
	if ( !product ) return

	const shareData = {
		title: product.name,
		text: `${ product.name }\nPrice: $${ product.salePrice }`,
		url: `${ import.meta.env.VITE_API_BASE_URL }/product/${ product.id }`
	}

	try
	{
		if ( Capacitor.isNativePlatform() )
		{
			await Share.share( { ...shareData, dialogTitle: 'Share Product' } )
		} else if ( navigator.share )
		{
			await navigator.share( shareData )
		} else
		{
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
	router.push( { name: 'product-detail', params: { id } } )
}
</script>

<template>
	<div class="w-full h-full overflow-y-auto px-0 pt-0 pb-24 space-y-8 overscroll-contain">
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
			<!-- Gallery -->
			<div>
				<div class="relative group">
					<div ref="galleryContainerRef"
						class="no-scrollbar flex overflow-x-auto snap-x snap-mandatory scroll-smooth rounded-lg aspect-square sm:aspect-4/5 w-full max-h-[70vh] sm:max-h-none bg-neutral-100"
						@scroll=" handleGalleryScroll ">
						<div v-for=" ( image, index ) in allImages " :key=" image.id ?? index "
							class="relative w-full h-full shrink-0 snap-center cursor-zoom-in"
							@click=" openFullscreen ">
							<img loading="lazy" :src=" image.url "
								class="absolute inset-0 h-full w-full object-cover" />
						</div>
					</div>

					<span v-if=" currentProduct?.availableStock === 0 "
						class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm z-10">
						Sold out
					</span>
					<span v-else-if=" currentProduct?.availableStock > 0 && currentProduct?.salePrice "
						class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm z-10">
						Sale
					</span>

					<!-- Desktop Arrows -->
					<button v-if=" allImages.length > 1 && activeImage > 0 " type="button" @click=" goPrevImage "
						class="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/85 hover:bg-white items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition z-10">
						‹
					</button>
					<button v-if=" allImages.length > 1 && activeImage < allImages.length - 1 " type="button"
						@click=" goNextImage "
						class="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/85 hover:bg-white items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition z-10">
						›
					</button>

					<!-- Dots -->
					<div v-if=" allImages.length > 1 "
						class="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-1 z-10">
						<span v-for=" ( image, index ) in allImages " :key=" 'dot-' + index "
							class="h-1.5 rounded-full transition-all bg-white"
							:class=" index === activeImage ? 'w-4 opacity-100' : 'w-1.5 opacity-50' " />
					</div>

					<button type="button" @click.stop=" openFullscreen "
						class="absolute bottom-1.5 right-1.5 h-7 w-7 rounded-full bg-white/90 flex items-center justify-center shadow-sm z-10"
						aria-label="View fullscreen">
						<svg class="h-4 w-4 text-stone-900" viewBox="0 0 24 24" fill="none" stroke="currentColor"
							stroke-width="2">
							<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
						</svg>
					</button>
				</div>

				<div class="flex gap-2 mt-4 overflow-x-auto pr-1 no-scrollbar">
					<button v-for=" ( image, index ) in allImages " :key=" 'thumb-' + ( image.id ?? index ) "
						@click="scrollToImage( index )" class="w-10 h-10 rounded-md overflow-hidden border-2 shrink-0"
						:class=" activeImage === index ? 'border-blue-700' : 'border-transparent' ">
						<img loading="lazy" :src=" image.url " class="w-full h-full object-cover" />
					</button>
				</div>
			</div>

			<!-- Product Details Context Column -->
			<div>
				<h1 class="text-2xl font-semibold text-stone-900">{{ currentProduct?.name }}</h1>

				<div class="flex items-center gap-2 mt-2">
					<div class="rating rating-sm">
						<input v-for=" n in 5 " :key=" n " type="radio" name="rating"
							class="mask mask-star-2 bg-amber-400" :checked=" n <= Math.round( rating ) " disabled />
					</div>
					<span class="text-xs text-neutral-500">{{ rating }} ({{ reviewCount }})</span>
				</div>

				<p class="text-2xl font-medium mt-4 text-stone-900">${{ currentProduct?.salePrice }}</p>

				<div class="mt-6" v-if=" currentProduct?.colourDto?.length ">
					<p class="text-sm font-medium mb-2 text-stone-800">
						Color:
						<span class="text-neutral-500">
							{{ currentProduct.colourDto.find( c => c.id === selectedColorId )?.name ??
								currentProduct.colourDto[ 0 ]?.name }}
						</span>
					</p>
					<div class="flex gap-3">
						<button v-for=" color in currentProduct.colourDto " :key=" color.id " :aria-label=" color.name "
							@click="selectColor( color.id )" class="h-7 w-7 rounded-full border-2 transition"
							:class=" ( selectedColorId ?? currentProduct.colourDto[ 0 ]?.id ) === color.id ? 'border-blue-700 scale-110' : 'border-stone-200' "
							:style=" swatchStyle( color ) " />
					</div>
				</div>

				<div class="flex items-center gap-3 mt-6">
					<div class="join">
						<button class="btn btn-sm join-item border-stone-200 bg-white text-stone-800"
							@click=" decrement ">-</button>
						<span class="btn btn-sm join-item btn-disabled w-10 bg-stone-50 text-stone-800 font-semibold">{{
							quantity }}</span>
						<button class="btn btn-sm join-item border-stone-200 bg-white text-stone-800"
							@click=" increment ">+</button>
					</div>
					<button
						class="btn bg-blue-800 hover:bg-blue-900 border-none text-white flex-1 font-semibold uppercase text-xs"
						:class=" { loading: isAdding } " :disabled=" isAdding || currentProduct?.availableStock === 0 "
						@click.stop="addToCart( currentProduct?.id )">
						{{ isAdding ? '' : 'Add to cart' }}
					</button>
				</div>

				<div class="flex gap-3 mt-3">
					<button
						class="btn btn-outline btn-sm border-stone-300 text-stone-700 hover:bg-stone-50 flex-1 text-xs"
						@click=" toggleWishlist ">
						<svg class="h-4 w-4" :fill=" isWishlisted ? 'currentColor' : 'none' " viewBox="0 0 24 24"
							stroke="currentColor" stroke-width="1.8">
							<path
								d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
						</svg>
						{{ isWishlisted ? 'Wishlisted' : 'Wishlist' }}
					</button>
					<button
						class="btn btn-outline btn-sm border-stone-300 text-stone-700 hover:bg-stone-50 flex-1 text-xs"
						@click=" shareProduct ">Share</button>
				</div>
			</div>
		</div>

		<!-- Tabs Description Matrix -->
		<div class="mt-4">
			<div class="tabs tabs-bordered border-stone-200">
				<a v-for=" tab in tabs " :key=" tab " class="tab border-stone-300 text-stone-600 font-medium"
					:class=" { 'tab-active text-blue-800 !border-blue-800': activeTab === tab } "
					@click="activeTab = tab">
					{{ tab }}
				</a>
			</div>

			<div v-if=" activeTab === 'Description' " class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4 items-center">
				<p class="text-sm text-stone-500 leading-relaxed">{{ currentProduct?.description }}</p>
				<div class="aspect-square bg-stone-100 rounded-lg overflow-hidden max-h-[350px]">
					<img loading="lazy" :src=" currentProduct?.thumbnail " class="w-full h-full object-cover" />
				</div>
			</div>

			<div v-else class="py-4 text-sm text-stone-500">
				<h2 class="text-base font-bold text-stone-800 mb-2">Mastering the elements</h2>
				<p class="text-sm text-stone-500 leading-relaxed mb-4">
					The Aether Cashmere overcoat is engineered for the discerning traveler. Its unique weaving
					technique provides natural wind resistance while maintaining breathable properties.
				</p>
				<ul class="text-sm space-y-2">
					<li v-for=" bullet in craftBullets " :key=" bullet " class="flex gap-2">
						<span class="text-blue-800 font-bold">•</span>
						<span class="text-stone-600">{{ bullet }}</span>
					</li>
				</ul>
			</div>
		</div>

		<!-- Cross-sell Grid Deck Frame -->
		<div class="mt-0 pt-3 border-stone-200">
			<h3 class="text-base font-bold text-stone-900 mb-4">Complete the look</h3>
			<div v-if=" loadError "
				class="mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
				<span>{{ loadError }}</span>
				<button type="button" class="font-medium underline" @click=" loadProduct ">Retry</button>
			</div>

			<div v-if=" isLoading " class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
				<div v-for=" n in 4 " :key=" n " class="animate-pulse rounded border border-gray-200 bg-white p-2">
					<div class="aspect-4/3 w-full rounded bg-stone-200" />
					<div class="mt-2 h-3 w-1/2 rounded bg-stone-200" />
					<div class="mt-2 h-4 w-3/4 rounded bg-stone-200" />
				</div>
			</div>

			<div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
				<article v-for=" p in productResponse " :key=" p.id " @click="goToProductDetail( p.id )"
					class="bg-white rounded-lg shadow-sm p-2 border border-stone-200 text-xs cursor-pointer group flex flex-col justify-between">
					<div class="flex flex-col h-full justify-between">
						<div class="space-y-1.5 grow">
							<div class="relative aspect-4/3 w-full rounded overflow-hidden bg-stone-50">
								<img loading="lazy" :src=" p.thumbnail " :alt=" p.name "
									class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
								<span v-if=" p.availableStock <= 0 "
									class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">Sold
									out</span>
								<span v-else
									class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">Sale</span>
							</div>
							<p class="text-[10px] font-semibold text-stone-400 uppercase truncate">{{ p.categoryName }}
							</p>
							<div class="flex items-start justify-between gap-2">
								<p class="text-xs font-semibold text-stone-900 truncate flex-1">{{ p.name }}</p>
								<span class="font-bold text-blue-800 shrink-0">${{ p.salePrice }}</span>
							</div>
						</div>

						<div class="mt-2">
							<button v-if=" p.isActive && p.availableStock > 0 " type="button"
								@click.stop="addToCart( p.id )"
								class="w-full flex items-center justify-center gap-1 bg-[#2cbe24] text-white text-[10px] font-semibold uppercase px-2 py-1.5 rounded hover:bg-emerald-700 transition-colors"
								:disabled=" addedToCart.has( p.id ) ">
								<Check v-if=" addedToCart.has( p.id ) " :size=" 12 " />
								<ShoppingCart v-else :size=" 12 " />
								{{ addedToCart.has( p.id ) ? 'Added' : 'Add' }}
							</button>
							<button v-else type="button" disabled
								class="w-full bg-stone-100 text-stone-400 text-[10px] font-semibold uppercase px-2 py-1.5 rounded cursor-not-allowed">Sold
								out</button>
						</div>
					</div>
				</article>
			</div>
		</div>
	</div>

	<!-- Fullscreen Lightbox Frame Container Overlay -->
	<Teleport to="body">
		<div v-if=" isFullscreenOpen " class="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
			@click.self=" closeFullscreen ">
			<button type="button" @click=" closeFullscreen "
				class="absolute top-4 right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M18 6 6 18M6 6l12 12" />
				</svg>
			</button>
			<span v-if=" fullscreenImages.length > 1 "
				class="absolute top-4 left-4 z-10 text-white/80 text-sm font-mono">{{ fullscreenIndex + 1 }} / {{
					fullscreenImages.length }}</span>

			<button v-if=" fullscreenImages.length > 1 " type="button" @click.stop=" prevFullscreenImage "
				class="absolute left-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</button>
			<button v-if=" fullscreenImages.length > 1 " type="button" @click.stop=" nextFullscreenImage "
				class="absolute right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="m9 18 6-6-6-6" />
				</svg>
			</button>

			<div class="w-full h-full flex items-center justify-center overflow-hidden touch-none"
				@wheel.prevent=" handleWheelZoom " @dblclick=" toggleDoubleTapZoom " @touchstart=" handleTouchStart "
				@touchmove.prevent=" handleTouchMove " @touchend=" handleTouchEnd ">
				<img :src=" fullscreenImages[ fullscreenIndex ] "
					class="max-w-full max-h-full object-contain select-none" :style=" fullscreenImgStyle "
					draggable="false" @click.stop />
			</div>
		</div>
	</Teleport>
</template>

<style scoped>
.no-scrollbar {
	scrollbar-width: none;
	-ms-overflow-style: none;
}

.no-scrollbar::-webkit-scrollbar {
	display: none;
}
</style>