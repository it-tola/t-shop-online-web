<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowRight, QrCode, Truck } from 'lucide-vue-next'
import heroSerumSvg from '../../assets/skincare/hero-serum.svg'

const router = useRouter()

function navigateTo(path: string) {
	void router.push(path)
}
</script>

<template>
	<section aria-labelledby="about-hero-title"
		class="overflow-hidden rounded-md border border-slate-200 bg-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
		<!-- Left Copy -->
		<div class="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center gap-6 min-w-0">
			<div class="space-y-4">
				<p class="text-base font-bold uppercase tracking-[0.12em] text-brand-green">
					SHOP. CARE. EVERYDAY.
				</p>
				<h1 id="about-hero-title"
					class="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-slate-900">
					Authentic Skincare &amp; Everyday Care for
					<span class="text-brand-green">Cambodia</span>
				</h1>
				<p class="text-base leading-relaxed text-slate-600 max-w-2xl">
					Born in Phnom Penh, Tola Retail makes it simple to shop genuine daily skincare, soothing
					masks, and practical lifestyle essentials with fast local delivery.
				</p>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<button type="button" @click="navigateTo('/inventory')"
					class="inline-flex items-center justify-center gap-2 rounded-md bg-color hover-bg-color px-6 py-3 text-base font-semibold text-white transition-colors cursor-pointer">
					<span>Explore Products</span>
					<ArrowRight :size="18" aria-hidden="true" />
				</button>

				<button type="button" @click="navigateTo('/contact')"
					class="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer">
					Contact Our Team
				</button>
			</div>

			<div class="flex flex-wrap items-center gap-4 pt-2 text-base font-medium text-slate-600">
				<span class="inline-flex items-center gap-2">
					<span class="inline-block h-2.5 w-2.5 rounded-md bg-color" aria-hidden="true" />
					Phnom Penh, Cambodia
				</span>
				<span class="hidden sm:inline text-slate-300" aria-hidden="true">|</span>
				<span class="inline-flex items-center gap-2">
					<Truck :size="18" class="text-brand-green" aria-hidden="true" />
					Fast Nationwide Delivery
				</span>
				<span class="hidden sm:inline text-slate-300" aria-hidden="true">|</span>
				<span class="inline-flex items-center gap-2">
					<QrCode :size="18" class="text-brand-green" aria-hidden="true" />
					KHQR Accepted
				</span>
			</div>
		</div>

		<!-- Right Visual Panel -->
		<div class="lg:col-span-5 bg-color p-6 sm:p-8 flex flex-col justify-between gap-6 relative min-w-0">
			<div class="flex justify-end">
				<span role="status"
					class="inline-flex items-center rounded-md bg-white px-4 py-1.5 text-base font-semibold text-slate-900 shadow-sm">
					Curated in Phnom Penh
				</span>
			</div>

			<div class="rounded-md border border-white/20 bg-white/10 p-4 flex items-center justify-center">
				<img :src="heroSerumSvg" alt="Curated skincare serum bottle and barrier moisturizer jar illustration"
					class="w-full max-w-sm h-auto object-contain drop-shadow-lg" />
			</div>
		</div>
	</section>
</template>
