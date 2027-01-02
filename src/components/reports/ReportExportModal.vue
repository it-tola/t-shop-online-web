<script setup lang="ts">
import { ref } from 'vue'
import { X } from 'lucide-vue-next'
import type { ReportSheetKey } from '../../types/report'

const emit = defineEmits<{
	(e: 'confirm', sheets: ReportSheetKey[]): void
}>()

const dialogRef = ref<HTMLDialogElement | null>(null)
const selected = ref<ReportSheetKey[]>([
	'summary',
	'sales',
	'orders',
	'products',
	'customers',
	'payments',
])

const sheetOptions: Array<{ key: ReportSheetKey; title: string; desc: string }> = [
	{ key: 'summary', title: 'Sheet 1: Executive Summary', desc: 'KPI totals, date range, and revenue breakdown' },
	{ key: 'sales', title: 'Sheet 2: Sales Report', desc: 'Line-item sales, quantities, and totals' },
	{ key: 'orders', title: 'Sheet 3: Order Report', desc: 'Customer phones, delivery addresses, and order statuses' },
	{ key: 'products', title: 'Sheet 4: Product Report', desc: 'SKUs, stock availability, and product revenue' },
	{ key: 'customers', title: 'Sheet 5: Customer Report', desc: 'Customer lifetime spend, order count, and segment' },
	{ key: 'payments', title: 'Sheet 6: Payment Report', desc: 'ABA PayWay, Bakong KHQR, and Cash transaction logs' },
]

function open() {
	dialogRef.value?.showModal()
}

function close() {
	dialogRef.value?.close()
}

function handleConfirm() {
	if (!selected.value.length) return
	emit('confirm', [...selected.value])
	close()
}

defineExpose({ open, close })
</script>

<template>
	<dialog
		ref="dialogRef"
		aria-labelledby="export-modal-title"
		class="m-auto w-[min(34rem,calc(100%-2rem))] rounded-2xl border border-outline-variant bg-white p-0 text-on-surface shadow-xl backdrop:bg-slate-950/50 dark:border-white/10 dark:bg-[#111318] dark:text-slate-100"
	>
		<header class="flex items-start justify-between gap-4 border-b border-outline-variant p-5 dark:border-white/10">
			<div>
				<h2 id="export-modal-title" class="font-headline text-xl font-bold">Configure Excel Workbook</h2>
				<p class="mt-1 text-base text-on-surface-variant dark:text-slate-400">
					Select worksheets to include. Active filters apply automatically.
				</p>
			</div>
			<button
				type="button"
				aria-label="Close dialog"
				@click="close"
				class="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low cursor-pointer dark:hover:bg-white/10"
			>
				<X :size="20" aria-hidden="true" />
			</button>
		</header>

		<div class="space-y-2.5 p-5">
			<label
				v-for="opt in sheetOptions"
				:key="opt.key"
				class="flex items-start gap-3 rounded-xl border border-outline-variant p-3 hover:bg-surface-container-low cursor-pointer dark:border-white/10 dark:hover:bg-white/5"
			>
				<input
					v-model="selected"
					type="checkbox"
					:value="opt.key"
					class="mt-1 h-4 w-4 rounded accent-green-700"
				/>
				<div>
					<p class="text-base font-semibold text-on-surface dark:text-slate-100">{{ opt.title }}</p>
					<p class="text-base text-on-surface-variant dark:text-slate-400">{{ opt.desc }}</p>
				</div>
			</label>
		</div>

		<footer
			class="flex items-center justify-end gap-2.5 border-t border-outline-variant bg-surface-container-low/60 p-5 dark:border-white/10 dark:bg-white/5"
		>
			<button
				type="button"
				@click="close"
				class="rounded-lg border border-outline-variant bg-white px-4 py-2 text-base font-semibold cursor-pointer dark:border-white/10 dark:bg-white/10"
			>
				Cancel
			</button>
			<button
				type="button"
				:disabled="!selected.length"
				@click="handleConfirm"
				class="rounded-lg bg-color hover-bg-color px-4 py-2 text-base font-semibold text-white disabled:opacity-50 cursor-pointer"
			>
				Download Excel
			</button>
		</footer>
	</dialog>
</template>
