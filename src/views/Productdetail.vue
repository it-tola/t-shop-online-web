<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { storeToRefs } from 'pinia';
import { useProductStore } from '../stores/product.store';
import { useRoute } from 'vue-router';
import Swal from 'sweetalert2';
const router = useRoute();
const productStore = useProductStore();
const { productResponse } = storeToRefs( productStore );
const imgRef = ref( null )
const zoomScale = 2 // how much to zoom in

const imgStyle = reactive( {
	transform: 'scale(1)',
	transformOrigin: 'center center'
} )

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

interface RelatedProduct
{
	id: number
	name: string
	price: number
}


onMounted( async () =>
{
	await productStore.filterProduct( router.params.id as string );
	console.log( productResponse.value )
} )

const breadcrumbs = [ 'Home', 'Catalog', 'Aether Cashmere Overcoat' ]

const productName = 'Aether Cashmere overcoat'
const isLimited = true
const rating = 4.8
const reviewCount = 132
const price = 1250

const description =
	'A definitive statement in modern luxury. This overcoat is hand-finished from premium Mongolian cashmere, offering unparalleled warmth and a feather-light feel. Featuring a structured silhouette and minimal lapel detailing.'

const colors: ColorOption[] = [
	{ name: 'Charcoal', hex: '#3a3a3a' },
	{ name: 'Stone', hex: '#9b9b9b' },
	{ name: 'Midnight', hex: '#1f2937' },
]
const selectedColor = ref( colors[ 0 ].name )

// const sizes = [ 'S', 'M', 'L', 'XL' ]
// const selectedSize = ref( 'M' )

const thumbnails = [
	{ id: 1, label: 'Folded sweater', img: 'https://imgs.search.brave.com/u4Uj8sgOQV0KtIQq-4A4l6o2Juz7yTpjRwQHSb2bq4w/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pbWFn/ZXNraW5jYXJlLmNv/bS9jZG4vc2hvcC9m/aWxlcy8wMTA1LU5l/d0J1bmRsZXMtS2l0/cy1GSU5BTC1CdW5k/bGUtNS0xLndlYnA_/dj0xNzY3MzcyOTU4/JndpZHRoPTE4MDA' },
	{ id: 2, label: 'Knit detail', img: 'https://imgs.search.brave.com/u4Uj8sgOQV0KtIQq-4A4l6o2Juz7yTpjRwQHSb2bq4w/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pbWFn/ZXNraW5jYXJlLmNv/bS9jZG4vc2hvcC9m/aWxlcy8wMTA1LU5l/d0J1bmRsZXMtS2l0/cy1GSU5BTC1CdW5k/bGUtNS0xLndlYnA_/dj0xNzY3MzcyOTU4/JndpZHRoPTE4MDA' },
	{ id: 3, label: 'Styled on model', img: 'https://imgs.search.brave.com/u4Uj8sgOQV0KtIQq-4A4l6o2Juz7yTpjRwQHSb2bq4w/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pbWFn/ZXNraW5jYXJlLmNv/bS9jZG4vc2hvcC9m/aWxlcy8wMTA1LU5l/d0J1bmRsZXMtS2l0/cy1GSU5BTC1CdW5k/bGUtNS0xLndlYnA_/dj0xNzY3MzcyOTU4/JndpZHRoPTE4MDA' },
	{ id: 4, label: 'Fabric close-up', img: 'https://imgs.search.brave.com/u4Uj8sgOQV0KtIQq-4A4l6o2Juz7yTpjRwQHSb2bq4w/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pbWFn/ZXNraW5jYXJlLmNv/bS9jZG4vc2hvcC9m/aWxlcy8wMTA1LU5l/d0J1bmRsZXMtS2l0/cy1GSU5BTC1CdW5k/bGUtNS0xLndlYnA_/dj0xNzY3MzcyOTU4/JndpZHRoPTE4MDA' },
	{ id: 5, label: 'Styled on model', img: 'https://imgs.search.brave.com/DsCzz9fhG3tcNRKdUSwXXxmq_Y-JbsT5N4-8WWJDIS0/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9zdGF0/aWMudmVjdGVlenku/Y29tL3N5c3RlbS9y/ZXNvdXJjZXMvdGh1/bWJuYWlscy8wNzEv/NDYzLzM0Ni9zbWFs/bC9taW5pbWFsaXN0/LXNraW5jYXJlLXBy/b2R1Y3Qtc2V0LW9u/LW1hcmJsZS1zdXJm/YWNlLWJlYXV0eS1y/b3V0aW5lLWNvbmNl/cHQtcGhvdG8uanBn' },
	{ id: 6, label: 'Fabric close-up', img: 'https://imgs.search.brave.com/u4Uj8sgOQV0KtIQq-4A4l6o2Juz7yTpjRwQHSb2bq4w/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pbWFn/ZXNraW5jYXJlLmNv/bS9jZG4vc2hvcC9m/aWxlcy8wMTA1LU5l/d0J1bmRsZXMtS2l0/cy1GSU5BTC1CdW5k/bGUtNS0xLndlYnA_/dj0xNzY3MzcyOTU4/JndpZHRoPTE4MDA' },
	{ id: 7, label: 'Styled on model', img: 'https://imgs.search.brave.com/3WLNDdrm2zyjyPPedkgOQANqBnNSaQwVRHWBaqi29jQ/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzE3LzY0LzM5Lzk0/LzM2MF9GXzE3NjQz/OTk0NTBfNzRHY1Yz/UmtWNDRTTjNhSW1y/V1l3QmN4b3N1WWlS/ZlAuanBn' },
	{ id: 8, label: 'Fabric close-up', img: 'https://imgs.search.brave.com/O0SkDxUbvloKL_M1kpT8yUkwBCUDaKgbcfsclp1k3pk/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/Z2xvc2tpbmJlYXV0/eS5jb20vY2RuL3No/b3AvZmlsZXMvR2Vu/ZXJpY1NraW4tMS03/MjB4MzIwLW1vYmls/ZS5qcGc_Y3JvcD1j/ZW50ZXImaGVpZ2h0/PTMyMCZ2PTE3NjM1/ODgwOTgmd2lkdGg9/NzIw' },
	{ id: 9, label: 'Styled on model', img: 'https://imgs.search.brave.com/xOUJzbg2cg2wOcoZU2jnKcfViJFsHnInnJnQVcPwzP8/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/Z2xvc2tpbmJlYXV0/eS5jb20vY2RuL3No/b3AvZmlsZXMvc2tp/bi1wcm9kdWN0TWl4/LTItNzIweDMyMC1t/b2JpbGUuanBnP2Ny/b3A9Y2VudGVyJmhl/aWdodD0zMjAmdj0x/NzU3NDUzMzMxJndp/ZHRoPTcyMA' },
	{ id: 10, label: 'Fabric close-up', img: 'https://imgs.search.brave.com/GqEE7m5KMKnnUClxtSe1WIQ9qDIcUIdeBER_FZMaOAA/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pbWFn/ZXNraW5jYXJlLmNv/bS9jZG4vc2hvcC9m/aWxlcy8wMTA1LU5l/d0J1bmRsZXMtS2l0/cy1GSU5BTC1CdW5k/bGUtMy0xLndlYnA_/dj0xNzY3MzczMDk3/JndpZHRoPTE4MDA' },
]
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

const relatedProducts: RelatedProduct[] = [
	{ id: 1, name: 'Merino wool trousers', price: 180 },
	{ id: 2, name: 'Silk cashmere roll-neck', price: 220 },
	{ id: 3, name: 'Nomad Chelsea boots', price: 340 },
	{ id: 4, name: 'Aviator leather weekender', price: 680 },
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
async function addToCart ()
{
	isAdding.value = true
	await new Promise( ( resolve ) => setTimeout( resolve, 600 ) )
	isAdding.value = false
}

const formattedPrice = computed( () =>
	new Intl.NumberFormat( 'en-US', { style: 'currency', currency: 'USD' } ).format( price )
)
</script>

<template>
	<div class="min-h-screen text-base-content">
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
			<div class="">
				<div class="p-thumb images relative aspect-4/5 bg-neutral-200 rounded-lg overflow-hidden group"
					@mousemove=" handleMouseMove " @mouseleave=" resetZoom ">
					<img ref="imgRef" :src=" productResponse[ activeThumbnail ]?.thumbnail "
						:alt=" thumbnails[ activeThumbnail ]?.label "
						class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-in-out"
						:style=" imgStyle " />

					<span v-if=" thumbnails[ activeThumbnail ] "
						class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
						Sold out
					</span>
					<span v-else-if=" thumbnails[ activeThumbnail ] "
						class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
						Sale
					</span>
				</div>
				<div class="flex gap-2 mt-4 overflow-x-auto pr-1">
					<button v-for=" ( t, index ) in thumbnails " :key=" t.id " @click="activeThumbnail = index"
						class="w-10 h-10 rounded-md overflow-hidden border-2 transition" :class=" activeThumbnail === index
							? 'border-primary'
							: 'border-transparent' ">
						<img :src=" t.img " :alt=" t.label " class="w-full h-full object-cover">
					</button>
				</div>
			</div>

			<div>
				<h1 class="text-2xl font-semibold">{{ productResponse[ activeThumbnail ]?.name }}</h1>
				<div class="flex items-center gap-2 mt-2">
					<div class="rating rating-sm">
						<input v-for=" n in 5 " :key=" n " type="radio" name="rating"
							class="mask mask-star-2 bg-amber-400" :checked=" n <= Math.round( rating ) " disabled />
					</div>
					<span class="text-xs text-neutral-500">{{ rating }} ({{ reviewCount }})</span>
				</div>
				<p class="text-2xl font-medium mt-4">${{ productResponse[ activeThumbnail ]?.salePrice }}</p>
				<!-- Color -->
				<div class="mt-6">
					<p class="text-sm font-medium mb-2">Color: <span class="text-neutral-500">{{ selectedColor
							}}</span></p>
					<div class="flex gap-3">
						<button v-for=" ( color, index ) in productResponse[ activeThumbnail ]?.colourNames "
							:key=" index " :aria-label=" color " @click="selectedColor = color"
							class="h-7 w-7 rounded-full border-2 transition"
							:class=" selectedColor === color ? 'border-primary' : 'border-secondary' "
							:style=" { backgroundColor: color } " />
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
						<button class="btn btn-sm join-item" @click=" decrement "
							aria-label="Decrease quantity">-</button>
						<span class="btn btn-sm join-item btn-disabled w-10 pointer-events-none">{{ quantity
						}}</span>
						<button class="btn btn-sm join-item" @click=" increment "
							aria-label="Increase quantity">+</button>
					</div>
					<button class="btn btn-primary flex-1" :class=" { loading: isAdding } " @click=" addToCart ">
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
					<button class="btn btn-outline btn-sm flex-1">Share</button>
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
				<a v-for=" tab in tabs " :key=" tab " class="tab"
					:class=" { 'tab-active font-medium': activeTab === tab } " @click="activeTab = tab">
					{{ tab }}
				</a>
			</div>

			<div v-if=" activeTab === 'Detailed specs' "
				class="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8 items-center">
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

			<div class="grid grid-cols-2 lg:grid-cols-4 gap-6">
				<article v-for=" item in relatedProducts " :key=" item.id ">
					<div class="aspect-4/5 bg-neutral-200 rounded-lg"></div>
					<p class="text-sm font-medium mt-3">{{ item.name }}</p>
					<p class="text-sm text-neutral-500">${{ item.price }}</p>
				</article>
			</div>
		</div>
	</div>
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