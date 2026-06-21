<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { ProductReponse } from '../types/Product'
import { retrievedProduct } from "../services/productService"
const router = useRouter()

const productResponse = reactive<ProductReponse[]>( [] );

onMounted( async () =>
{
	await getAllProduct()
}
)

const saleProducts = computed( () =>
	productResponse.filter( p => p.salePrice != null )
);

const getAllProduct = async () =>
{
	const response = await retrievedProduct( 0, 5 );
	productResponse.splice( 0, productResponse.length, ...response.content );
}
const categories = [ 'Apparel', 'Accessories', 'Footwear', 'Lifestyle' ] as const
const selectedCategories = ref<string[]>( [ 'Accessories' ] )

function toggleCategory ( cat: string )
{
	const idx = selectedCategories.value.indexOf( cat )
	if ( idx === -1 ) selectedCategories.value.push( cat )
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
	<div class="min-h-screen text-stone-900 font-sans">
		<div class="mx-auto max-w-7xl px-6 py-10 lg:flex lg:gap-12">
			<!-- Sidebar filters -->
			<aside class="w-full lg:w-64 shrink-0 space-y-10 hidden sm:block">
				<div>
					<h3 class="text-xs font-semibold tracking-widest text-stone-500 uppercase mb-4">Categories</h3>
					<ul class="space-y-3">
						<li v-for=" cat in categories " :key=" cat " class="flex items-center gap-3">
							<input :id=" `cat-${ cat }` " type="checkbox"
								class="h-4 w-4 rounded-sm border-stone-300 text-blue-700 focus:ring-blue-700"
								:checked=" selectedCategories.includes( cat ) " @change="toggleCategory( cat )" />
							<label :for=" `cat-${ cat }` " class="text-sm text-stone-700 cursor-pointer">{{ cat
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

			<!-- Main content -->
			<main class="flex-1 mt-10 lg:mt-0 ">
				<div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
					<article v-for=" p in saleProducts " :key=" p.id " class="group hover:cursor-pointer"
						@click="goToProductDetail( p.id )">
						<div
							class="relative aspect-4/5 rounded-lg overflow-hidden flex items-center justify-center bg-stone-100">
							<img :src=" p.thumbnail " :alt=" p.name "
								class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />

							<span v-if=" !p.isActive "
								class="absolute top-3 left-3 bg-blue-800 text-white text-[10px] font-semibold tracking-wide uppercase px-2 py-1 rounded-sm">
								{{ p.name }}
							</span>
							<button @click.stop="toggleWishlist( p.id )"
								:aria-label=" wishlisted.has( p.id ) ? 'Remove from wishlist' : 'Add to wishlist' "
								class="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white transition z-10">
								<svg v-if=" wishlisted.has( p.id ) " class="h-4 w-4 text-stone-900" viewBox="0 0 24 24"
									fill="currentColor">
									<path
										d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
								</svg>
								<svg v-else class="h-4 w-4 text-stone-700" viewBox="0 0 24 24" fill="none"
									stroke="currentColor" stroke-width="1.8">
									<path
										d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
								</svg>
							</button>
						</div>
						<p class="text-[11px] font-semibold tracking-widest text-stone-500 uppercase mt-3">{{
							p.categoryName
						}}</p>
						<div class="flex items-center justify-between mt-1">
							<h4 class="text-sm font-medium text-stone-900">{{ p.name }}</h4>
							<span class="text-sm font-semibold text-blue-800">${{ p.salePrice }}</span>
						</div>
					</article>
					<!-- <article v-for=" p in products " :key=" p.id " class="group hover:cursor-pointer"
						@click="goToProductDetail( p.id )">
						<div class="relative aspect-4/5 rounded-lg overflow-hidden flex items-center justify-center">
							<span v-if=" p.badge "
								class="absolute top-3 left-3 bg-blue-800 text-white text-[10px] font-semibold tracking-wide uppercase px-2 py-1 rounded-sm">
								{{ p.badge }}
							</span>
							<button @click="toggleWishlist( p.id )"
								:aria-label=" wishlisted.has( p.id ) ? 'Remove from wishlist' : 'Add to wishlist' "
								class="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white transition">
								<svg v-if=" wishlisted.has( p.id ) " class="h-4 w-4 text-stone-900" viewBox="0 0 24 24"
									fill="currentColor">
									<path
										d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
								</svg>
								<svg v-else class="h-4 w-4 text-stone-700" viewBox="0 0 24 24" fill="none"
									stroke="currentColor" stroke-width="1.8">
									<path
										d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
								</svg>
							</button>
						</div>
						<p class="text-[11px] font-semibold tracking-widest text-stone-500 uppercase mt-3">{{ p.category
						}}</p>
						<div class="flex items-center justify-between mt-1">
							<h4 class="text-sm font-medium text-stone-900">{{ p.name }}</h4>
							<span class="text-sm font-semibold text-blue-800">${{ p.price }}</span>
						</div>
					</article> -->
				</div>
			</main>
		</div>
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
