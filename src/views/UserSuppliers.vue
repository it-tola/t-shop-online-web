<template>
	<div class="space-y-6 pb-24">
		<!-- Suppliers header -->
		<div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
			<h2 class="text-lg font-bold text-slate-800">Skincare Partners & Suppliers</h2>
			<p class="text-sm text-slate-500 mt-0.5">We source only from certified, sustainable skincare laboratories and organic suppliers.</p>
		</div>

		<!-- Suppliers Grid -->
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
			<div v-for="supplier in suppliers" :key="supplier.name"
				class="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 hover:shadow-md transition-all duration-300 flex flex-col justify-between">
				<div>
					<div class="flex items-center gap-4">
						<div class="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-3xl">
							{{ supplier.logo }}
						</div>
						<div>
							<h3 class="text-base font-bold text-slate-800">{{ supplier.name }}</h3>
							<p class="text-xs text-slate-400 font-medium">{{ supplier.location }}</p>
						</div>
					</div>
					
					<p class="text-xs text-slate-500 mt-4 leading-relaxed">
						{{ supplier.description }}
					</p>

					<!-- Categories Supplied -->
					<div class="mt-4 flex flex-wrap gap-1.5">
						<span v-for="cat in supplier.specialties" :key="cat"
							class="px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[10px] font-bold">
							{{ cat }}
						</span>
					</div>
				</div>

				<div class="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
					<span class="text-xs font-bold text-emerald-600">✓ Certified Partner</span>
					<span class="text-[11px] text-slate-400 font-medium">Est. {{ supplier.established }}</span>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Supplier {
	name: string
	logo: string
	location: string
	description: string
	specialties: string[]
	established: number
}

const suppliers = ref<Supplier[]>([
	{
		name: 'Glow Botanics Labs',
		logo: '🌿',
		location: 'Portland, OR, USA',
		description: 'Specializes in clean, organic, plant-derived botanical oils and antioxidant facial serums.',
		specialties: ['Botanical Oils', 'Serums', 'Organic Cleansers'],
		established: 2018
	},
	{
		name: 'Aura Clinical Science',
		logo: '🔬',
		location: 'Geneva, Switzerland',
		description: 'Premium Swiss laboratory focusing on dermatologist-tested active ingredients like Peptides, AHA/BHA, and Retinol.',
		specialties: ['Actives', 'Dermatologist Grade', 'Chemical Peels'],
		established: 2012
	},
	{
		name: 'Silk Essence Biotech',
		logo: '🌸',
		location: 'Kyoto, Japan',
		description: 'Merging traditional eastern botanicals with modern biotechnology to formulate ultra-soft moisturizers and sunscreen shields.',
		specialties: ['Moisturizers', 'SPF Protection', 'Essences'],
		established: 2015
	}
])
</script>

<style scoped>
</style>
