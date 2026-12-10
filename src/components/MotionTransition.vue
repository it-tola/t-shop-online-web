<script setup lang="ts">
withDefaults(defineProps<{
	name?: string
	mode?: 'in-out' | 'out-in' | 'default'
	appear?: boolean
}>(), {
	name: 'page-motion',
	mode: 'default',
	appear: false,
})
</script>

<template>
	<Transition :name="name" :mode="mode" :appear="appear">
		<slot />
	</Transition>
</template>
