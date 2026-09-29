<script setup="ts">
// FooterPage.vue
import { ref } from "vue";
const email = ref("")
function subscribe() { }
</script>

<template>
	<!-- Footer -->
	<footer class="bg-stone-100 border-t border-stone-200 mt-16">
		<div class="mx-auto max-w-7xl px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
			<div>
				<p class="text-sm font-semibold tracking-widest uppercase mb-3">Luxe retail</p>
				<p class="text-sm text-stone-500 leading-relaxed">
					Redefining the modern wardrobe with a commitment to quality and timeless aesthetics. Curated
					with precision for the discerning individual.
				</p>
			</div>
			<div>
				<p class="text-xs font-semibold tracking-widest uppercase text-stone-500 mb-3">Shop</p>
				<ul class="space-y-2 text-sm text-stone-600">
					<li><a href="#" class="hover:text-stone-900">All products</a></li>
					<li><a href="#" class="hover:text-stone-900">New arrivals</a></li>
					<li><a href="#" class="hover:text-stone-900">Featured collections</a></li>
				</ul>
			</div>
			<div>
				<p class="text-xs font-semibold tracking-widest uppercase text-stone-500 mb-3">Support</p>
				<ul class="space-y-2 text-sm text-stone-600">
					<li><a href="#" class="hover:text-stone-900">Shipping policy</a></li>
					<li><a href="#" class="hover:text-stone-900">Returns &amp; exchanges</a></li>
					<li><a href="#" class="hover:text-stone-900">Contact us</a></li>
				</ul>
			</div>
			<div>
				<p class="text-xs font-semibold tracking-widest uppercase text-stone-500 mb-3">Newsletter</p>
				<p class="text-sm text-stone-500 mb-3">Join for exclusive early access and styling updates.</p>
				<form @submit.prevent=" subscribe " class="flex flex-col gap-2">
					<input aria-label="Email Address" v-model=" email " type="email" required placeholder="Email address"
						class="border border-stone-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700" />
					<button type="submit" aria-label="subscribe" aria-describedby="subscribe-button"
						class="bg-blue-800 text-white text-sm font-medium rounded-md py-2 hover:bg-blue-900 transition">
						Subscribe
					</button>
				</form>
			</div>
		</div>
		<div class="border-t border-stone-200 py-4 text-center text-xs text-stone-400">
			© 2026 Luxe Retail. All rights reserved.
		</div>
	</footer>
</template>