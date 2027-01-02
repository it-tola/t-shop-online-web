<script setup lang="ts">
import { Filter, RotateCcw, Search } from 'lucide-vue-next'
import type { ReportFilterState, ReportPreset } from '../../types/report'

defineProps<{
	filters: ReportFilterState
	statuses: string[]
	paymentMethods: string[]
	categories: string[]
	matchCount: number
}>()

const emit = defineEmits<{
	(e: 'preset', preset: ReportPreset): void
	(e: 'apply'): void
	(e: 'reset'): void
	(e: 'update:filters', patch: Partial<ReportFilterState>): void
}>()

const presets: Array<{ id: ReportPreset; label: string }> = [
	{ id: 'today', label: 'Today' },
	{ id: 'yesterday', label: 'Yesterday' },
	{ id: '7d', label: 'Last 7 Days' },
	{ id: '30d', label: 'Last 30 Days' },
	{ id: 'thisMonth', label: 'This Month' },
	{ id: 'lastMonth', label: 'Last Month' },
	{ id: 'all', label: 'All Time' },
]

function updateField<K extends keyof ReportFilterState>(key: K, value: ReportFilterState[K]) {
	emit('update:filters', { [key]: value })
}
</script>

<template>
	<section
		aria-label="Report filters"
		class="no-print rounded-xl border border-outline-variant bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#111318] space-y-4"
	>
		<!-- Quick date presets & record pill -->
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex flex-wrap items-center gap-2" role="group" aria-label="Quick date presets">
				<button
					v-for="preset in presets"
					:key="preset.id"
					type="button"
					@click="emit('preset', preset.id)"
					:class="[
						'rounded-full border px-3 py-1.5 text-base font-medium transition-colors cursor-pointer',
						filters.preset === preset.id
							? 'border-transparent bg-color text-white'
							: 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-brand-green dark:border-white/10 dark:bg-white/5 dark:text-slate-300',
					]"
				>
					{{ preset.label }}
				</button>
			</div>

			<span
				class="rounded-full bg-primary-container px-3.5 py-1 text-base font-semibold text-primary tabular-nums dark:bg-emerald-950/50 dark:text-emerald-300"
			>
				{{ matchCount }} Matching Records
			</span>
		</div>

		<!-- Filter controls -->
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end">
			<label class="block min-w-0">
				<span class="mb-1.5 block font-label text-base font-medium text-on-surface-variant dark:text-slate-300">
					Start Date
				</span>
				<input
					type="date"
					:value="filters.startDate"
					@input="updateField('startDate', ($event.target as HTMLInputElement).value)"
					class="h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-white px-3 text-base text-on-surface outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
				/>
			</label>

			<label class="block min-w-0">
				<span class="mb-1.5 block font-label text-base font-medium text-on-surface-variant dark:text-slate-300">
					End Date
				</span>
				<input
					type="date"
					:value="filters.endDate"
					@input="updateField('endDate', ($event.target as HTMLInputElement).value)"
					class="h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-white px-3 text-base text-on-surface outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
				/>
			</label>

			<label class="block min-w-0">
				<span class="mb-1.5 block font-label text-base font-medium text-on-surface-variant dark:text-slate-300">
					Order Status
				</span>
				<select
					:value="filters.status"
					@change="updateField('status', ($event.target as HTMLSelectElement).value)"
					class="h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-white px-3 text-base text-on-surface outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
				>
					<option value="All">All Statuses</option>
					<option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
				</select>
			</label>

			<label class="block min-w-0">
				<span class="mb-1.5 block font-label text-base font-medium text-on-surface-variant dark:text-slate-300">
					Payment Method
				</span>
				<select
					:value="filters.payment"
					@change="updateField('payment', ($event.target as HTMLSelectElement).value)"
					class="h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-white px-3 text-base text-on-surface outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
				>
					<option value="All">All Methods</option>
					<option v-for="m in paymentMethods" :key="m" :value="m">{{ m }}</option>
				</select>
			</label>

			<label class="block min-w-0">
				<span class="mb-1.5 block font-label text-base font-medium text-on-surface-variant dark:text-slate-300">
					Category
				</span>
				<select
					:value="filters.category"
					@change="updateField('category', ($event.target as HTMLSelectElement).value)"
					class="h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-white px-3 text-base text-on-surface outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
				>
					<option value="All">All Categories</option>
					<option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
				</select>
			</label>

			<label class="block min-w-0">
				<span class="mb-1.5 block font-label text-base font-medium text-on-surface-variant dark:text-slate-300">
					Search Order / Buyer
				</span>
				<span class="relative block">
					<Search
						aria-hidden="true"
						class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline"
					/>
					<input
						type="search"
						placeholder="Order no. or name..."
						:value="filters.search"
						@input="updateField('search', ($event.target as HTMLInputElement).value)"
						@keydown.enter.prevent="emit('apply')"
						class="h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-white pl-9 pr-3 text-base text-on-surface outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
					/>
				</span>
			</label>
		</div>

		<!-- Action buttons -->
		<div class="flex flex-wrap items-center justify-end gap-2.5 pt-1">
			<button
				type="button"
				@click="emit('reset')"
				class="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-base font-semibold text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
			>
				<RotateCcw :size="18" aria-hidden="true" />
				<span>Reset</span>
			</button>
			<button
				type="button"
				@click="emit('apply')"
				class="inline-flex items-center gap-2 rounded-lg bg-color hover-bg-color px-4 py-2 text-base font-semibold text-white transition-colors cursor-pointer"
			>
				<Filter :size="18" aria-hidden="true" />
				<span>Apply Filter</span>
			</button>
		</div>
	</section>
</template>
