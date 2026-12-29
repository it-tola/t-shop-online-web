<script setup lang="ts">
import AboutHero from '../components/about/AboutHero.vue'
import AboutStory from '../components/about/AboutStory.vue'
import AboutPillars from '../components/about/AboutPillars.vue'
import AboutStorefrontStrip from '../components/about/AboutStorefrontStrip.vue'
import AboutContactCta from '../components/about/AboutContactCta.vue'
</script>

<template>
	<div class="w-full min-w-0 overflow-x-clip px-2 md:px-0 py-8 md:py-12 space-y-12 md:space-y-16">
		<AboutHero />
		<AboutStory />
		<AboutPillars />
		<AboutStorefrontStrip />
		<AboutContactCta />
	</div>
</template>
