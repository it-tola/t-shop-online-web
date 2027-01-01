<script setup lang="ts">
import type { AnalysisStatItem, AnalysisStatTone } from '../types/ui'

defineProps<{
	items: AnalysisStatItem[]
}>()

const iconToneClasses: Record<AnalysisStatTone, string> = {
	primary: 'bg-primary-container text-primary',
	success: 'bg-success-container text-green-500',
	info: 'bg-info-container text-info',
	warning: 'bg-warning-container text-warning',
	error: 'bg-error-container text-error',
}

const subtitleToneClasses: Record<AnalysisStatTone, string> = {
	primary: 'text-primary',
	success: 'text-green-500',
	info: 'text-info',
	warning: 'text-warning',
	error: 'text-error',
}
</script>

<template>
	<div class="grid min-w-0 grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4 md:gap-4">
		<section
			v-for="(item, index) in items"
			:key="item.id ?? item.label ?? index"
			class="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-outline-variant bg-white p-3 sm:p-4 md:p-5"
		>
			<div class="min-w-0">
				<p class="truncate font-label text-base text-on-surface-variant" :title="item.label">
					{{ item.label }}
				</p>
				<p class="mt-1 truncate font-headline text-2xl sm:text-headline-lg font-bold tabular-nums text-slate-900">
					{{ item.value }}
				</p>
				<p
					v-if="item.subtitle"
					class="hidden truncate text-base sm:block"
					:class="item.subtitleTone ? subtitleToneClasses[item.subtitleTone] : 'text-on-surface-variant'"
					:title="item.subtitle"
				>
					{{ item.subtitle }}
				</p>
			</div>
			<span
				class="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full sm:flex"
				:class="iconToneClasses[item.tone ?? 'primary']"
			>
				<component :is="item.icon" aria-hidden="true" class="h-5 w-5" />
			</span>
		</section>
	</div>
</template>
