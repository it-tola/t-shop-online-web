<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
	CheckCircle2,
	ChevronDown,
	Clock3,
	CreditCard,
	DollarSign,
	FileSpreadsheet,
	FileText,
	ListChecks,
	Package,
	Printer,
	RefreshCw,
	ShoppingBag,
	ShoppingCart,
	TrendingUp,
	Users,
	Wallet,
	XCircle,
} from 'lucide-vue-next'
import { useOrderIteamStore } from '../stores/OrderIteam.store'
import { getAllProduct } from '../services/productService'
import type { ProductResponse } from '../types/Product'
import type { ReportOrderProduct } from '../types/orderProduct'
import type { AnalysisStatItem } from '../types/ui'
import type {
	CustomerReportRow,
	EnrichedReportRecord,
	ProductReportRow,
	ReportCategory,
	ReportFilterState,
	ReportKpiSummary,
	ReportPreset,
	ReportSheetKey,
} from '../types/report'
import { exportReportsExcel, exportRowsCsv } from '../utils/reportExport'
import AnalysisStatCards from './AnalysisStatCards.vue'
import ReportFiltersBar from './reports/ReportFiltersBar.vue'
import ReportChartsGrid from './reports/ReportChartsGrid.vue'
import ReportDataTable from './reports/ReportDataTable.vue'
import ReportExportModal from './reports/ReportExportModal.vue'

const orderStore = useOrderIteamStore()

const loading = ref(false)
const loadError = ref('')
const productsCatalog = ref<ProductResponse[]>([])
const exportMenuOpen = ref(false)
const exportModalRef = ref<InstanceType<typeof ReportExportModal> | null>(null)
const toastMessage = ref('')
const toastType = ref<'success' | 'info' | 'error'>('success')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const activeCategory = ref<ReportCategory>('sales')
const activeSubTab = ref('Daily sales')
const page = ref(1)
const pageSize = 8

const draftFilters = reactive<ReportFilterState>({
	startDate: '',
	endDate: '',
	status: 'All',
	payment: 'All',
	category: 'All',
	search: '',
	preset: 'all',
})

const appliedFilters = reactive<ReportFilterState>({ ...draftFilters })

const CATEGORY_META: Record<ReportCategory, { label: string; title: string; subtitle: string; icon: any; tabs: string[] }> = {
	sales: {
		label: 'Sales Reports',
		title: 'Sales Reports',
		subtitle: 'Detailed line-item revenue, quantities, and payment settlements',
		icon: TrendingUp,
		tabs: ['Daily sales', 'Revenue by payment method', 'Revenue by product'],
	},
	orders: {
		label: 'Order Reports',
		title: 'Order Reports',
		subtitle: 'Order fulfillment lifecycle, delivery addresses, and status tracking',
		icon: ShoppingBag,
		tabs: ['Total orders', 'Pending orders', 'Processing orders', 'Delivered orders', 'Cancelled orders'],
	},
	products: {
		label: 'Product Reports',
		title: 'Product Reports',
		subtitle: 'SKU velocity, inventory stock levels, and category revenue',
		icon: Package,
		tabs: ['Best-selling products', 'Lowest-selling products', 'Stock availability'],
	},
	customers: {
		label: 'Customer Reports',
		title: 'Customer Reports',
		subtitle: 'Buyer retention, lifetime spend, and purchase history',
		icon: Users,
		tabs: ['Total customers', 'New customers', 'Returning customers'],
	},
	payments: {
		label: 'Payment Reports',
		title: 'Payment Reports',
		subtitle: 'ABA PayWay, Bakong KHQR, and Cash settlement verification',
		icon: Wallet,
		tabs: ['All payments', 'ABA PayWay', 'Bakong KHQR', 'Paid', 'Pending', 'Failed'],
	},
}

const categoryKeys: ReportCategory[] = ['sales', 'orders', 'products', 'customers', 'payments']

function showToast(msg: string, type: 'success' | 'info' | 'error' = 'success') {
	toastMessage.value = msg
	toastType.value = type
	clearTimeout(toastTimer)
	toastTimer = setTimeout(() => {
		toastMessage.value = ''
	}, 3200)
}

function fmtCurrency(value: number): string {
	return `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtDate(iso: string): string {
	if (!iso) return '—'
	const [y, m, d] = iso.slice(0, 10).split('-')
	return y && m && d ? `${d}/${m}/${y}` : iso
}

function toLocalIsoDate(date: Date): string {
	const y = date.getFullYear()
	const m = String(date.getMonth() + 1).padStart(2, '0')
	const d = String(date.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

// Normalize backend order report rows into enriched records
const allRecords = computed<EnrichedReportRecord[]>(() => {
	const catalogById = new Map(productsCatalog.value.map((p) => [p.id, p]))
	return (orderStore.reportOrderProduct as ReportOrderProduct[]).map((row, idx) => {
		const extra = row as ReportOrderProduct & {
			transactionId?: string
			tranId?: string
			transactionReference?: string
		}
		const product = catalogById.get(row.productId)
		const qty = Number(row.quantity || 1)
		const total = Number(row.totalPrice || 0)
		return {
			key: `${row.orderId || idx}-${row.productId || idx}-${idx}`,
			orderId: String(row.orderId || row.orderNumber || idx),
			orderNumber: String(row.orderNumber || row.orderId || '—'),
			txnId: extra.transactionId || extra.tranId || extra.transactionReference || '',
			date: String(row.orderDate || ''),
			customerName: row.username || row.recipientName || 'Guest',
			customerPhone: row.recipientPhone || '',
			deliveryAddress: row.address || '',
			productId: row.productId || '',
			productName: row.productName || product?.name || 'Product',
			sku: product?.barCode || row.productId?.slice(0, 8).toUpperCase() || '—',
			category: row.categoryName || product?.categoryName || 'Uncategorized',
			quantity: qty,
			unitPrice: qty > 0 ? total / qty : total,
			totalAmount: total,
			paymentMethod: row.paymentMethodName || row.paymentMethod || 'Unspecified',
			paymentStatus: String(row.paymentStatus || 'UNPAID').toUpperCase(),
			orderStatus: String(row.orderStatus || 'PENDING').toUpperCase(),
		}
	})
})

const availableStatuses = computed(() =>
	[...new Set(allRecords.value.map((r) => r.orderStatus).filter(Boolean))].sort(),
)
const availableMethods = computed(() =>
	[...new Set(allRecords.value.map((r) => r.paymentMethod).filter(Boolean))].sort(),
)
const availableCategories = computed(() =>
	[...new Set(allRecords.value.map((r) => r.category).filter(Boolean))].sort(),
)

const filteredRecords = computed(() =>
	allRecords.value.filter((r) => {
		const date = r.date.slice(0, 10)
		if (appliedFilters.startDate && (!date || date < appliedFilters.startDate)) return false
		if (appliedFilters.endDate && (!date || date > appliedFilters.endDate)) return false
		if (appliedFilters.status !== 'All' && r.orderStatus !== appliedFilters.status) return false
		if (appliedFilters.payment !== 'All' && r.paymentMethod !== appliedFilters.payment) return false
		if (appliedFilters.category !== 'All' && r.category !== appliedFilters.category) return false
		if (appliedFilters.search) {
			const q = appliedFilters.search.trim().toLowerCase()
			const hit = [r.orderNumber, r.customerName, r.productName, r.txnId].some((v) =>
				v.toLowerCase().includes(q),
			)
			if (!hit) return false
		}
		return true
	}),
)

const productReportRows = computed<ProductReportRow[]>(() => {
	const map = new Map<string, ProductReportRow>()
	for (const p of productsCatalog.value) {
		map.set(p.id, {
			sku: p.barCode || p.id.slice(0, 8).toUpperCase(),
			productName: p.name,
			category: p.categoryName || 'Uncategorized',
			quantitySold: 0,
			availableStock: Number(p.availableStock ?? 0),
			unitPrice: Number(p.salePrice ?? 0),
			totalRevenue: 0,
		})
	}
	for (const r of filteredRecords.value) {
		if (r.orderStatus === 'CANCELLED') continue
		const key = r.productId || r.productName
		if (!map.has(key)) {
			map.set(key, {
				sku: r.sku,
				productName: r.productName,
				category: r.category,
				quantitySold: 0,
				availableStock: 0,
				unitPrice: r.unitPrice,
				totalRevenue: 0,
			})
		}
		const target = map.get(key)!
		target.quantitySold += r.quantity
		target.totalRevenue += r.totalAmount
	}
	return [...map.values()].sort((a, b) => b.totalRevenue - a.totalRevenue)
})

const customerReportRows = computed<CustomerReportRow[]>(() => {
	const map = new Map<string, CustomerReportRow & { orderIds: Set<string> }>()
	for (const r of filteredRecords.value) {
		const key = r.customerName.toLowerCase()
		if (!map.has(key)) {
			map.set(key, {
				customerKey: key,
				customerName: r.customerName,
				phone: r.customerPhone,
				totalOrders: 0,
				totalSpent: 0,
				lastOrderDate: r.date,
				customerType: 'New',
				orderIds: new Set(),
			})
		}
		const entry = map.get(key)!
		entry.orderIds.add(r.orderId)
		if (r.orderStatus !== 'CANCELLED') entry.totalSpent += r.totalAmount
		if (r.date > entry.lastOrderDate) entry.lastOrderDate = r.date
		if (!entry.phone && r.customerPhone) entry.phone = r.customerPhone
	}
	return [...map.values()]
		.map(({ orderIds, ...rest }) => ({
			...rest,
			totalOrders: orderIds.size,
			customerType: (orderIds.size > 1 ? 'Returning' : 'New') as 'New' | 'Returning',
		}))
		.sort((a, b) => b.totalSpent - a.totalSpent)
})

const kpiSummary = computed<ReportKpiSummary>(() => {
	const orderStatusMap = new Map<string, string>()
	let totalRevenue = 0
	const activeOrderIds = new Set<string>()
	const customers = new Set<string>()

	for (const r of filteredRecords.value) {
		if (!orderStatusMap.has(r.orderId)) orderStatusMap.set(r.orderId, r.orderStatus)
		customers.add(r.customerName.toLowerCase())
		if (r.orderStatus !== 'CANCELLED') {
			totalRevenue += r.totalAmount
			activeOrderIds.add(r.orderId)
		}
	}

	const statuses = [...orderStatusMap.values()]
	const completedOrders = statuses.filter((s) => s === 'DELIVERED').length
	const pendingOrders = statuses.filter((s) => s === 'PENDING' || s === 'PROCESSING').length
	const cancelledOrders = statuses.filter((s) => s === 'CANCELLED').length

	return {
		totalRevenue,
		totalOrders: orderStatusMap.size,
		completedOrders,
		pendingOrders,
		cancelledOrders,
		uniqueCustomers: customers.size,
		uniqueProducts: productsCatalog.value.length || productReportRows.value.length,
		averageOrderValue: activeOrderIds.size ? totalRevenue / activeOrderIds.size : 0,
	}
})

const primaryKpis = computed<AnalysisStatItem[]>(() => [
	{ id: 'rev', label: 'Total Revenue', value: fmtCurrency(kpiSummary.value.totalRevenue), subtitle: 'Excludes cancelled', subtitleTone: 'success', icon: DollarSign, tone: 'success' },
	{ id: 'orders', label: 'Total Orders', value: kpiSummary.value.totalOrders, subtitle: 'Filtered orders', icon: ShoppingCart, tone: 'primary' },
	{ id: 'completed', label: 'Completed', value: kpiSummary.value.completedOrders, subtitle: 'Delivered orders', subtitleTone: 'success', icon: CheckCircle2, tone: 'success' },
	{ id: 'pending', label: 'Pending', value: kpiSummary.value.pendingOrders, subtitle: 'Pending / processing', icon: Clock3, tone: 'warning' },
])

const secondaryKpis = computed<AnalysisStatItem[]>(() => [
	{ id: 'cancelled', label: 'Cancelled', value: kpiSummary.value.cancelledOrders, subtitle: 'Voided orders', subtitleTone: 'error', icon: XCircle, tone: 'error' },
	{ id: 'customers', label: 'Customers', value: kpiSummary.value.uniqueCustomers, subtitle: 'Unique buyers', icon: Users, tone: 'info' },
	{ id: 'products', label: 'Products', value: kpiSummary.value.uniqueProducts, subtitle: 'Catalog items', icon: Package, tone: 'primary' },
	{ id: 'aov', label: 'Avg. Order Value', value: fmtCurrency(kpiSummary.value.averageOrderValue), subtitle: 'Per active order', icon: CreditCard, tone: 'info' },
])

const categoryMeta = computed(() => CATEGORY_META[activeCategory.value])

const tableData = computed(() => {
	const sub = activeSubTab.value
	const recs = filteredRecords.value

	if (activeCategory.value === 'sales') {
		if (sub === 'Revenue by payment method') {
			const map = new Map<string, { method: string; orders: Set<string>; revenue: number }>()
			for (const r of recs) {
				if (!map.has(r.paymentMethod)) map.set(r.paymentMethod, { method: r.paymentMethod, orders: new Set(), revenue: 0 })
				const entry = map.get(r.paymentMethod)!
				entry.orders.add(r.orderId)
				if (r.orderStatus !== 'CANCELLED') entry.revenue += r.totalAmount
			}
			return {
				columns: ['Payment Method', 'Orders', 'Total Revenue'],
				rows: [...map.values()].map((m) => [
					{ text: m.method, strong: true },
					{ text: String(m.orders.size) },
					{ text: fmtCurrency(m.revenue), strong: true },
				]),
			}
		}
		if (sub === 'Revenue by product') {
			return {
				columns: ['SKU', 'Product', 'Category', 'Qty Sold', 'Revenue'],
				rows: productReportRows.value.map((p) => [
					{ text: p.sku, mono: true },
					{ text: p.productName },
					{ text: p.category },
					{ text: String(p.quantitySold) },
					{ text: fmtCurrency(p.totalRevenue), strong: true },
				]),
			}
		}
		return {
			columns: ['Date', 'Order No.', 'Customer', 'Product', 'Qty', 'Total', 'Payment', 'Status'],
			rows: recs.map((r) => [
				{ text: fmtDate(r.date) },
				{ text: `#${r.orderNumber}`, mono: true },
				{ text: r.customerName },
				{ text: r.productName },
				{ text: String(r.quantity) },
				{ text: fmtCurrency(r.totalAmount), strong: true },
				{ text: r.paymentMethod },
				{ text: r.orderStatus, badge: true },
			]),
		}
	}

	if (activeCategory.value === 'orders') {
		let rows = recs
		if (sub === 'Pending orders') rows = recs.filter((r) => r.orderStatus === 'PENDING')
		if (sub === 'Processing orders') rows = recs.filter((r) => r.orderStatus === 'PROCESSING')
		if (sub === 'Delivered orders') rows = recs.filter((r) => r.orderStatus === 'DELIVERED')
		if (sub === 'Cancelled orders') rows = recs.filter((r) => r.orderStatus === 'CANCELLED')
		return {
			columns: ['Order No.', 'Customer', 'Phone', 'Delivery Address', 'Date', 'Payment', 'Status', 'Total'],
			rows: rows.map((r) => [
				{ text: `#${r.orderNumber}`, mono: true },
				{ text: r.customerName },
				{ text: r.customerPhone || '—' },
				{ text: r.deliveryAddress || '—' },
				{ text: fmtDate(r.date) },
				{ text: r.paymentMethod },
				{ text: r.orderStatus, badge: true },
				{ text: fmtCurrency(r.totalAmount), strong: true },
			]),
		}
	}

	if (activeCategory.value === 'products') {
		let prods = [...productReportRows.value]
		if (sub === 'Lowest-selling products') prods.sort((a, b) => a.quantitySold - b.quantitySold)
		if (sub === 'Stock availability') prods.sort((a, b) => a.availableStock - b.availableStock)
		return {
			columns: ['SKU', 'Product Name', 'Category', 'Qty Sold', 'Stock', 'Unit Price', 'Total Revenue'],
			rows: prods.map((p) => [
				{ text: p.sku, mono: true },
				{ text: p.productName },
				{ text: p.category },
				{ text: String(p.quantitySold) },
				{ text: p.availableStock < 15 ? `Low: ${p.availableStock}` : String(p.availableStock), badge: p.availableStock < 15 },
				{ text: fmtCurrency(p.unitPrice) },
				{ text: fmtCurrency(p.totalRevenue), strong: true },
			]),
		}
	}

	if (activeCategory.value === 'customers') {
		let custs = customerReportRows.value
		if (sub === 'New customers') custs = custs.filter((c) => c.customerType === 'New')
		if (sub === 'Returning customers') custs = custs.filter((c) => c.customerType === 'Returning')
		return {
			columns: ['Customer Name', 'Phone', 'Orders', 'Total Spent', 'Last Order', 'Segment'],
			rows: custs.map((c) => [
				{ text: c.customerName, strong: true },
				{ text: c.phone || '—' },
				{ text: String(c.totalOrders) },
				{ text: fmtCurrency(c.totalSpent), strong: true },
				{ text: fmtDate(c.lastOrderDate) },
				{ text: c.customerType, badge: true },
			]),
		}
	}

	// payments
	let payRows = recs
	if (sub === 'ABA PayWay') payRows = recs.filter((r) => r.paymentMethod.toUpperCase().includes('ABA'))
	if (sub === 'Bakong KHQR') payRows = recs.filter((r) => /bakong|khqr/i.test(r.paymentMethod))
	if (sub === 'Paid') payRows = recs.filter((r) => r.paymentStatus === 'PAID')
	if (sub === 'Pending') payRows = recs.filter((r) => ['PENDING', 'UNPAID', 'PROCESSING'].includes(r.paymentStatus))
	if (sub === 'Failed') payRows = recs.filter((r) => ['FAILED', 'CANCELLED'].includes(r.paymentStatus))
	return {
		columns: ['Transaction ID', 'Order No.', 'Customer', 'Method', 'Date', 'Amount', 'Txn Status'],
		rows: payRows.map((r) => [
			{ text: r.txnId || '—', mono: true },
			{ text: `#${r.orderNumber}`, mono: true },
			{ text: r.customerName },
			{ text: r.paymentMethod },
			{ text: fmtDate(r.date) },
			{ text: fmtCurrency(r.totalAmount), strong: true },
			{ text: r.paymentStatus, badge: true },
		]),
	}
})

function selectCategory(cat: ReportCategory) {
	activeCategory.value = cat
	activeSubTab.value = CATEGORY_META[cat].tabs[0] ?? ''
	page.value = 1
}

function selectSubTab(tab: string) {
	activeSubTab.value = tab
	page.value = 1
}

function updateDraftFilters(patch: Partial<ReportFilterState>) {
	Object.assign(draftFilters, patch)
}

function applyPreset(preset: ReportPreset) {
	const today = new Date()
	const yesterday = new Date(today)
	yesterday.setDate(today.getDate() - 1)
	const d7 = new Date(today)
	d7.setDate(today.getDate() - 6)
	const d30 = new Date(today)
	d30.setDate(today.getDate() - 29)
	const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1)
	const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1)
	const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0)

	const map: Record<ReportPreset, [string, string]> = {
		today: [toLocalIsoDate(today), toLocalIsoDate(today)],
		yesterday: [toLocalIsoDate(yesterday), toLocalIsoDate(yesterday)],
		'7d': [toLocalIsoDate(d7), toLocalIsoDate(today)],
		'30d': [toLocalIsoDate(d30), toLocalIsoDate(today)],
		thisMonth: [toLocalIsoDate(thisMonthStart), toLocalIsoDate(today)],
		lastMonth: [toLocalIsoDate(lastMonthStart), toLocalIsoDate(lastMonthEnd)],
		all: ['', ''],
	}
	const [startDate, endDate] = map[preset]
	draftFilters.preset = preset
	draftFilters.startDate = startDate
	draftFilters.endDate = endDate
	applyFilters()
}

function applyFilters() {
	Object.assign(appliedFilters, draftFilters)
	page.value = 1
}

function resetFilters() {
	Object.assign(draftFilters, {
		startDate: '',
		endDate: '',
		status: 'All',
		payment: 'All',
		category: 'All',
		search: '',
		preset: 'all',
	})
	applyFilters()
	showToast('Filters reset to all records', 'info')
}

function runExcelExport(sheets: ReportSheetKey[]) {
	exportMenuOpen.value = false
	try {
		exportReportsExcel({
			sheets,
			records: filteredRecords.value,
			products: productReportRows.value,
			customers: customerReportRows.value,
			kpis: kpiSummary.value,
			filters: appliedFilters,
		})
		showToast(`Exported ${sheets.length} worksheet(s) to Excel`, 'success')
	} catch (err: any) {
		showToast(err?.message || 'Excel export failed', 'error')
	}
}

function exportCurrentSheetCsv() {
	const filename = `TolaRetail_${activeCategory.value}_${toLocalIsoDate(new Date())}.csv`
	exportRowsCsv(
		filename,
		tableData.value.columns,
		tableData.value.rows.map((r) => r.map((c) => c.text)),
	)
	showToast(`Exported ${categoryMeta.value.label} CSV`, 'success')
}

function handlePrint() {
	window.print()
}

function handleExportPdf() {
	showToast('Opening print dialog — choose "Save as PDF"', 'info')
	setTimeout(() => window.print(), 200)
}

async function loadData() {
	loading.value = true
	loadError.value = ''
	try {
		const [_, productsRes] = await Promise.allSettled([
			orderStore.handleReportOrderProduct(),
			getAllProduct(),
		])
		if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value?.data)) {
			productsCatalog.value = productsRes.value.data
		}
	} catch (err: any) {
		loadError.value = err?.message || 'Could not load report data.'
	} finally {
		loading.value = false
	}
}

onMounted(loadData)
onBeforeUnmount(() => clearTimeout(toastTimer))
</script>

<template>
	<div class="w-full min-w-0 space-y-6 px-3 sm:px-6 pb-10">
		<!-- Header -->
		<header class="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-5 dark:border-white/10">
			<div class="min-w-0">
				<p class="font-label text-base font-bold uppercase tracking-[0.14em] text-primary">
					Admin Analytics
				</p>
				<h1 class="mt-1 font-headline text-2xl sm:text-3xl font-bold tracking-tight text-on-surface dark:text-slate-100">
					Reports &amp; Analytics
				</h1>
				<p class="mt-1 text-base text-on-surface-variant dark:text-slate-400">
					Real-time e-commerce telemetry and multi-sheet Excel reporting
				</p>
			</div>

			<div class="no-print flex flex-wrap items-center gap-2">
				<button
					type="button"
					:disabled="loading"
					@click="loadData"
					class="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-white px-3.5 py-2 text-base font-semibold text-on-surface hover:border-brand-green cursor-pointer disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
				>
					<RefreshCw :size="18" :class="loading && 'animate-spin'" aria-hidden="true" />
					<span>Refresh</span>
				</button>

				<button
					type="button"
					@click="handlePrint"
					class="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-white px-3.5 py-2 text-base font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
				>
					<Printer :size="18" aria-hidden="true" />
					<span class="hidden sm:inline">Print</span>
				</button>

				<button
					type="button"
					@click="handleExportPdf"
					class="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-white px-3.5 py-2 text-base font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
				>
					<FileText :size="18" aria-hidden="true" />
					<span class="hidden sm:inline">Export PDF</span>
				</button>

				<!-- Split Excel Export Button -->
				<div class="relative inline-flex items-center">
					<button
						type="button"
						@click="runExcelExport(['summary', 'sales', 'orders', 'products', 'customers', 'payments'])"
						class="inline-flex items-center gap-2 rounded-l-lg bg-color hover-bg-color px-4 py-2 text-base font-semibold text-white cursor-pointer"
					>
						<FileSpreadsheet :size="18" aria-hidden="true" />
						<span>Export Excel</span>
					</button>
					<button
						type="button"
						aria-label="More export options"
						@click="exportMenuOpen = !exportMenuOpen"
						class="inline-flex items-center justify-center rounded-r-lg border-l border-white/25 bg-color hover-bg-color px-2.5 py-2 text-white cursor-pointer"
					>
						<ChevronDown :size="18" aria-hidden="true" />
					</button>

					<div
						v-if="exportMenuOpen"
						class="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-outline-variant bg-white py-2 shadow-xl dark:border-white/10 dark:bg-[#111318]"
					>
						<button
							type="button"
							@click="runExcelExport(['summary', 'sales', 'orders', 'products', 'customers', 'payments'])"
							class="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-base text-on-surface hover:bg-surface-container-low cursor-pointer dark:text-slate-200 dark:hover:bg-white/5"
						>
							<FileSpreadsheet :size="18" class="text-primary" aria-hidden="true" />
							<span>Export All Reports (.xls)</span>
						</button>
						<button
							type="button"
							@click="exportMenuOpen = false; exportModalRef?.open()"
							class="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-base text-on-surface hover:bg-surface-container-low cursor-pointer dark:text-slate-200 dark:hover:bg-white/5"
						>
							<ListChecks :size="18" class="text-primary" aria-hidden="true" />
							<span>Select Worksheets…</span>
						</button>
						<div class="my-1.5 border-t border-outline-variant dark:border-white/10" />
						<button
							v-for="cat in categoryKeys"
							:key="cat"
							type="button"
							@click="runExcelExport(['summary', cat])"
							class="block w-full px-4 py-2 text-left text-base text-on-surface-variant hover:bg-surface-container-low cursor-pointer dark:text-slate-400 dark:hover:bg-white/5"
						>
							Export {{ CATEGORY_META[cat].label }}
						</button>
					</div>
				</div>
			</div>
		</header>

		<!-- Error Notice -->
		<div
			v-if="loadError"
			role="alert"
			class="rounded-xl border border-error bg-error-container p-4 text-base font-medium text-error"
		>
			{{ loadError }}
		</div>

		<!-- Horizontal Report Modules Bar (integrates cleanly with the existing Admin Sidebar) -->
		<nav aria-label="Report modules" class="no-print flex flex-wrap gap-2">
			<button
				v-for="cat in categoryKeys"
				:key="cat"
				type="button"
				@click="selectCategory(cat)"
				:class="[
					'inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-base font-semibold transition-colors cursor-pointer',
					activeCategory === cat
						? 'border-transparent bg-color text-white shadow-sm'
						: 'border-outline-variant bg-white text-on-surface-variant hover:border-brand-green hover:text-primary dark:border-white/10 dark:bg-[#111318] dark:text-slate-300',
				]"
			>
				<component :is="CATEGORY_META[cat].icon" :size="18" aria-hidden="true" />
				<span>{{ CATEGORY_META[cat].label }}</span>
			</button>
		</nav>

		<!-- Filters Bar -->
		<ReportFiltersBar
			:filters="draftFilters"
			:statuses="availableStatuses"
			:payment-methods="availableMethods"
			:categories="availableCategories"
			:match-count="filteredRecords.length"
			@update:filters="updateDraftFilters"
			@preset="applyPreset"
			@apply="applyFilters"
			@reset="resetFilters"
		/>

		<!-- 8 Executive KPI Cards (2 clean rows using AnalysisStatCards) -->
		<section aria-label="Executive summary metrics" class="space-y-4">
			<AnalysisStatCards :items="primaryKpis" />
			<AnalysisStatCards :items="secondaryKpis" />
		</section>

		<!-- 5 Interactive Charts -->
		<ReportChartsGrid :records="filteredRecords" :products="productReportRows" />

		<!-- Detailed Report Table -->
		<ReportDataTable
			:category="activeCategory"
			:title="categoryMeta.title"
			:subtitle="categoryMeta.subtitle"
			:tabs="categoryMeta.tabs"
			:active-tab="activeSubTab"
			:columns="tableData.columns"
			:rows="tableData.rows"
			:loading="loading"
			:page="page"
			:page-size="pageSize"
			@select-tab="selectSubTab"
			@page="page = $event"
			@export-sheet="exportCurrentSheetCsv"
			@reset-filters="resetFilters"
		/>

		<!-- Worksheet Selection Modal -->
		<ReportExportModal ref="exportModalRef" @confirm="runExcelExport" />

		<!-- Toast -->
		<div
			v-if="toastMessage"
			role="status"
			:class="[
				'no-print fixed bottom-5 right-5 z-50 rounded-xl px-5 py-3 text-base font-semibold text-white shadow-lg',
				toastType === 'error' ? 'bg-error' : toastType === 'info' ? 'bg-slate-800' : 'bg-color',
			]"
		>
			{{ toastMessage }}
		</div>
	</div>
</template>

<style scoped>
@media print {
	.no-print {
		display: none !important;
	}
}
</style>
