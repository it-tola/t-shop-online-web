<template>
	<div class="p-4 animate-fade-in animation-delay-1700 space-y-4">
		<!-- Summary Stat Cards -->
		<div class="grid grid-cols-3 gap-2 sm:gap-4 pt-2" :class="{ hidden: isActiveForm }">
			<StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
		</div>

		<!-- Search & Filter Bar (Matching Products Feature) -->
		<div class="bg-white dark:bg-[#111318] rounded-2xl p-3 sm:p-4 border border-slate-100 dark:border-white/5 shadow-xs flex flex-wrap items-center justify-between gap-3 transition-colors">
			<div class="flex flex-wrap items-center gap-2 flex-1 max-w-2xl">
				<div class="relative flex-1 min-w-[200px]">
					<input
						v-model="searchQuery"
						type="search"
						placeholder="Search order #, product name, customer..."
						class="input input-bordered input-sm w-full rounded-xl pl-9 text-xs bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100 focus:bg-white dark:focus:bg-white/10"
					/>
					<Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
				</div>
				<select v-model="filterStatus" class="select select-bordered select-sm rounded-xl text-xs bg-slate-50/80 dark:bg-[#161a23] border-slate-200 dark:border-white/10 dark:text-slate-100">
					<option value="">All Statuses</option>
					<option v-for="s in orderStatusOptions" :key="s" :value="s">{{ s }}</option>
				</select>
			</div>
			<div class="text-xs text-slate-500 dark:text-slate-400 font-medium">
				Total Orders: <span class="font-bold text-[#14A44D] dark:text-emerald-400">{{ totalElements }}</span>
			</div>
		</div>

		<!-- Desktop Table (hidden on mobile) -->
		<div class="hidden sm:block bg-white dark:bg-[#111318] rounded-2xl border border-slate-100 dark:border-white/5 shadow-xs overflow-hidden transition-colors">
			<div class="overflow-x-auto">
				<table class="table">
					<thead>
						<tr class="bg-slate-50/70 dark:bg-white/5 text-slate-600 dark:text-slate-300 text-xs border-b border-slate-100 dark:border-white/5">
							<th>No</th>
							<th>Order Date</th>
							<th>Order #</th>
							<th>Thumbnail</th>
							<th>Product Name</th>
							<th>Order Status</th>
							<th>Payment Method</th>
							<th>Payment Status</th>
							<th>Total Amount</th>
							<th>Quantity</th>
							<th>Customer</th>
							<th>Action</th>
						</tr>
					</thead>
					<tbody>
						<SkealatonMore v-if="isLoading" :rows="5" :columns="orderColumns" />
						<tr v-else-if="filteredOrders.length === 0">
							<td colspan="12" class="text-center py-10 text-slate-400 text-sm">
								No orders available
							</td>
						</tr>
						<tr v-else v-for="(od, index) in paginatedOrders" :key="od.orderId" class="hover:bg-slate-50/50 dark:hover:bg-white/[0.03] border-b border-slate-50 dark:border-white/5 transition-colors">
							<td class="font-medium text-slate-500 dark:text-slate-400 text-xs">
								{{ (currentPage - 1) * pageSize + index + 1 }}
							</td>
							<td class="text-xs text-slate-600 dark:text-slate-400">
								{{ formatDate(od.orderDate) }}
							</td>
							<td class="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
								#{{ od.orderNumber }}
							</td>
							<td>
								<div
									@click="goToProduct(od.productId)"
									class="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 shrink-0 cursor-pointer hover:opacity-80 transition"
									title="Click to view product detail"
								>
									<img
										v-if="od.imageUrl"
										fetchpriority="high"
										class="w-full h-full object-cover"
										:src="od.imageUrl"
										:alt="od.productName"
									/>
									<div v-else class="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-bold">
										{{ (od.productName || 'Order').slice(0, 2).toUpperCase() }}
									</div>
								</div>
							</td>
							<td
								class="text-xs font-medium text-slate-900 dark:text-slate-100 max-w-[180px]"
							>
								<div
									class="truncate cursor-pointer hover:text-[#14A44D] dark:hover:text-emerald-400 font-bold transition"
									:title="od.productName"
									@click="goToProduct(od.productId)"
								>
									{{ od.productName }}
								</div>
								<div class="flex items-center gap-1 mt-0.5 flex-wrap">
									<span v-if="od.brandName" class="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded uppercase">
										{{ od.brandName }}
									</span>
									<span v-if="od.categoryName" class="text-[9px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-1.5 py-0.2 rounded">
										{{ od.categoryName }}
									</span>
								</div>
							</td>
							<td>
								<span
									class="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-tight"
									:class="statusClass(normalizeStatus(od.orderStatus))">
									<span class="w-1.5 h-1.5 rounded-full" :class="statusDot(normalizeStatus(od.orderStatus))"></span>
									{{ normalizeStatus(od.orderStatus) }}
								</span>
							</td>
							<td class="text-xs text-slate-600 dark:text-slate-400">
								<span v-if="od.paymentMethodName" class="font-medium text-slate-700 dark:text-slate-300">{{ od.paymentMethodName }}</span>
								<span v-else-if="od.paymentMethod" class="font-medium text-slate-700 dark:text-slate-300">{{ od.paymentMethod }}</span>
								<span v-else class="text-slate-400 dark:text-slate-500 italic text-[11px]">—</span>
							</td>
							<td>
								<span
									class="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-tight"
									:class="statusClass(od.paymentStatus)">
									<span class="w-1.5 h-1.5 rounded-full" :class="statusDot(od.paymentStatus)"></span>
									{{ od.paymentStatus }}
								</span>
							</td>
							<td class="font-bold text-xs text-slate-900 dark:text-slate-100">${{ Number(od.totalPrice || 0).toFixed(2) }}</td>
							<td class="text-xs font-medium text-slate-600 dark:text-slate-400">{{ od.quantity }}</td>
							<td class="text-xs font-semibold text-slate-800 dark:text-slate-200">{{ od.username || 'Customer' }}</td>
							<td>
								<select
									:value="normalizeStatus(od.orderStatus)"
									@change="updateStatus(od, ($event.target as HTMLSelectElement).value as UpdateOrderStatusRequest['orderStatus'])"
									class="select select-bordered select-xs text-xs font-semibold rounded-lg bg-white dark:bg-[#161a23] border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 cursor-pointer"
									title="Update Order Status">
									<option v-for="opt in orderStatusOptions" :key="opt" :value="opt">
										{{ opt }}
									</option>
								</select>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<!-- Desktop Pagination Bar -->
			<div v-if="totalPages > 1" class="px-6 py-3 border-t border-slate-100 flex items-center justify-between">
				<span class="text-xs text-slate-500 font-medium">
					Showing {{ (currentPage - 1) * pageSize + 1 }} - {{ Math.min(currentPage * pageSize, totalElements) }} of {{ totalElements }}
				</span>
				<div class="flex items-center gap-1">
					<button
						class="btn btn-xs rounded-lg"
						:disabled="currentPage === 1"
						@click="goToPage(currentPage - 1)">
						Prev
					</button>
					<button
						v-for="p in displayedPages"
						:key="p"
						class="btn btn-xs rounded-lg min-w-[28px]"
						:class="p === currentPage ? 'btn-active bg-[#14A44D] text-white' : ''"
						:disabled="p === '…'"
						@click="typeof p === 'number' && goToPage(p)">
						{{ p }}
					</button>
					<button
						class="btn btn-xs rounded-lg"
						:disabled="currentPage === totalPages"
						@click="goToPage(currentPage + 1)">
						Next
					</button>
				</div>
			</div>
		</div>

		<!-- Mobile Responsive View (Made like Feature Products) -->
		<div class="sm:hidden mt-2 mb-4">
			<div v-if="isLoading" class="py-4">
				<AnimatedLoadingSkeleton />
			</div>
			<div v-else-if="filteredOrders.length === 0" class="text-center py-12 text-slate-400 text-sm bg-white dark:bg-[#111318] rounded-2xl border border-slate-100 dark:border-white/5">
				No orders available
			</div>
			<div v-else class="mx-auto max-w-md flex flex-col space-y-3">
				<article
					v-for="item in paginatedOrders"
					:key="item.orderId"
					class="bg-white dark:bg-[#111318] rounded-2xl p-3.5 shadow-xs border border-slate-100 dark:border-white/5 flex flex-col gap-3 transition-all hover:shadow-sm">
					<div class="flex gap-3">
						<!-- Thumbnail & Quantity Badge -->
						<div
							@click="goToProduct(item.productId)"
							class="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-white/5 shrink-0 border border-slate-100 dark:border-white/10 cursor-pointer hover:opacity-90 transition"
							title="Click to view product detail"
						>
							<img
								v-if="item.imageUrl"
								class="w-full h-full object-cover"
								:src="item.imageUrl"
								:alt="item.productName"
								loading="lazy"
							/>
							<div v-else class="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-white/5 text-slate-400 font-bold text-xs uppercase">
								{{ (item.productName || 'Order').slice(0, 2).toUpperCase() }}
							</div>
							<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold shadow-xs bg-slate-900/80 text-white tracking-tight">
								x{{ item.quantity }}
							</span>
						</div>

						<!-- Details Column -->
						<div class="flex flex-col justify-between flex-1 min-w-0">
							<div class="flex items-start justify-between gap-1">
								<div class="min-w-0 pr-1">
									<div class="flex items-center gap-1.5 flex-wrap">
										<span class="text-[11px] text-[#14A44D] dark:text-emerald-400 font-bold uppercase tracking-tight truncate">
											{{ item.username || 'Customer' }}
										</span>
										<span v-if="item.brandName" class="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded uppercase">
											{{ item.brandName }}
										</span>
										<span v-if="item.categoryName" class="text-[9px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-1.5 py-0.2 rounded">
											{{ item.categoryName }}
										</span>
									</div>
									<h3
										class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate leading-snug cursor-pointer hover:text-[#14A44D] dark:hover:text-emerald-400 transition mt-0.5"
										:title="item.productName"
										@click="goToProduct(item.productId)"
									>
										{{ item.productName }}
									</h3>
								</div>
								<!-- Order Status Badge (Shows DELIVERED, PAID, etc.) -->
								<span
									class="inline-flex items-center gap-1 text-[10px] font-bold shrink-0 uppercase tracking-wide px-2 py-0.5 rounded-full"
									:class="statusClass(normalizeStatus(item.orderStatus))">
									<span class="w-1.5 h-1.5 rounded-full" :class="statusDot(normalizeStatus(item.orderStatus))"></span>
									{{ normalizeStatus(item.orderStatus) }}
								</span>
							</div>

							<div class="flex items-center gap-1.5 text-slate-400 text-xs font-medium truncate mt-0.5">
								<span class="font-mono text-slate-500 dark:text-slate-400">#{{ item.orderNumber }}</span>
								<span>•</span>
								<span class="truncate">{{ formatDate(item.orderDate) }}</span>
							</div>

							<div class="flex items-baseline justify-between mt-1">
								<div class="flex items-baseline gap-1.5">
									<span class="text-sm font-extrabold text-slate-900 dark:text-slate-100">
										${{ Number(item.totalPrice || 0).toFixed(2) }}
									</span>
									<span v-if="item.paymentMethodName || item.paymentMethod" class="text-[11px] text-slate-400 truncate">
										({{ item.paymentMethodName || item.paymentMethod }})
									</span>
								</div>
								<span
									class="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase"
									:class="statusClass(item.paymentStatus)">
									{{ item.paymentStatus || 'UNPAID' }}
								</span>
							</div>
						</div>
					</div>

					<!-- Action Row: Update Status Dropdown (identical to feature products pattern) -->
					<div class="flex items-center justify-between gap-2 bg-slate-50/90 dark:bg-white/5 rounded-xl p-2 border border-slate-100 dark:border-white/5">
						<span class="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
							Status:
						</span>
						<select
							:value="normalizeStatus(item.orderStatus)"
							@change="updateStatus(item, ($event.target as HTMLSelectElement).value as UpdateOrderStatusRequest['orderStatus'])"
							class="select select-bordered select-xs text-xs font-semibold w-auto flex-1 max-w-[200px] cursor-pointer bg-white dark:bg-[#161a23] text-slate-800 dark:text-slate-100 rounded-lg border-slate-200 dark:border-white/10 shadow-2xs"
							title="Update Order Status">
							<option v-for="opt in orderStatusOptions" :key="opt" :value="opt">
								{{ opt }}
							</option>
						</select>
					</div>
				</article>

				<!-- Mobile Pagination (matching Products feature) -->
				<div v-if="totalPages > 1" class="flex justify-center items-center gap-2 pt-2 pb-4">
					<button
						class="btn btn-xs rounded-lg"
						:disabled="currentPage === 1"
						@click="goToPage(currentPage - 1)">
						Prev
					</button>
					<span class="text-xs text-slate-500 font-medium">
						{{ currentPage }} / {{ totalPages }}
					</span>
					<button
						class="btn btn-xs rounded-lg"
						:disabled="currentPage === totalPages"
						@click="goToPage(currentPage + 1)">
						Next
					</button>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { CircleDollarSign, DollarSign, Users, Search } from 'lucide-vue-next'
import Swal from 'sweetalert2'
import type { ReportOrderProduct, UpdateOrderStatusRequest, OrderStatus } from '../types/orderProduct.ts'
import { useOrderIteamStore } from '../stores/OrderIteam.store.ts'
import StatCard from './ThreeStatCard.vue'
import type { StatCard as StatCardType } from '../types'
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue'
import SkealatonMore from '../utils/SkealatonMore.vue'
import type { SkeletonColumn } from '../types/types.ts'

const router = useRouter()
function goToProduct(productId?: string) {
	if (!productId) return
	router.push(`/product-detail/${productId}`)
}

const isActiveForm = ref(false)
const isLoading = ref(false)
const reportOrderProduct = ref<ReportOrderProduct[]>([])
const orderReportProduct = useOrderIteamStore()

// Enum matching backend: com.tola.rupp.kh.store.SkinCareStore.common.enums.OrderStatus
const orderStatusOptions: OrderStatus[] = [
	'PENDING',
	'PROCESSING',
	'SHIPPING',
	'DELIVERED',
	'CANCELLED',
	'REFUNDED'
]

// Search, Filter & Pagination states
const searchQuery = ref('')
const filterStatus = ref('')
const currentPage = ref(1)
const pageSize = ref(10)

const filteredOrders = computed(() => {
	let list = reportOrderProduct.value || []

	if (searchQuery.value.trim()) {
		const q = searchQuery.value.toLowerCase().trim()
		list = list.filter(item =>
			item.orderNumber?.toLowerCase().includes(q) ||
			item.productName?.toLowerCase().includes(q) ||
			item.categoryName?.toLowerCase().includes(q) ||
			item.brandName?.toLowerCase().includes(q) ||
			item.username?.toLowerCase().includes(q) ||
			item.paymentMethodName?.toLowerCase().includes(q)
		)
	}

	if (filterStatus.value) {
		const target = filterStatus.value.toUpperCase()
		list = list.filter(item => normalizeStatus(item.orderStatus) === target)
	}

	return list
})

const totalElements = computed(() => filteredOrders.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(totalElements.value / pageSize.value)))

const paginatedOrders = computed(() => {
	const start = (currentPage.value - 1) * pageSize.value
	return filteredOrders.value.slice(start, start + pageSize.value)
})

const displayedPages = computed(() => {
	const total = totalPages.value
	const cur = currentPage.value
	if (total <= 5) {
		return Array.from({ length: total }, (_, i) => i + 1)
	}
	const pages: (number | string)[] = [1]
	if (cur > 3) pages.push('…')
	const start = Math.max(2, cur - 1)
	const end = Math.min(total - 1, cur + 1)
	for (let i = start; i <= end; i++) {
		pages.push(i)
	}
	if (cur < total - 2) pages.push('…')
	pages.push(total)
	return pages
})

watch([searchQuery, filterStatus, pageSize], () => {
	currentPage.value = 1
})

function goToPage(page: number) {
	if (page < 1 || page > totalPages.value || page === currentPage.value) return
	currentPage.value = page
}

const stats = ref<StatCardType[]>([
	{
		label: 'Revenue',
		value: 0,
		decimals: 2,
		prefix: DollarSign,
		icon: CircleDollarSign,
		change: 15,
		trend: 'up'
	},
	{
		label: 'Total Orders',
		value: 0,
		decimals: 0,
		icon: Users,
		change: 12,
		trend: 'up'
	},
	{
		label: 'Total Customers',
		value: 0,
		decimals: 0,
		icon: Users,
		change: 8,
		trend: 'up'
	}
])

function normalizeStatus(status: string | undefined): OrderStatus {
	const s = (status || '').toUpperCase()
	if (s === 'PAID') {
		return 'PROCESSING'
	}
	if (orderStatusOptions.includes(s as OrderStatus)) {
		return s as OrderStatus
	}
	return 'PENDING'
}

function formatDate(dateValue: any): string {
	if (!dateValue) return 'NA'
	try {
		return new Date(dateValue).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		})
	} catch {
		return String(dateValue)
	}
}

const updateStatus = async (
	order: ReportOrderProduct,
	status: UpdateOrderStatusRequest["orderStatus"]
) => {
	const previousStatus = order.orderStatus
	const targetOrderId = order.orderId || (order as any).id || (order as any).order?.id

	if (!targetOrderId) {
		console.error("Missing orderId for status update:", order)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: 'Failed: Order ID is missing',
			timer: 2500,
			showConfirmButton: false,
		})
		return
	}

	try {
		// Optimistic update for all items belonging to this order
		reportOrderProduct.value.forEach(item => {
			if (item.orderId === targetOrderId || (item as any).id === targetOrderId) {
				item.orderStatus = status
			}
		})

		await orderReportProduct.handleUpdateStatusOrderProduct(
			targetOrderId,
			{
				orderStatus: status,
				status: status
			}
		)

		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: `Order #${order.orderNumber} updated to ${status}`,
			timer: 2000,
			showConfirmButton: false,
		})
	} catch (error) {
		// Revert on failure
		reportOrderProduct.value.forEach(item => {
			if (item.orderId === targetOrderId || (item as any).id === targetOrderId) {
				item.orderStatus = previousStatus
			}
		})
		console.error("Update status failed:", error)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: 'Failed to update order status',
			timer: 2500,
			showConfirmButton: false,
		})
	}
}

function statusClass(status: string): string {
	const s = (status || '').toUpperCase()
	const map: Record<string, string> = {
		PENDING: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40',
		UNPAID: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40',
		PAID: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40',
		PROCESSING: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40',
		SHIPPING: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/40',
		DELIVERED: 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/40',
		CANCELLED: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40',
		REFUNDED: 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-white/10'
	}
	return map[s] ?? 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-white/10'
}

function statusDot(status: string): string {
	const s = (status || '').toUpperCase()
	const map: Record<string, string> = {
		PENDING: 'bg-amber-500',
		UNPAID: 'bg-rose-500',
		PAID: 'bg-emerald-500',
		PROCESSING: 'bg-indigo-500',
		SHIPPING: 'bg-cyan-500',
		DELIVERED: 'bg-teal-500',
		CANCELLED: 'bg-rose-500',
		REFUNDED: 'bg-slate-400'
	}
	return map[s] ?? 'bg-slate-400'
}

onMounted(async () => {
	isLoading.value = true
	try {
		await orderReportProduct.handleReportOrderProduct()
		reportOrderProduct.value = orderReportProduct.reportOrderProduct || []

		const paidRevenue = reportOrderProduct.value
			.filter(item => (item.paymentStatus || '').toUpperCase() === 'PAID')
			.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0)
		const uniqueCustomers = new Set(reportOrderProduct.value.map(item => item.username || item.userId)).size

		stats.value[0].value = Number(paidRevenue.toFixed(2))
		stats.value[1].value = reportOrderProduct.value.length
		stats.value[2].value = uniqueCustomers
	} finally {
		isLoading.value = false
	}
})

const orderColumns = ref<SkeletonColumn[]>([
	{ type: 'text', class: 'h-4 w-6' },       // Index
	{ type: 'text', class: 'h-4 w-20' },      // Date
	{ type: 'text', class: 'h-4 w-24' },      // Order Number
	{ type: 'image', class: 'h-11 w-11' },    // Image
	{ type: 'text', class: 'h-4 w-32' },      // Product Name
	{ type: 'badge', class: 'h-6 w-20' },     // Order Status
	{ type: 'text', class: 'h-4 w-20' },      // Payment Method
	{ type: 'badge', class: 'h-6 w-20' },     // Payment Status
	{ type: 'text', class: 'h-4 w-12' },      // Total Price
	{ type: 'text', class: 'h-4 w-8' },       // Quantity
	{ type: 'text', class: 'h-4 w-20' },      // Customer Name
	{ type: 'actions', count: 1 }             // Action
])
</script>
