<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowRight } from 'lucide-vue-next'

const router = useRouter()

function navigateToContact() {
	void router.push('/contact')
}
</script>

<template>
	<section aria-labelledby="contact-cta-title"
		class="rounded-md bg-color text-white p-6 sm:p-10 lg:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
		<div class="space-y-2 max-w-2xl min-w-0">
			<h2 id="contact-cta-title" class="text-2xl sm:text-3xl font-bold text-white leading-tight">
				Questions about a product or order?
			</h2>
			<p class="text-base text-white/90 wrap-break-words">
				Reach our Phnom Penh team at namtola.kh@gmail.com or +855 88 79 91 349.
			</p>
		</div>

		<button type="button" @click="navigateToContact"
			class="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-white px-6 py-3 text-base font-semibold text-green-500 hover:bg-green-50 transition-colors cursor-pointer">
			<span>Message Support</span>
			<ArrowRight :size="18" aria-hidden="true" />
		</button>
	</section>
</template>
