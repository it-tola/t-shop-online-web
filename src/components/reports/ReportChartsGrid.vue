<script setup lang="ts">
import { computed } from 'vue'
import {
	ArcElement,
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	Filler,
	Legend,
	LinearScale,
	LineElement,
	PointElement,
	Title,
	Tooltip,
	type ChartData,
	type ChartOptions,
} from 'chart.js'
import { Bar, Doughnut, Line, Pie } from 'vue-chartjs'
import { BarChart3 } from 'lucide-vue-next'
import { useTheme } from '../../composables/useTheme'
import type { EnrichedReportRecord, ProductReportRow } from '../../types/report'

ChartJS.register(
	CategoryScale,
	LinearScale,
	PointElement,
	LineElement,
	BarElement,
	ArcElement,
	Filler,
	Title,
	Tooltip,
	Legend,
)

const props = defineProps<{
	records: EnrichedReportRecord[]
	products: ProductReportRow[]
}>()

const { isDark } = useTheme()

const textColor = computed(() => (isDark.value ? '#cbd5e1' : '#334155'))
const gridColor = computed(() =>
	isDark.value ? 'rgba(203, 213, 225, 0.12)' : 'rgba(51, 65, 85, 0.08)',
)

function shortDate(iso: string): string {
	const [y, m, d] = iso.slice(0, 10).split('-')
	return y && m && d ? `${d}/${m}` : iso
}

// 1. Line Chart: Revenue Over Time
const revenueLineData = computed<ChartData<'line'>>(() => {
	const map = new Map<string, number>()
	for (const r of props.records) {
		if (r.orderStatus === 'CANCELLED') continue
		const key = r.date.slice(0, 10)
		if (!key) continue
		map.set(key, (map.get(key) ?? 0) + r.totalAmount)
	}
	const dates = [...map.keys()].sort()
	return {
		labels: dates.map(shortDate),
		datasets: [
			{
				label: 'Revenue ($)',
				data: dates.map((d) => Number((map.get(d) ?? 0).toFixed(2))),
				borderColor: '#15803d',
				backgroundColor: 'rgba(21, 128, 61, 0.14)',
				fill: true,
				tension: 0.35,
				pointRadius: 3,
			},
		],
	}
})

const lineOptions = computed<ChartOptions<'line'>>(() => ({
	responsive: true,
	maintainAspectRatio: false,
	plugins: { legend: { labels: { color: textColor.value, font: { size: 13 } } } },
	scales: {
		x: { ticks: { color: textColor.value, maxTicksLimit: 7 }, grid: { color: gridColor.value } },
		y: {
			ticks: { color: textColor.value, callback: (v) => `$${v}` },
			grid: { color: gridColor.value },
		},
	},
}))

// 2. Bar Chart: Orders Per Month
const ordersBarData = computed<ChartData<'bar'>>(() => {
	const map = new Map<string, Set<string>>()
	for (const r of props.records) {
		const month = r.date.slice(0, 7)
		if (!month) continue
		if (!map.has(month)) map.set(month, new Set())
		map.get(month)!.add(r.orderId)
	}
	const months = [...map.keys()].sort()
	return {
		labels: months,
		datasets: [
			{
				label: 'Orders',
				data: months.map((m) => map.get(m)?.size ?? 0),
				backgroundColor: '#14532d',
				borderRadius: 6,
			},
		],
	}
})

const barOptions = computed<ChartOptions<'bar'>>(() => ({
	responsive: true,
	maintainAspectRatio: false,
	plugins: { legend: { labels: { color: textColor.value, font: { size: 13 } } } },
	scales: {
		x: { ticks: { color: textColor.value }, grid: { display: false } },
		y: { ticks: { color: textColor.value, precision: 0 }, grid: { color: gridColor.value } },
	},
}))

// 3. Pie Chart: Orders by Status
const statusPieData = computed<ChartData<'pie'>>(() => {
	const orderMap = new Map<string, string>()
	for (const r of props.records) {
		if (!orderMap.has(r.orderId)) orderMap.set(r.orderId, r.orderStatus)
	}
	const counts = new Map<string, number>()
	for (const s of orderMap.values()) {
		counts.set(s, (counts.get(s) ?? 0) + 1)
	}
	const labels = [...counts.keys()]
	const colors: Record<string, string> = {
		DELIVERED: '#15803d',
		PROCESSING: '#0369a1',
		SHIPPING: '#0f766e',
		PENDING: '#d97706',
		CANCELLED: '#b91c1c',
		REFUNDED: '#7e22ce',
	}
	return {
		labels,
		datasets: [
			{
				data: labels.map((l) => counts.get(l) ?? 0),
				backgroundColor: labels.map((l) => colors[l] ?? '#64748b'),
			},
		],
	}
})

const pieOptions = computed<ChartOptions<'pie'>>(() => ({
	responsive: true,
	maintainAspectRatio: false,
	plugins: {
		legend: { position: 'bottom', labels: { color: textColor.value, font: { size: 13 } } },
	},
}))

// 4. Doughnut Chart: Payment Methods
const paymentDoughnutData = computed<ChartData<'doughnut'>>(() => {
	const orderMap = new Map<string, string>()
	for (const r of props.records) {
		if (!orderMap.has(r.orderId)) orderMap.set(r.orderId, r.paymentMethod || 'Other')
	}
	const counts = new Map<string, number>()
	for (const m of orderMap.values()) {
		counts.set(m, (counts.get(m) ?? 0) + 1)
	}
	const labels = [...counts.keys()]
	const palette = ['#14532d', '#15803d', '#4ade80', '#0ea5e9', '#d97706', '#94a3b8']
	return {
		labels,
		datasets: [
			{
				data: labels.map((l) => counts.get(l) ?? 0),
				backgroundColor: labels.map((_, idx) => palette[idx % palette.length]),
			},
		],
	}
})

const doughnutOptions = computed<ChartOptions<'doughnut'>>(() => ({
	responsive: true,
	maintainAspectRatio: false,
	cutout: '62%',
	plugins: {
		legend: { position: 'bottom', labels: { color: textColor.value, font: { size: 13 } } },
	},
}))

// 5. Horizontal Bar Chart: Top 10 Selling Products
const topProductsData = computed<ChartData<'bar'>>(() => {
	const top = props.products.slice(0, 10)
	return {
		labels: top.map((p) => (p.productName.length > 18 ? `${p.productName.slice(0, 18)}…` : p.productName)),
		datasets: [
			{
				label: 'Units Sold',
				data: top.map((p) => p.quantitySold),
				backgroundColor: '#15803d',
				borderRadius: 4,
			},
		],
	}
})

const horizontalBarOptions = computed<ChartOptions<'bar'>>(() => ({
	indexAxis: 'y',
	responsive: true,
	maintainAspectRatio: false,
	plugins: { legend: { display: false } },
	scales: {
		x: { ticks: { color: textColor.value, precision: 0 }, grid: { color: gridColor.value } },
		y: { ticks: { color: textColor.value, font: { size: 12 } }, grid: { display: false } },
	},
}))
</script>

<template>
	<section aria-label="Analytics charts" class="space-y-4">
		<!-- Row 1: Revenue Line + Orders Bar -->
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
			<article
				class="lg:col-span-7 flex flex-col gap-3 rounded-xl border border-outline-variant bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#111318]"
			>
				<header class="flex items-center justify-between gap-3">
					<div class="min-w-0">
						<h2 class="font-headline text-lg font-semibold text-on-surface dark:text-slate-100">
							Revenue Over Time
						</h2>
						<p class="text-base text-on-surface-variant dark:text-slate-400">
							Daily gross revenue trend for selected period
						</p>
					</div>
					<span
						class="shrink-0 rounded-full bg-success-container px-3 py-1 text-base font-semibold text-on-success-container"
					>
						USD ($)
					</span>
				</header>
				<div class="relative h-64 w-full min-w-0">
					<Line :data="revenueLineData" :options="lineOptions" />
				</div>
			</article>

			<article
				class="lg:col-span-5 flex flex-col gap-3 rounded-xl border border-outline-variant bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#111318]"
			>
				<header class="flex items-center justify-between gap-3">
					<div class="min-w-0">
						<h2 class="font-headline text-lg font-semibold text-on-surface dark:text-slate-100">
							Orders Per Month
						</h2>
						<p class="text-base text-on-surface-variant dark:text-slate-400">
							Monthly order volume comparison
						</p>
					</div>
					<BarChart3 class="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
				</header>
				<div class="relative h-64 w-full min-w-0">
					<Bar :data="ordersBarData" :options="barOptions" />
				</div>
			</article>
		</div>

		<!-- Row 2: Status Pie + Payment Doughnut + Top Products -->
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12 items-stretch">
			<article
				class="xl:col-span-4 flex flex-col gap-3 rounded-xl border border-outline-variant bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#111318]"
			>
				<header>
					<h2 class="font-headline text-lg font-semibold text-on-surface dark:text-slate-100">
						Orders by Status
					</h2>
					<p class="text-base text-on-surface-variant dark:text-slate-400">Fulfillment distribution</p>
				</header>
				<div class="relative h-64 w-full min-w-0">
					<Pie :data="statusPieData" :options="pieOptions" />
				</div>
			</article>

			<article
				class="xl:col-span-4 flex flex-col gap-3 rounded-xl border border-outline-variant bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#111318]"
			>
				<header>
					<h2 class="font-headline text-lg font-semibold text-on-surface dark:text-slate-100">
						Payment Methods
					</h2>
					<p class="text-base text-on-surface-variant dark:text-slate-400">
						ABA PayWay, Bakong KHQR &amp; Cash
					</p>
				</header>
				<div class="relative h-64 w-full min-w-0">
					<Doughnut :data="paymentDoughnutData" :options="doughnutOptions" />
				</div>
			</article>

			<article
				class="md:col-span-2 xl:col-span-4 flex flex-col gap-3 rounded-xl border border-outline-variant bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#111318]"
			>
				<header>
					<h2 class="font-headline text-lg font-semibold text-on-surface dark:text-slate-100">
						Top 10 Selling Products
					</h2>
					<p class="text-base text-on-surface-variant dark:text-slate-400">Units sold by product</p>
				</header>
				<div class="relative h-64 w-full min-w-0">
					<Bar :data="topProductsData" :options="horizontalBarOptions" />
				</div>
			</article>
		</div>
	</section>
</template>
