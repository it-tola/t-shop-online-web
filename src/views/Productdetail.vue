<script setup lang="ts">
import { ref, computed } from 'vue'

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

const sizes = [ 'S', 'M', 'L', 'XL' ]
const selectedSize = ref( 'M' )

const thumbnails = [
	{ id: 1, label: 'Folded sweater' },
	{ id: 2, label: 'Knit detail' },
	{ id: 3, label: 'Styled on model' },
	{ id: 4, label: 'Fabric close-up' },
	{ id: 5, label: 'Styled on model' },
	{ id: 6, label: 'Fabric close-up' },
	{ id: 7, label: 'Styled on model' },
	{ id: 8, label: 'Fabric close-up' },
	{ id: 9, label: 'Styled on model' },
	{ id: 10, label: 'Fabric close-up' },
]
const activeThumbnail = ref( 1 )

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
	quantity.value += 1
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
		<div class="mx-auto max-w-6xl px-6 py-8">
			<div class="text-xs breadcrumbs mb-6">
				<ul>
					<li v-for=" ( crumb, i ) in breadcrumbs " :key=" crumb "
						:class=" i === breadcrumbs.length - 1 ? 'text-base-content font-medium' : 'text-neutral-400' ">
						{{ crumb }}
					</li>
				</ul>
			</div>
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-12">
				<div>
					<div class="relative aspect-4/5 bg-neutral-200 rounded-lg overflow-hidden">
						<span v-if=" isLimited "
							class="absolute top-3 left-3 badge badge-neutral text-[10px] tracking-wide uppercase">
							Already sold
						</span>
					</div>
					<div class="flex gap-2 mt-4 overflow-x-auto pr-1">
						<button v-for=" t in thumbnails " :key=" t.id " @click="activeThumbnail = t.id"
							:aria-label=" t.label "
							class="aspect-square w-10 h-10 shrink-0 rounded-md bg-neutral-200 border-2 transition"
							:class=" activeThumbnail === t.id ? 'border-primary' : 'border-transparent' " />
					</div>
				</div>

				<div>
					<h1 class="text-2xl font-semibold">{{ productName }}</h1>
					<div class="flex items-center gap-2 mt-2">
						<div class="rating rating-sm">
							<input v-for=" n in 5 " :key=" n " type="radio" name="rating"
								class="mask mask-star-2 bg-amber-400" :checked=" n <= Math.round( rating ) " disabled />
						</div>
						<span class="text-xs text-neutral-500">{{ rating }} ({{ reviewCount }})</span>
					</div>

					<p class="text-2xl font-semibold mt-4">{{ formattedPrice }}</p>

					<p class="text-sm text-neutral-500 leading-relaxed mt-3">{{ description }}</p>

					<!-- Color -->
					<div class="mt-6">
						<p class="text-sm font-medium mb-2">Color: <span class="text-neutral-500">{{ selectedColor
								}}</span></p>
						<div class="flex gap-3">
							<button v-for=" c in colors " :key=" c.name " :aria-label=" c.name "
								@click="selectedColor = c.name" class="h-7 w-7 rounded-full border-2 transition"
								:class=" selectedColor === c.name ? 'border-primary' : 'border-transparent' "
								:style=" { backgroundColor: c.hex } " />
						</div>
					</div>

					<!-- Size -->
					<div class="mt-6">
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
					</div>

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

					<div class="text-xs text-neutral-500 mt-4 space-y-1">
						<p>Free express shipping</p>
						<p>30-day returns</p>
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
						<div class="aspect-[4/5] bg-neutral-200 rounded-lg"></div>
						<p class="text-sm font-medium mt-3">{{ item.name }}</p>
						<p class="text-sm text-neutral-500">${{ item.price }}</p>
					</article>
				</div>
			</div>
		</div>
	</div>
</template>