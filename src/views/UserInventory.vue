<template>
	<div class="space-y-6 pb-24">
		<!-- Filters -->
		<div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 transition-all">
			<div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
				<h2 class="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
					<Filter class="w-4 h-4 text-emerald-600" />
					Filters
				</h2>
				<button class="text-xs text-slate-400 hover:text-emerald-600 font-semibold transition"
					@click="selectedBrand = 'All Brands'; selectedCategory = 'All Categories'">
					Reset Filters
				</button>
			</div>

			<!-- FILTER BAR -->
			<div class="flex flex-col gap-4">
				<!-- BRAND -->
				<div class="flex flex-col sm:flex-row sm:items-center gap-2">
					<span class="text-xs font-semibold text-slate-500 w-[80px]">
						Brand
					</span>
					<div class="flex gap-2 overflow-x-auto no-scrollbar py-1">
						<button v-for="brand in brands" :key="brand" @click="selectedBrand = brand"
							class="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all duration-200"
							:class="selectedBrand === brand
								? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/10'
								: 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-600 hover:bg-white'">
							{{ brand }}
						</button>
					</div>
				</div>

				<!-- CATEGORY -->
				<div class="flex flex-col sm:flex-row sm:items-center gap-2">
					<span class="text-xs font-semibold text-slate-500 w-[80px]">
						Category
					</span>
					<div class="flex gap-2 overflow-x-auto no-scrollbar py-1">
						<button v-for="cat in categories" :key="cat" @click="selectedCategory = cat"
							class="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all duration-200"
							:class="selectedCategory === cat
								? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/10'
								: 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-600 hover:bg-white'">
							{{ cat }}
						</button>
					</div>
				</div>
			</div>
		</div>

		<!-- Stats Strip -->
		<div class="grid grid-cols-3 gap-3">
			<div class="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-center">
				<div class="text-2xl font-bold text-slate-800 leading-none">
					{{ filteredProducts.length }}
				</div>
				<div class="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1.5">
					Products
				</div>
			</div>
			<div class="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-center">
				<div class="text-2xl font-bold text-slate-800 leading-none">
					{{ totalUnits }}
				</div>
				<div class="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1.5">
					Total Units
				</div>
			</div>
			<div class="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-center">
				<div class="text-2xl font-bold text-rose-600 leading-none">
					{{ lowStockCount }}
				</div>
				<div class="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1.5">
					Low Stock
				</div>
			</div>
		</div>

		<!-- Product List -->
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
			<TransitionGroup name="fade">
				<div v-for="product in filteredProducts" :key="product.id"
					class="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-emerald-100 transition-all duration-300 flex flex-col justify-between group">
					
					<div>
						<!-- Top row -->
						<div class="flex gap-3 mb-4">
							<div class="w-14 h-14 rounded-2xl bg-emerald-50 shrink-0 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform duration-300">
								{{ product.emoji }}
							</div>
							<div class="flex-1 min-w-0">
								<h3 class="text-base font-bold text-slate-800 leading-snug mb-0.5 truncate group-hover:text-emerald-700 transition-colors">
									{{ product.name }}
								</h3>
								<p class="text-xs text-slate-400 font-medium">
									{{ product.brand }}
								</p>
							</div>
						</div>

						<!-- Meta row -->
						<div class="grid grid-cols-2 gap-4 mb-4 pt-3 border-t border-slate-50">
							<div>
								<p class="text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-1">Category</p>
								<span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
									{{ product.category }}
								</span>
							</div>
							<div>
								<p class="text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-1">Price</p>
								<p class="text-sm font-extrabold text-slate-800">
									${{ product.price.toFixed(2) }}
								</p>
							</div>
						</div>
					</div>

					<!-- Stock -->
					<div class="pt-3 border-t border-slate-50">
						<div class="flex justify-between items-center mb-1.5">
							<p class="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Stock Level</p>
							<span :class="[
								'text-[10px] font-bold',
								stockLevel(product) === 'high' ? 'text-emerald-600' :
								stockLevel(product) === 'mid' ? 'text-amber-600' : 'text-rose-600'
							]">
								{{ product.stock }} / {{ product.maxStock }}
							</span>
						</div>
						<div class="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-2">
							<div :class="[
								'h-full rounded-full transition-[width] duration-500',
								stockLevel(product) === 'high' ? 'bg-emerald-500' :
								stockLevel(product) === 'mid' ? 'bg-amber-500' : 'bg-rose-500'
							]" :style="{ width: stockPercent(product) + '%' }" />
						</div>
						<p :class="[
							'text-[11px] font-semibold flex items-center gap-1',
							stockLevel(product) === 'high' ? 'text-emerald-600' :
							stockLevel(product) === 'mid' ? 'text-amber-600' : 'text-rose-600'
						]">
							<span v-if="stockLevel(product) === 'low'">⚠️ Low Stock Alert</span>
							<span v-else-if="stockLevel(product) === 'mid'">Stock is running low</span>
							<span v-else>In Stock & Ready</span>
						</p>
					</div>
				</div>
			</TransitionGroup>
		</div>

		<!-- Empty state -->
		<div v-if="filteredProducts.length === 0" class="text-center py-16 px-5 bg-white rounded-3xl border border-slate-100 shadow-sm text-slate-400">
			<div class="text-5xl mb-4">🔍</div>
			<h3 class="text-lg font-bold text-slate-800 mb-1">No products found</h3>
			<p class="text-sm text-slate-400">Try adjusting your filters or search query.</p>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import type { Ref } from 'vue'
import { Filter } from 'lucide-vue-next'

const searchQuery = inject<Ref<string>>('searchQuery', ref(''))
const selectedBrand = ref('All Brands')
const selectedCategory = ref('All Categories')

const brands = ['All Brands', 'Glow Botanics', 'Aura Clinical', 'Silk Essence']
const categories = ['All Categories', 'Serums', 'Cleansers', 'Moisturizers', 'SPF']

interface Product {
	id: number
	name: string
	brand: string
	category: string
	price: number
	stock: number
	maxStock: number
	emoji: string
}

const products = ref<Product[]>([
	{ id: 1, name: 'Radiance Vitamin C Serum', brand: 'Glow Botanics', category: 'Serums', price: 85, stock: 42, maxStock: 100, emoji: '🌿' },
	{ id: 2, name: 'Gentle Milky Cleanser', brand: 'Aura Clinical', category: 'Cleansers', price: 42, stock: 8, maxStock: 100, emoji: '🥛' },
	{ id: 3, name: 'Hyaluronic Cloud Cream', brand: 'Silk Essence', category: 'Moisturizers', price: 68, stock: 156, maxStock: 200, emoji: '☁️' },
	{ id: 4, name: 'Daily Shield SPF 50+', brand: 'Aura Clinical', category: 'SPF', price: 54, stock: 23, maxStock: 80, emoji: '🌤️' },
	{ id: 5, name: 'Retinol Renewal Serum', brand: 'Silk Essence', category: 'Serums', price: 120, stock: 5, maxStock: 60, emoji: '✨' },
	{ id: 6, name: 'Peptide Firming Mist', brand: 'Glow Botanics', category: 'Serums', price: 76, stock: 88, maxStock: 120, emoji: '💧' },
	{ id: 7, name: 'AHA Glow Toner', brand: 'Aura Clinical', category: 'Cleansers', price: 48, stock: 34, maxStock: 90, emoji: '🍋' },
	{ id: 8, name: 'Barrier Repair Moisturizer', brand: 'Silk Essence', category: 'Moisturizers', price: 95, stock: 12, maxStock: 70, emoji: '🌸' },
])

const filteredProducts = computed(() =>
	products.value.filter(p => {
		const matchesBrand = selectedBrand.value === 'All Brands' || p.brand === selectedBrand.value
		const matchesCat = selectedCategory.value === 'All Categories' || p.category === selectedCategory.value
		const matchesSearch = !searchQuery.value ||
			p.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
			p.brand.toLowerCase().includes(searchQuery.value.toLowerCase())
		return matchesBrand && matchesCat && matchesSearch
	})
)

const totalUnits = computed(() => filteredProducts.value.reduce((a, p) => a + p.stock, 0))
const lowStockCount = computed(() => filteredProducts.value.filter(p => p.stock <= 10).length)

const stockPercent = (p: Product) => Math.min(100, Math.round((p.stock / p.maxStock) * 100))
const stockLevel = (p: Product): 'low' | 'mid' | 'high' => {
	const pct = stockPercent(p)
	if (pct <= 15) return 'low'
	if (pct <= 40) return 'mid'
	return 'high'
}
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
	display: none;
}
.no-scrollbar {
	-ms-overflow-style: none;
	scrollbar-width: none;
}

.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.25s ease, transform 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
	opacity: 0;
	transform: translateY(10px);
}
</style>
