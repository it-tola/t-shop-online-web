<script setup lang="ts">
import type { AboutStatItem } from '../../types/ui'
import heroCleanserSvg from '../../assets/skincare/hero-cleanser.svg'

const stats: AboutStatItem[] = [
	{ value: '100%', label: 'Authentic stock' },
	{ value: '25', label: 'Provinces covered' },
	{ value: 'KHQR', label: 'Instant checkout' },
]
</script>

<template>
	<section aria-labelledby="our-story-title" class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
		<!-- Story Copy -->
		<div class="lg:col-span-6 space-y-6 min-w-0">
			<div class="space-y-2">
				<p class="text-base font-bold text-brand-green">Our Story</p>
				<h2 id="our-story-title"
					class="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
					Built for Simple, Reliable Everyday Care
				</h2>
			</div>

			<div class="space-y-4 text-base leading-relaxed text-slate-600">
				<p>
					Shopping for skincare online should never feel uncertain. We started Tola Retail in
					Phnom Penh to give shoppers a straightforward storefront where every serum, sun cream,
					sheet mask, and personal device is carefully vetted before it reaches your shelf.
				</p>
				<p>
					From trusted daily staples like Lucaci Whitening &amp; Acne Masks and Sun Cream to Vitamin
					C Glow Serums, we focus on authentic sourcing, transparent pricing, and responsive local
					support in both English and Khmer.
				</p>
			</div>

			<!-- Trust Figures -->
			<div class="grid grid-cols-3 gap-4 pt-5 border-t border-slate-200">
				<div v-for="stat in stats" :key="stat.label" class="min-w-0 space-y-1">
					<div class="text-2xl font-bold text-brand-green tabular-nums">
						{{ stat.value }}
					</div>
					<div class="text-base text-slate-600">
						{{ stat.label }}
					</div>
				</div>
			</div>
		</div>

		<!-- Studio Visual Card -->
		<div class="lg:col-span-6 min-w-0">
			<div class="rounded-md border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
				<div
					class="rounded-md bg-green-50 border border-green-100 p-6 flex items-center justify-center min-h-72">
					<img :src="heroCleanserSvg"
						alt="Tola Retail gentle cleanser and hydrating toner curated in Phnom Penh"
						class="w-full max-w-md h-auto object-contain" />
				</div>
				<div class="flex flex-wrap items-center justify-between gap-2 px-2 pb-1">
					<span class="text-base font-semibold text-slate-900">
						Inspected &amp; Packed in Phnom Penh
					</span>
					<span class="text-base font-medium text-slate-500">
						PP • KH
					</span>
				</div>
			</div>
		</div>
	</section>
</template>
