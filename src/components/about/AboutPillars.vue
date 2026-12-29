<script setup lang="ts">
import { BadgeCheck, Headset, Sparkles, Truck } from 'lucide-vue-next'
import type { AboutPillarItem } from '../../types/ui'

const pillars: AboutPillarItem[] = [
	{
		id: 'authentic',
		title: 'Verified Authenticity',
		subtitle: 'Direct, batch-checked sourcing',
		description:
			'Every skincare formula, sun cream, and sheet mask box is sourced from verified brand distributors and inspected in Phnom Penh before dispatch.',
		icon: 'verified',
	},
	{
		id: 'curated',
		title: 'Curated Everyday Range',
		subtitle: 'Skincare & practical devices',
		description:
			'We keep our catalog focused on proven daily essentials—from hydrating barrier care and cotton pads to reliable personal electronics.',
		icon: 'spa',
	},
	{
		id: 'delivery',
		title: 'Fast Local Delivery',
		subtitle: 'Phnom Penh & provinces',
		description:
			'Orders placed before afternoon dispatch the same day across Phnom Penh, with dependable tracked delivery to provincial cities nationwide.',
		icon: 'shipping',
	},
	{
		id: 'support',
		title: 'Helpful Customer Care',
		subtitle: 'Direct phone & email support',
		description:
			'Need help picking a routine or checking an order? Reach our Phnom Penh team directly by phone or email with zero automated runaround.',
		icon: 'support',
	},
]

const iconMap = {
	verified: BadgeCheck,
	spa: Sparkles,
	shipping: Truck,
	support: Headset,
}
</script>

<template>
	<section aria-labelledby="values-title" class="space-y-6">
		<div class="space-y-2 max-w-2xl">
			<p class="text-base font-bold text-brand-green">Our Promise</p>
			<h2 id="values-title" class="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900">
				Why Shoppers Trust Tola Retail
			</h2>
		</div>

		<div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
			<article v-for="pillar in pillars" :key="pillar.id"
				class="rounded-md border border-slate-200 bg-white p-6 h-full flex flex-col gap-4">
				<header class="flex items-center gap-4">
					<span
						class="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-green-50 text-brand-green">
						<component :is="iconMap[pillar.icon]" :size="24" aria-hidden="true" />
					</span>
					<div class="min-w-0">
						<h3 class="text-xl font-semibold text-slate-900">{{ pillar.title }}</h3>
						<p class="text-base text-slate-500">{{ pillar.subtitle }}</p>
					</div>
				</header>
				<p class="text-base leading-relaxed text-slate-600">
					{{ pillar.description }}
				</p>
			</article>
		</div>
	</section>
</template>
