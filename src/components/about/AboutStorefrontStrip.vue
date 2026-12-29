<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowRight, Smartphone, Sparkles } from 'lucide-vue-next'
import type { AboutCategoryCard } from '../../types/ui'

const router = useRouter()

const categories: AboutCategoryCard[] = [
	{
		id: 'skin-care',
		title: 'Skin Care',
		subtitle: 'គ្រឿងសម្រាប់តុបតែងលម្អរ',
		to: '/inventory?category=skin-care',
		icon: 'spa',
	},
	{
		id: 'electronic-device',
		title: 'Electronic device',
		subtitle: 'Everyday personal & home tech',
		to: '/inventory?view=categories',
		icon: 'devices',
	},
]

const iconMap = {
	spa: Sparkles,
	devices: Smartphone,
}

function navigateTo(path: string) {
	void router.push(path)
}
</script>

<template>
	<section aria-labelledby="categories-title" class="space-y-5">
		<h2 id="categories-title" class="text-2xl font-bold text-slate-900">
			Explore Our Storefront
		</h2>

		<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
			<button v-for="cat in categories" :key="cat.id" type="button" @click="navigateTo(cat.to)"
				class="group rounded-md border border-slate-200 bg-white p-5 flex items-center justify-between gap-4 text-left hover:border-green-400 hover:shadow-sm transition-all cursor-pointer">
				<div class="flex items-center gap-4 min-w-0">
					<span
						class="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-md bg-green-50 text-brand-green">
						<component :is="iconMap[cat.icon]" :size="24" aria-hidden="true" />
					</span>
					<div class="min-w-0">
						<h3 class="text-base font-bold text-slate-900 truncate">{{ cat.title }}</h3>
						<p class="text-base text-slate-500 truncate">{{ cat.subtitle }}</p>
					</div>
				</div>

				<span
					class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-color text-white transition-transform group-hover:translate-x-0.5">
					<ArrowRight :size="18" aria-hidden="true" />
				</span>
			</button>
		</div>
	</section>
</template>
