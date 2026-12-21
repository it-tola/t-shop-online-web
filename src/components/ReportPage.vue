<script setup lang="ts">
import { ref, computed } from 'vue'
import {
	Download, FileText, Search, ChevronDown, ChevronLeft, ChevronRight,
	TrendingUp, TrendingDown, ShoppingCart, DollarSign, CheckCircle,
	ArrowRight, MoreHorizontal,
	Ellipsis
} from 'lucide-vue-next'

// ── Types 
type StatusType = 'All Statuses' | 'Delivered' | 'Returned' | 'In Transit' | 'Pending'
type RangeType = 'This Month' | 'This Year'

interface Transaction {
	id: string
	date: string
	customer: { name: string; avatar: string; initials: string; color: string }
	items: string
	total: string
	status: 'DELIVERED' | 'RETURNED' | 'IN TRANSIT' | 'PENDING'
	method: string
}

// ── State 
const search = ref('')
const status = ref<StatusType>('All Statuses')
const statusOpen = ref(false)
const dateRange = ref<RangeType>('This Month')
const chartView = ref<'Monthly' | 'Yearly'>('Monthly')
const currentPage = ref(1)
const totalPages = 32

const statuses: StatusType[] = ['All Statuses', 'Delivered', 'Returned', 'In Transit', 'Pending']

const metrics = [
	{ label: 'Total Orders', value: '1,284', change: '+12.5%', positive: true, icon: ShoppingCart },
	{ label: 'Avg. Order Value', value: '$242.50', change: '+8.3%', positive: true, icon: DollarSign },
	{ label: 'Fulfillment Rate', value: '98.2%', change: '-1.4%', positive: false, icon: CheckCircle },
]

const transactions: Transaction[] = [
	{ id: '#LX-9024', date: 'Oct 24, 2023', customer: { name: 'Elena Kozlic', avatar: '', initials: 'EK', color: '#4f46e5' }, items: 'Vitamin C Serum, SPF 50+', total: '$185.00', status: 'DELIVERED', method: 'Visa — 4242' },
	{ id: '#LX-9025', date: 'Oct 23, 2023', customer: { name: 'James Miller', avatar: '', initials: 'JM', color: '#0891b2' }, items: 'Retinol Complex (30ml)', total: '$110.00', status: 'RETURNED', method: 'PayPal' },
	{ id: '#LX-9026', date: 'Oct 23, 2023', customer: { name: 'Sofia Ricci', avatar: 'https://i.pravatar.cc/32?img=5', initials: 'SR', color: '#be185d' }, items: 'Hyaluronic Kit, Cleanser', total: '$420.00', status: 'IN TRANSIT', method: 'Apple Pay' },
	{ id: '#LX-9027', date: 'Oct 22, 2023', customer: { name: 'Alex Huang', avatar: 'https://i.pravatar.cc/32?img=11', initials: 'AH', color: '#15803d' }, items: 'Night Repair Elite (50ml)', total: '$295.00', status: 'DELIVERED', method: 'Mastercard — 5521' },
]

const statusConfig: Record<string, { label: string; classes: string }> = {
	DELIVERED: { label: 'Delivered', classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10' },
	RETURNED: { label: 'Returned', classes: 'bg-rose-50 text-rose-600 ring-1 ring-rose-600/10' },
	'IN TRANSIT': { label: 'In Transit', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/10' },
	PENDING: { label: 'Pending', classes: 'bg-slate-50 text-slate-600 ring-1 ring-slate-600/10' },
}

const sparklines = [
	'M0,20 C10,18 20,10 30,12 S50,5 60,8 S80,2 90,6 S110,4 120,7',
	'M0,18 C10,15 20,20 30,14 S50,8 60,12 S80,6 90,10 S110,8 120,9',
	'M0,16 C10,20 20,14 30,18 S50,12 60,16 S80,14 90,12 S110,18 120,14',
]

const chartData = [
	{ month: 'JAN', h: 38 }, { month: 'FEB', h: 52 }, { month: 'MAR', h: 44 },
	{ month: 'APR', h: 61 }, { month: 'MAY', h: 47 }, { month: 'JUN', h: 72 },
	{ month: 'JUL', h: 58 }, { month: 'AUG', h: 83 }, { month: 'SEP', h: 65 }, { month: 'OCT', h: 55 },
]

const pages = computed(() => {
	const arr: (number | '…')[] = []
	if (totalPages <= 6) { for (let i = 1; i <= totalPages; i++) arr.push(i); return arr }
	arr.push(1)
	if (currentPage.value > 3) arr.push('…')
	for (let i = Math.max(2, currentPage.value - 1); i <= Math.min(totalPages - 1, currentPage.value + 1); i++) arr.push(i)
	if (currentPage.value < totalPages - 2) arr.push('…')
	arr.push(totalPages)
	return arr
})
</script>

<template>
	<div class="w-full h-full text-slate-600 antialiased p-6 selection:bg-emerald-500/10">

		<nav class="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-3">
			<span class="hover:text-slate-700 cursor-pointer transition-colors">Reports</span>
			<ChevronRight class="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
			<span class="text-slate-800 font-semibold">Order Reports</span>
		</nav>

		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2">
			<div>
				<h1 class="text-2xl font-bold tracking-tight text-slate-900">Order Reports</h1>
				<p class="text-xs sm:text-sm text-slate-400 mt-0.5">Track sales performance and fulfillment metrics</p>
			</div>
			<div class="flex items-center gap-2">
				<button aria-label="Export PDF"
					class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-xs cursor-pointer">
					<Download class="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
					Export PDF
				</button>
				<button aria-label="Export CSV" type="button"
					class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 border border-emerald-700 rounded-xl hover:bg-emerald-700 transition-all shadow-xs cursor-pointer">
					<FileText class="w-3.5 h-3.5 text-emerald-200" aria-hidden="true"/>
					Export CSV
				</button>
			</div>
		</div>

		<div class="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 mb-6">
			<div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
				<div class="md:col-span-8 lg:col-span-9 relative">
					<label class="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Search
						Registry</label>
					<div class="relative">
						<Search aria-hidden="true" class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
						<input aria-label="Filter reports" v-model="search" type="text"
							placeholder="Filter by client name, email alias, or explicit order token..."
							class="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all placeholder:text-slate-400 text-slate-800" />
					</div>
				</div>

				<div class="md:col-span-4 lg:col-span-3 relative">
					<label class="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">State
						Resolution</label>
					<button aria-label="Select Status" type="button"
						:aria-expanded="statusOpen" aria-controls="report-status-options"
						class="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100/60 transition-all text-left cursor-pointer"
						@click="statusOpen = !statusOpen">
						<span :class="status !== 'All Statuses' ? 'text-slate-800 font-semibold' : 'text-slate-400'">{{
							status }}</span>
						<ChevronDown class="w-4 h-4 text-slate-400 transition-transform duration-200"
							:class="statusOpen ? 'rotate-180' : ''" aria-hidden="true" />
					</button>

					<Transition enter-active-class="transition duration-100 ease-out"
						enter-from-class="opacity-0 scale-95" enter-to-class="opacity-100 scale-100"
						leave-active-class="transition duration-75 ease-in" leave-from-class="opacity-100 scale-100"
						leave-to-class="opacity-0 scale-95">
						<div v-if="statusOpen" id="report-status-options"
							class="absolute z-20 right-0 mt-1.5 w-full bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden py-1">
							<button type="button" v-for="s in statuses" :key="s"
								class="w-full text-left px-4 py-2 text-xs sm:text-sm transition-colors cursor-pointer"
								:class="status === s ? 'text-grren-500 font-semibold bg-emerald-50/60' : 'text-slate-700 hover:bg-slate-50'"
								@click="status = s; statusOpen = false">
								{{ s }}
							</button>
						</div>
					</Transition>
				</div>
			</div>

			<div class="flex items-center justify-between flex-wrap gap-3 mt-4 pt-4 border-t border-slate-100">
				<div class="flex items-center gap-2.5">
					<span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date Bound</span>
					<div class="flex items-center bg-slate-100/80 rounded-lg p-0.5">
						<button type="button" v-for="r in ['This Month', 'This Year'] as const" :key="r"
							aria-label="Select date range"
							class="px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer"
							:class="dateRange === r ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-400 hover:text-slate-700'"
							@click="dateRange = r">{{ r }}</button>
					</div>
				</div>
				<div
					class="flex items-center gap-2 text-[11px] font-semibold text-slate-500 border border-slate-200 px-2.5 py-1 rounded-xl bg-slate-50">
					<span class="opacity-75">📅</span>
					<span>Oct 1, 2023 – Oct 31, 2023</span>
				</div>
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
			<div v-for="(m, i) in metrics" :key="m.label"
				class="bg-gray-50 rounded-2xl border border-slate-100 shadow-xs p-5 flex flex-col justify-between relative overflow-hidden group hover:border-slate-200/80 transition-colors">
				<div>
					<div class="flex items-center justify-between mb-3.5">
						<div
							class="w-8.5 h-8.5 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100">
							<component :is="m.icon" class="w-4 h-4 text-slate-400" />
						</div>
						<span class="flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full"
							:class="m.positive ? 'bggreen-50 text-green-500' : 'bg-rose-50 text-rose-600'">
							<TrendingUp v-if="m.positive" class="w-3 h-3 shrink-0" aria-hidden="true" />
							<TrendingDown v-else class="w-3 h-3 shrink-0" aria-hidden="true"/>
							{{ m.change }}
						</span>
					</div>
					<p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{{ m.label }}</p>
					<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{{ m.value }}</p>
				</div>
				<div class="mt-4 pt-1.5 opacity-35 group-hover:opacity-60 transition-opacity">
					<svg viewBox="0 0 120 28" class="w-full h-6" fill="none">
						<path :d="sparklines[i]" :stroke="m.positive ? '#10b981' : '#f43f5e'" stroke-width="1.5"
							stroke-linecap="round" fill="none" />
					</svg>
				</div>
			</div>
		</div>

		<div class="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 sm:p-6 mb-6">
			<div class="flex items-center justify-between mb-6 flex-wrap gap-3">
				<div>
					<h2 class="text-sm sm:text-base font-bold text-slate-900">Order Volume & Revenue</h2>
					<p class="text-xs text-slate-400 mt-0.5">Performance metrics over selected timeframe</p>
				</div>
				<div class="flex items-center bg-slate-100/80 rounded-lg p-0.5">
					<button v-for="v in ['Monthly', 'Yearly'] as const" :key="v" aria-label="Select chart view"
						class="px-3 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer"
						:class="chartView === v ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-400 hover:text-slate-700'"
						@click="chartView = v">{{ v }}</button>
				</div>
			</div>

			<div class="flex items-end gap-2 sm:gap-3 h-40 px-1 overflow-x-auto scrollbar-none">
				<div v-for="d in chartData" :key="d.month"
					class="flex-1 flex flex-col items-center gap-2 group h-full justify-end min-w-5">
					<div class="w-full relative rounded-t-md overflow-hidden transition-all duration-300"
						:style="{ height: d.h + '%' }">
						<div class="absolute bottom-0 w-full h-full bg-slate-100 group-hover:bg-green-100 transition-colors"
							:class="[d.month === 'AUG' ? 'bg-green-500' : 'bg-slate-200/70']" />
					</div>
					<span class="text-[9px] font-bold text-slate-400 tracking-wider">{{ d.month }}</span>
				</div>
			</div>
		</div>

		<div class="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
			<div
				class="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4.5 gap-2 border-b border-slate-100">
				<div>
					<h2 class="text-sm sm:text-base font-bold text-slate-900">Recent Transaction History</h2>
					<p class="text-xs text-slate-400 mt-0.5">Overview of latest incoming purchases</p>
				</div>
				<button aria-label="View All Records" type="button"
					class="inline-flex items-center gap-1 text-xs font-bold text-green-500 hover:text-green-600 transition-colors cursor-pointer w-fit">
					View All Records
					<ArrowRight class="w-3.5 h-3.5" aria-hidden="true"/>
				</button>
			</div>

			<div class="overflow-x-auto w-full">
				<table class="w-full border-collapse text-left">
					<thead>
						<tr class="bg-slate-50/70 border-b border-slate-100 whitespace-nowrap">
							<th class="pl-6 pr-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
								Order ID</th>
							<th class="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date
							</th>
							<th class="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customer
							</th>
							<th class="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Items
								Summary</th>
							<th
								class="px-4 py-3 text-right text-[10px] font-bold text-slate-400 uppercase tracking-wider">
								Total</th>
							<th class="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status
							</th>
							<th class="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Method
							</th>
							<th class="pl-4 pr-6 py-3"></th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100/80">
						<tr v-for="tx in transactions" :key="tx.id"
							class="hover:bg-slate-50/40 transition-colors group">
							<td class="pl-6 pr-4 py-3.5">
								<span class="text-xs sm:text-sm font-bold text-slate-800">{{ tx.id }}</span>
							</td>
							<td class="px-4 py-3.5">
								<span class="text-xs sm:text-sm text-slate-400 font-medium whitespace-nowrap">{{ tx.date
								}}</span>
							</td>
							<td class="px-4 py-3.5">
								<div class="flex items-center gap-2.5">
									<div class="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 overflow-hidden"
										:style="{ background: tx.customer.color }">
										<img fetchpriority="high" v-if="tx.customer.avatar" :src="tx.customer.avatar"
											class="w-full h-full object-cover" :alt="tx.customer.name" />
										<span v-else>{{ tx.customer.initials }}</span>
									</div>
									<span class="text-xs sm:text-sm font-semibold text-slate-700 whitespace-nowrap">{{
										tx.customer.name }}</span>
								</div>
							</td>
							<td class="px-4 py-3.5">
								<span
									class="text-xs sm:text-sm text-slate-400 font-medium line-clamp-1 max-w-50 md:max-w-75">{{
										tx.items }}</span>
							</td>
							<td class="px-4 py-3.5 text-right">
								<span class="text-xs sm:text-sm font-bold text-slate-800">{{ tx.total }}</span>
							</td>
							<td class="px-4 py-3.5">
								<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold"
									:class="statusConfig[tx.status].classes">
									{{ statusConfig[tx.status].label }}
								</span>
							</td>
							<td class="px-4 py-3.5">
								<span class="text-xs sm:text-sm text-slate-400 font-medium whitespace-nowrap">{{
									tx.method }}</span>
							</td>
							<td class="pl-4 pr-6 py-3.5 text-right">
								<button aria-label="View Details" type="button"
									class="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
									<MoreHorizontal class="w-4 h-4 text-slate-400" aria-hidden="true" />
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				class="flex flex-col sm:flex-row items-center justify-between px-6 py-4 gap-3 border-t border-slate-100 bg-slate-50/40">
				<p class="text-xs font-semibold text-slate-400 order-2 sm:order-1">Showing 1 to 4 of 1,284 entries</p>
				<div class="flex items-center gap-1 order-1 sm:order-2">
					<button aria-label="Previous Page" type="button"
						class="w-7.5 h-7.5 flex items-center justify-center rounded-lg text-slate-400 hover:bg-white hover:border-slate-200 border border-transparent disabled:opacity-25 transition-all cursor-pointer"
						:disabled="currentPage === 1" @click="currentPage > 1 && currentPage--">
						<ChevronLeft class="w-4 h-4" aria-hidden="true"/>
					</button>
					<template v-for="(p, i) in pages" :key="i">
						<button type="button" v-if="p !== '…'"
							class="w-7.5 h-7.5 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer"
							:class="currentPage === p ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-400 hover:bg-white hover:border-slate-200 border border-transparent'"
							@click="currentPage = p as number">{{ p }}</button>
						<span v-else
							class="w-7.5 h-7.5 flex items-center justify-center text-slate-300 text-xs font-bold">
							<Ellipsis aria-hidden="true" />
						</span>
					</template>
					<button type="button" aria-label="Next page"
						class="w-7.5 h-7.5 flex items-center justify-center rounded-lg text-slate-400 hover:bg-white hover:border-slate-200 border border-transparent disabled:opacity-25 transition-all cursor-pointer"
						:disabled="currentPage === totalPages" @click="currentPage < totalPages && currentPage++">
						<ChevronRight class="w-4 h-4"aria-hidden="true" />
					</button>
				</div>
			</div>
		</div>
	</div>
</template>