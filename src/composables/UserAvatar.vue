<script setup lang="ts">
defineProps<{
	src: string
	alt: string
	size?: "sm" | "md"
}>()
</script>

<template>
	<div :class=" [
		'relative shrink-0 overflow-hidden rounded-full border-white',
		size === 'sm' ? 'size-8' : 'size-9',
	] ">
		<img fetchpriority="high" decoding="async" v-if=" src " :src=" src " :alt=" alt " class="aspect-square h-full w-full object-cover"
			@error=" ( e ) => ( ( e.target as HTMLImageElement ).style.display = 'none' ) " />

	</div>
</template>