<script setup lang="ts">
import { computed } from 'vue'
import { Download, SearchX } from 'lucide-vue-next'
import type { ReportCategory } from '../../types/report'

defineProps<{
	category: ReportCategory
	title: string
	subtitle: string
	tabs: string[]
	activeTab: string
	columns: string[]
	rows: Array<Array<{ text: string; mono?: boolean; strong?: boolean; badge?: boolean; alignRight?: boolean }>>
	loading: boolean
	page: number
	pageSize: number
}>()

const emit = defineEmits<{
	(e: 'select-tab', tab: string): void
	(e: 'page', page: number): void
	(e: 'export-sheet'): void
	(e: 'reset-filters'): void
}>()

function badgeClass(value: string): string {
	const upper = value.toUpperCase()
	if (['DELIVERED', 'COMPLETED', 'PAID', 'RETURNING'].includes(upper)) {
		return 'bg-success-container text-on-success-container'
	}
	if (['PENDING', 'PROCESSING', 'SHIPPING', 'UNPAID', 'NEW'].includes(upper) || upper.startsWith('LOW:')) {
		return 'bg-warning-container text-warning'
	}
	if (['CANCELLED', 'FAILED', 'REFUNDED'].includes(upper)) {
		return 'bg-error-container text-error'
	}
	return 'bg-surface-container-high text-on-surface dark:bg-white/10 dark:text-slate-200'
}

const totalPagesComputed = (totalRows: number, pageSize: number) =>
	Math.max(1, Math.ceil(totalRows / pageSize))

const pageButtons = computed(() => (totalRows: number, pageSize: number, current: number) => {
	const total = totalPagesComputed(totalRows, pageSize)
	const arr: number[] = []
	const start = Math.max(1, current - 2)
	const end = Math.min(total, current + 2)
	for (let i = start; i <= end; i++) arr.push(i)
	return arr
})
</script>

<template>
	<section
		aria-label="Detailed report table"
		class="overflow-hidden rounded-xl border border-outline-variant bg-white dark:border-white/10 dark:bg-[#111318]"
	>
		<!-- Header & Sub-Report Tabs -->
		<div class="border-b border-outline-variant p-4 sm:p-5 space-y-4 dark:border-white/10">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="min-w-0">
					<h2 class="font-headline text-xl font-bold text-on-surface dark:text-slate-100">{{ title }}</h2>
					<p class="mt-0.5 text-base text-on-surface-variant dark:text-slate-400">{{ subtitle }}</p>
				</div>
				<button
					type="button"
					@click="emit('export-sheet')"
					class="no-print inline-flex items-center gap-2 rounded-lg border border-primary px-4 py-2 text-base font-semibold text-primary hover:bg-primary-container/50 transition-colors cursor-pointer"
				>
					<Download :size="18" aria-hidden="true" />
					<span>Export This Sheet</span>
				</button>
			</div>

			<div
				role="tablist"
				aria-label="Sub-report views"
				class="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-low p-1 dark:border-white/10 dark:bg-white/5"
			>
				<button
					v-for="tab in tabs"
					:key="tab"
					type="button"
					role="tab"
					:aria-selected="tab === activeTab"
					@click="emit('select-tab', tab)"
					:class="[
						'rounded-md px-3 py-1.5 text-base font-medium transition-colors cursor-pointer',
						tab === activeTab
							? 'bg-white text-primary shadow-sm dark:bg-[#1b211b] dark:text-emerald-300'
							: 'text-on-surface-variant hover:text-on-surface dark:text-slate-400 dark:hover:text-slate-100',
					]"
				>
					{{ tab }}
				</button>
			</div>
		</div>

		<!-- Loading Skeleton -->
		<div v-if="loading" class="p-5 space-y-3">
			<div class="h-10 animate-pulse rounded-lg bg-surface-container-low dark:bg-white/5" />
			<div v-for="n in 5" :key="n" class="h-12 animate-pulse rounded-lg bg-surface-container-low/70 dark:bg-white/5" />
		</div>

		<!-- Empty State -->
		<div v-else-if="!rows.length" class="flex flex-col items-center gap-3 px-6 py-14 text-center">
			<SearchX :size="40" class="text-outline" aria-hidden="true" />
			<h3 class="font-headline text-lg font-semibold text-on-surface dark:text-slate-100">
				No matching report records
			</h3>
			<p class="max-w-md text-base text-on-surface-variant dark:text-slate-400">
				Your active date range, status, or search query returned 0 records. Reset filters to view all transactions.
			</p>
			<button
				type="button"
				@click="emit('reset-filters')"
				class="mt-1 rounded-lg bg-color hover-bg-color px-5 py-2.5 text-base font-semibold text-white cursor-pointer"
			>
				Reset Filters
			</button>
		</div>

		<!-- Data Table -->
		<template v-else>
			<div class="w-full overflow-x-auto">
				<table class="w-full min-w-[780px] border-collapse text-left">
					<thead class="border-b border-outline-variant bg-surface-container-low dark:border-white/10 dark:bg-white/5">
						<tr>
							<th
								v-for="col in columns"
								:key="col"
								scope="col"
								class="whitespace-nowrap px-4 py-3 font-label text-base font-semibold text-on-surface-variant dark:text-slate-300"
							>
								{{ col }}
							</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-outline-variant dark:divide-white/10">
						<tr
							v-for="(row, rIdx) in rows.slice((page - 1) * pageSize, page * pageSize)"
							:key="rIdx"
							class="transition-colors hover:bg-surface-container-low/70 dark:hover:bg-white/5"
						>
							<td
								v-for="(cell, cIdx) in row"
								:key="cIdx"
								:class="[
									'whitespace-nowrap px-4 py-3 text-base text-on-surface dark:text-slate-200',
									cell.mono && 'font-mono text-primary dark:text-emerald-300',
									cell.strong && 'font-semibold tabular-nums',
									cell.alignRight && 'text-right',
								]"
							>
								<span
									v-if="cell.badge"
									:class="['inline-flex items-center rounded-full px-3 py-0.5 text-base font-semibold', badgeClass(cell.text)]"
								>
									{{ cell.text }}
								</span>
								<template v-else>{{ cell.text }}</template>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<!-- Pagination Footer -->
			<div
				class="no-print flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant px-4 py-3 dark:border-white/10"
			>
				<p class="text-base text-on-surface-variant tabular-nums dark:text-slate-400">
					Showing {{ (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, rows.length) }} of {{ rows.length }} records
				</p>
				<div class="flex items-center gap-1.5">
					<button
						type="button"
						:disabled="page <= 1"
						@click="emit('page', page - 1)"
						class="rounded-lg border border-outline-variant px-3 py-1.5 text-base font-medium disabled:opacity-40 cursor-pointer dark:border-white/10"
					>
						Prev
					</button>
					<button
						v-for="p in pageButtons(rows.length, pageSize, page)"
						:key="p"
						type="button"
						@click="emit('page', p)"
						:class="[
							'min-w-10 rounded-lg px-3 py-1.5 text-base font-semibold cursor-pointer tabular-nums',
							p === page
								? 'bg-color text-white'
								: 'border border-outline-variant text-on-surface dark:border-white/10 dark:text-slate-200',
						]"
					>
						{{ p }}
					</button>
					<button
						type="button"
						:disabled="page >= totalPagesComputed(rows.length, pageSize)"
						@click="emit('page', page + 1)"
						class="rounded-lg border border-outline-variant px-3 py-1.5 text-base font-medium disabled:opacity-40 cursor-pointer dark:border-white/10"
					>
						Next
					</button>
				</div>
			</div>
		</template>
	</section>
</template>
