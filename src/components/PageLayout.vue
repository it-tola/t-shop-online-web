<script setup lang="ts">
import { RouterView } from 'vue-router'
import type { PageLayoutProps } from '../types/props'

withDefaults(defineProps<PageLayoutProps>(), {
	containerClass: '',
	mainClass: '',
	stickyFooterMobile: true,
	useRouterView: true,
})

const slots = defineSlots<{
	header?: () => unknown
	default?: () => unknown
	footer?: () => unknown
}>()
</script>

<template>
	<div
		:class="[
			'flex flex-col',
			stickyFooterMobile ? 'h-dvh md:h-auto md:min-h-dvh' : 'min-h-dvh',
			containerClass,
		]"
	>
		<slot name="header" />

		<main
			:class="[
				'flex-1 min-h-0',
				stickyFooterMobile
					? 'overflow-y-auto md:flex-none md:min-h-dvh md:overflow-visible'
					: '',
				mainClass,
			]"
		>
			<slot>
				<RouterView v-if="useRouterView" />
			</slot>
		</main>

		<div v-if="slots.footer" class="shrink-0">
			<slot name="footer" />
		</div>
	</div>
</template>
