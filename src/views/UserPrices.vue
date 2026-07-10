<template>
	<div class="space-y-6 pb-24">
		<div
			class="relative bg-linear-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 sm:p-8 text-white overflow-hidden shadow-lg">
			<div class="relative z-10 max-w-md">
				<span
					class="bg-white/20 text-white text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full">
					Exclusive Offer
				</span>
				<h2 class="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight">Summer Glow Up Discounts</h2>
				<p class="text-emerald-50 text-sm mt-2">Get up to 25% off on our best-selling serums and moisturizers.
					Limited time only!</p>
				<div class="mt-5 flex flex-wrap gap-3">
					<div class="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10">
						<p class="text-[9px] uppercase tracking-wider text-emerald-200 font-bold">Use Code</p>
						<p class="text-sm font-extrabold tracking-widest">GLOW25</p>
					</div>
				</div>
			</div>
			<!-- Subtle background shapes -->
			<div class="absolute -right-10 -bottom-10 w-48 h-48 bg-emerald-500/20 rounded-full blur-2xl"></div>
			<div class="absolute right-10 top-5 text-7xl opacity-15 select-none">🌿</div>
		</div>

		<!-- Pricing Bundles Grid -->
		<div>
			<h3 class="text-base font-bold text-slate-800 mb-4">Value Sets & Bundles</h3>
			<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
				<div v-for=" bundle in bundles " :key=" bundle.name "
					class="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-all duration-300">
					<div>
						<div class="flex justify-between items-start gap-4">
							<div>
								<span
									class="text-[9px] uppercase tracking-wider font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
									{{ bundle.tag }}
								</span>
								<h4 class="text-base font-extrabold text-slate-800 mt-2">{{ bundle.name }}</h4>
							</div>
							<div class="text-right">
								<span class="text-xs text-slate-400 line-through">${{ bundle.originalPrice.toFixed( 2 )
								}}</span>
								<p class="text-lg font-extrabold text-slate-800">${{ bundle.price.toFixed( 2 ) }}</p>
							</div>
						</div>

						<p class="text-xs text-slate-400 mt-2">{{ bundle.description }}</p>

						<!-- Items included -->
						<div class="mt-4 space-y-2">
							<p class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Included Products:
							</p>
							<ul class="text-xs text-slate-600 space-y-1">
								<li v-for=" item in bundle.items " :key=" item " class="flex items-center gap-2">
									<span class="text-emerald-500">✓</span> {{ item }}
								</li>
							</ul>
						</div>
					</div>

					<div class="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
						<span class="text-xs font-bold text-emerald-600">Save ${{ ( bundle.originalPrice -
							bundle.price ).toFixed( 2 ) }}</span>
						<button class="btn btn-primary btn-sm text-xs font-bold rounded-xl shadow-sm">
							Add Bundle
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Bundle
{
	name: string
	tag: string
	price: number
	originalPrice: number
	description: string
	items: string[]
}

const bundles = ref<Bundle[]>( [
	{
		name: 'Ultimate Hydration Ritual',
		tag: 'Best Seller',
		price: 135.00,
		originalPrice: 163.00,
		description: 'A complete morning and night deep hydration set designed to lock in moisture all day.',
		items: [
			'Hyaluronic Cloud Cream (Moisturizer)',
			'Radiance Vitamin C Serum (Serum)',
			'Gentle Milky Cleanser (Cleanser)'
		]
	},
	{
		name: 'Barrier Defense Set',
		tag: 'New arrival',
		price: 155.00,
		originalPrice: 195.00,
		description: 'Strengthen skin barrier and defend against environmental stressors with this targeted repair set.',
		items: [
			'Barrier Repair Moisturizer (Moisturizer)',
			'Daily Shield SPF 50+ (SPF)',
			'Peptide Firming Mist (Serum)'
		]
	}
] )
</script>

<style scoped></style>
