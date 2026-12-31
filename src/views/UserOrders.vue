<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
	ChevronLeft, HelpCircle, Phone, MessageSquare, Check, ChevronRight, Package, ShieldCheck,
	Clock, Hash, CreditCard, MapPin, Home, LayoutGrid, ShoppingCart, FileText, User, Truck,
	AlertTriangle, RotateCcw, Ban, DollarSign, Box, Navigation, Loader2,
} from 'lucide-vue-next'
import { useRouter, useRoute } from 'vue-router'
import { useOrderIteamStore } from '../stores/OrderIteam.store'
import { useAuthStore } from '../stores/auth.store'
import { orderNotificationService } from '../services/orderNotificationService'
import type { OrderStatus, ReportOrderProduct } from '../types/orderProduct'

/*  Router & Stores                                                    */

const router = useRouter()
const route = useRoute()
const navigate = (path: string) => router.push(path)

const orderItemStore = useOrderIteamStore()
const session = useAuthStore()

const bannerUrl = 'https://i.pinimg.com/736x/15/42/96/15429691dabd8081a21903547fb9939f.jpg'

import type {
	DetailCard,
	OrderView,
	OrderViewItem as OrderItem,
	ProductStatusInfo,
	TimelineStep,
} from '../types/orderProduct'

/*  Reactive State                                                     */

const allRows = ref<ReportOrderProduct[]>([])
const mapFailed = ref(false)
const isLoading = ref(false)
const imageFailed = ref<Record<string, boolean>>({})

/*  Image Error Handlers                                               */

function onMapError() {
	mapFailed.value = true
}

function onThumbnailError(productId: string) {
	imageFailed.value[productId] = true
}

/*  Helpers                                                            */

function money(val: unknown): string {
	const n = Number(val)
	return (Number.isFinite(n) ? n : 0).toFixed(2)
}

function getInitials(name: string): string {
	return name
		.split(' ')
		.map((w) => w[0])
		.filter(Boolean)
		.join('')
		.toUpperCase()
		.slice(0, 2)
}

function formatDate(iso?: string): string {
	if (!iso) return '—'
	const d = new Date(iso)
	if (Number.isNaN(d.getTime())) return '—'
	return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

// Safe timestamp: invalid/missing dates sort as "oldest" (-Infinity) instead
// of silently breaking the "most recent" comparison.
function safeTime(iso?: string): number {
	if (!iso) return -Infinity
	const t = new Date(iso).getTime()
	return Number.isNaN(t) ? -Infinity : t
}

// Pulls the trailing digits out of an order number like "TLK000043" -> 43,
// used as a deterministic tiebreaker when dates are equal/invalid.
function orderNumberSortKey(orderNumber?: string): number {
	if (!orderNumber) return -Infinity
	const match = orderNumber.match(/(\d+)\s*$/)
	return match ? Number(match[1]) : -Infinity
}

/*  Order Selection                                                    */
/* The API returns one row per product. Group rows by order and select
 * the requested order, or the most recent order regardless of status. */

const requestedOrderKey = computed(() => {
	const p = route.params.orderId ?? route.params.orderNumber ?? route.query.orderId ?? route.query.orderNumber
	return typeof p === 'string' ? p : Array.isArray(p) ? p[0] : undefined
})

const manualSelectedOrderId = ref<string | null>(null)

const ordersById = computed(() => {
	const map = new Map<string, ReportOrderProduct[]>()
	for (const row of allRows.value) {
		if (!map.has(row.orderId)) map.set(row.orderId, [])
		map.get(row.orderId)!.push(row)
	}
	return map
})

// Select the latest order regardless of whether it is delivered or cancelled.
const mostRecentAnyOrderId = computed(() => {
	let latest: ReportOrderProduct | undefined
	for (const row of allRows.value) {
		if (!latest) {
			latest = row
			continue
		}
		const rowTime = safeTime(row.orderDate)
		const latestTime = safeTime(latest.orderDate)
		if (
			rowTime > latestTime ||
			(rowTime === latestTime && orderNumberSortKey(row.orderNumber) > orderNumberSortKey(latest.orderNumber))
		) {
			latest = row
		}
	}
	return latest?.orderId
})

const selectedOrderRows = computed<ReportOrderProduct[]>(() => {
	if (!allRows.value.length) return []

	if (manualSelectedOrderId.value) {
		const byManual = ordersById.value.get(manualSelectedOrderId.value)
		if (byManual?.length) return byManual
	}

	if (requestedOrderKey.value) {
		const byId = ordersById.value.get(requestedOrderKey.value)
		if (byId?.length) return byId
		const byNumber = allRows.value.filter((r) => r.orderNumber === requestedOrderKey.value)
		if (byNumber.length) return byNumber
	}

	const latestId = mostRecentAnyOrderId.value
	return latestId ? ordersById.value.get(latestId) ?? [] : []
})

const firstRow = computed(() => selectedOrderRows.value[0])

/*  Derived Customer / Order Info                                      */

const profileName = computed(() => {
	const user = session.user
	return [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim()
})
const customerName = computed(() => {
	const orderName = firstRow.value?.username?.trim()
	return orderName || profileName.value || session.user?.email || 'Guest'
})
const customerAvatar = computed(() => session.userAvatar || session.user?.avatar || '')
const customerInitials = computed(() => getInitials(customerName.value) || 'GU')
const orderNumber = computed(() => firstRow.value?.orderNumber)
const orderStatus = computed<OrderStatus | null>(() => firstRow.value?.orderStatus ?? null)
const paymentStatus = computed(() => {
	const raw = firstRow.value?.paymentStatus
	return raw ? String(raw).trim().toUpperCase() : null
})

function excludePendingPayments(rows: ReportOrderProduct[] = []): ReportOrderProduct[] {
	return rows.filter(
		(row) => String(row.paymentStatus || '').trim().toUpperCase() !== 'PENDING',
	)
}

function paymentBadgeClass(status?: string | null): string {
	switch (String(status || '').trim().toUpperCase()) {
		case 'PAID': return 'bg-emerald-50 text-emerald-700'
		case 'PROCESSING': return 'bg-indigo-50 text-indigo-700'
		case 'FAILED':
		case 'CANCELLED': return 'bg-red-50 text-red-700'
		case 'REFUNDED': return 'bg-purple-50 text-purple-700'
		case 'PENDING': return 'bg-amber-50 text-amber-700'
		default: return 'bg-slate-100 text-slate-600'
	}
}

function paymentTextClass(status?: string | null): string {
	switch (String(status || '').trim().toUpperCase()) {
		case 'PAID': return 'text-emerald-700'
		case 'PROCESSING': return 'text-indigo-700'
		case 'FAILED':
		case 'CANCELLED': return 'text-red-700'
		case 'REFUNDED': return 'text-purple-700'
		case 'PENDING': return 'text-amber-700'
		default: return 'text-slate-600'
	}
}

function paymentDotClass(status?: string | null): string {
	switch (String(status || '').trim().toUpperCase()) {
		case 'PAID': return 'bg-green-500'
		case 'PROCESSING': return 'bg-indigo-500'
		case 'FAILED':
		case 'CANCELLED': return 'bg-red-500'
		case 'REFUNDED': return 'bg-purple-500'
		case 'PENDING': return 'bg-amber-500'
		default: return 'bg-slate-400'
	}
}
const paymentMethodName = computed(() => firstRow.value?.paymentMethodName ?? firstRow.value?.paymentMethod ?? null)
const orderDate = computed(() => firstRow.value?.orderDate)

const orderTotal = computed(() =>
	selectedOrderRows.value.reduce((sum, r) => sum + (Number(r.totalPrice) || 0), 0)
)
const visibleOrderItems = computed(() => allRows.value
	.filter((row) => String(row.orderStatus || '').trim().toUpperCase() !== 'DELIVERED')
	.map((row) => ({
		item: {
			productId: row.productId,
			productName: row.productName,
			imageUrl: row.imageUrl,
			totalPrice: row.totalPrice,
			quantity: row.quantity,
			initials: getInitials(row.productName || ''),
			categoryName: row.categoryName || '',
			brandName: row.brandName || '',
		},
		row,
	})))
const visibleOrderItemCount = computed(() => visibleOrderItems.value.length)


/*  Order Label                                                        */

const orderLabel = computed(() => {
	if (orderNumber.value) return `ORDER #${orderNumber.value}`
	return 'ORDER DETAIL'
})

/*  Delivery Data (mock when API lacks it)                           */

const showCourier = computed(() => {
	const s = orderStatus.value
	return s === 'SHIPPING' || s === 'DELIVERED'
})

const deliveryAddress = computed(() => {
	const savedAddress = session.user?.addresses?.find((address) => address.isDefault)?.address
		|| session.user?.addresses?.[0]?.address
	return firstRow.value?.address?.trim() || savedAddress || session.user?.address || ''
})
const showDeliveryInfo = computed(() => showCourier.value && Boolean(
	deliveryAddress.value || firstRow.value?.trackingNumber || firstRow.value?.estimatedArrival
))

/*  Status Config                                                      */

const statusMeta = computed(() => {
	switch (orderStatus.value) {
		case 'PENDING':
			return { badgeText: 'Pending', badgeClasses: 'bg-amber-50 text-amber-700', badgeIcon: Clock }
		case 'PROCESSING':
			return { badgeText: 'Processing', badgeClasses: 'bg-indigo-50 text-indigo-700', badgeIcon: Box }
		case 'SHIPPING':
			return { badgeText: 'In Transit', badgeClasses: 'bg-emerald-50 text-emerald-700', badgeIcon: Truck }
		case 'DELIVERED':
			return { badgeText: 'Delivered', badgeClasses: 'bg-color text-green-700', badgeIcon: Check }
		case 'CANCELLED':
			return { badgeText: 'Cancelled', badgeClasses: 'bg-red-50 text-red-700', badgeIcon: Ban }
		case 'REFUNDED':
			return { badgeText: 'Refunded', badgeClasses: 'bg-purple-50 text-purple-700', badgeIcon: RotateCcw }
		default:
			return { badgeText: 'Unknown', badgeClasses: 'bg-slate-100 text-slate-600', badgeIcon: AlertTriangle }
	}
})

/*  Timeline Builder                                                   */

function buildTimeline(status: OrderStatus | null): TimelineStep[] {
	if (!status || status === 'PENDING') {
		return [
			{ label: 'Delivered', description: 'Package signed and received', done: false },
			{ label: 'Out for Delivery', description: 'Courier is on the way to your location', done: false },
			{ label: 'Shipped', description: 'Left the fulfillment center', done: false },
			{ label: 'Order Confirmed', description: "We've received your order", timestamp: 'Pending', done: true, active: true },
		]
	}

	if (status === 'PROCESSING') {
		return [
			{ label: 'Delivered', description: 'Package signed and received', done: false },
			{ label: 'Out for Delivery', description: 'Courier is on the way to your location', done: false },
			{ label: 'Shipped', description: 'Left the fulfillment center', done: false },
			{ label: 'Processing', description: 'Being prepared at our fulfillment center', timestamp: 'In progress', done: true, active: true },
			{ label: 'Order Confirmed', description: "We've received your order", done: true },
		]
	}

	if (status === 'SHIPPING') {
		return [
			{ label: 'Delivered', description: 'Package signed and received', done: false },
			{ label: 'Out for Delivery', description: 'Courier is on the way to your location', timestamp: 'In transit', done: false, active: true },
			{ label: 'Shipped', description: 'Left the fulfillment center', timestamp: 'Earlier today', done: true },
			{ label: 'Order Confirmed', description: "We've received your order", done: true },
		]
	}

	if (status === 'DELIVERED') {
		return [
			{ label: 'Delivered', description: 'Package signed and received', timestamp: 'Today, 2:30 PM', done: true, active: true },
			{ label: 'Out for Delivery', description: 'Courier was on the way to your location', done: true },
			{ label: 'Shipped', description: 'Left the fulfillment center', done: true },
			{ label: 'Order Confirmed', description: "We've received your order", done: true },
		]
	}

	if (status === 'CANCELLED') {
		return [
			{ label: 'Cancelled', description: 'This order has been cancelled', timestamp: 'See details', done: false, active: true },
			{ label: 'Order Confirmed', description: "We've received your order", done: true },
		]
	}

	if (status === 'REFUNDED') {
		return [
			{ label: 'Refunded', description: 'Refund processed to original payment method', timestamp: 'Completed', done: false, active: true },
			{ label: 'Returned', description: 'Item returned to sender', done: false },
			{ label: 'Delivered', description: 'Package was delivered', done: true },
			{ label: 'Shipped', description: 'Left the fulfillment center', done: true },
			{ label: 'Order Confirmed', description: "We've received your order", done: true },
		]
	}

	return []
}

/*  Status Title & Description                                         */

function getStatusTitle(status: OrderStatus | null): string {
	switch (status) {
		case 'PENDING': return 'Order Pending'
		case 'PROCESSING': return 'Processing Order'
		case 'SHIPPING': return 'Out for Delivery'
		case 'DELIVERED': return 'Delivered'
		case 'CANCELLED': return 'Order Cancelled'
		case 'REFUNDED': return 'Order Refunded'
		default: return 'Order Details'
	}
}

function getStatusDescription(status: OrderStatus | null): string {
	switch (status) {
		case 'PENDING': return 'Your order is awaiting confirmation. We will notify you once it is approved.'
		case 'PROCESSING': return 'Your order is being processed at our fulfillment center. Hang tight!'
		case 'SHIPPING': return 'Your package is on the move. Track its journey in real-time below.'
		case 'DELIVERED': return 'Your package has been delivered. Thank you for shopping with us!'
		case 'CANCELLED': return 'This order was cancelled. Contact support if you need assistance.'
		case 'REFUNDED': return 'A refund has been issued to your original payment method.'
		default: return 'View your order status and tracking information below.'
	}
}

/*  Product Status & Information Modal Handler                         */

const isProductInfoModalOpen = ref(false)
const selectedProductInfo = ref<ProductStatusInfo | null>(null)
const showOrderItems = ref(false)

function openProductInfoModal(item: OrderItem, row?: ReportOrderProduct) {
	const matchingRow = row || selectedOrderRows.value.find((r) => r.productId === item.productId)
	selectedProductInfo.value = {
		productId: item.productId,
		productName: item.productName,
		imageUrl: item.imageUrl,
		quantity: item.quantity,
		totalPrice: item.totalPrice,
		orderNumber: matchingRow?.orderNumber || orderNumber.value || '—',
		orderStatus: matchingRow?.orderStatus || orderStatus.value || 'PENDING',
		paymentStatus: matchingRow?.paymentStatus || paymentStatus.value || 'UNPAID',
		paymentMethodName: matchingRow?.paymentMethodName || matchingRow?.paymentMethod || paymentMethodName.value || '—',
		orderDate: matchingRow?.orderDate || orderDate.value || '',
		username: matchingRow?.username || customerName.value || 'Customer',
		categoryName: item.categoryName || matchingRow?.categoryName || '',
		brandName: item.brandName || matchingRow?.brandName || '',
	}
	isProductInfoModalOpen.value = true
}

function closeProductInfoModal() {
	isProductInfoModalOpen.value = false
	selectedProductInfo.value = null
}

function getProductStatusMeta(status?: OrderStatus | null) {
	switch ((status || '').toUpperCase()) {
		case 'PENDING':
			return {
				title: 'Pending Confirmation',
				description: 'Order placed and awaiting verification.',
				badgeClasses: 'bg-amber-50 text-amber-800 border-amber-200',
				step: 1,
			}
		case 'PROCESSING':
			return {
				title: 'Processing Order',
				description: 'Item is being inspected, packaged, and labeled for dispatch.',
				badgeClasses: 'bg-indigo-50 text-indigo-800 border-indigo-200',
				step: 2,
			}
		case 'SHIPPING':
			return {
				title: 'Out for Delivery / In Transit',
				description: 'Courier has picked up your package and is on the way to you.',
				badgeClasses: 'bg-emerald-50 text-emerald-800 border-emerald-200',
				step: 3,
			}
		case 'DELIVERED':
			return {
				title: 'Delivered',
				description: 'Package has been signed and received.',
				badgeClasses: 'bg-green-50 text-green-800 border-green-200',
				step: 4,
			}
		case 'CANCELLED':
			return {
				title: 'Order Cancelled',
				description: 'This item order was cancelled.',
				badgeClasses: 'bg-rose-50 text-rose-800 border-rose-200',
				step: 0,
			}
		case 'REFUNDED':
			return {
				title: 'Refund Processed',
				description: 'Amount refunded to original payment method.',
				badgeClasses: 'bg-purple-50 text-purple-800 border-purple-200',
				step: 0,
			}
		default:
			return {
				title: 'Active Order',
				description: 'Order details and current status.',
				badgeClasses: 'bg-slate-50 text-slate-800 border-slate-200',
				step: 1,
			}
	}
}

/*  Main Order Computed Object                                         */

const order = computed<OrderView>(() => {
	const status = orderStatus.value

	const items: OrderItem[] = selectedOrderRows.value.map((row) => ({
		productId: row.productId,
		productName: row.productName,
		imageUrl: row.imageUrl,
		totalPrice: row.totalPrice,
		quantity: row.quantity,
		initials: getInitials(row.productName),
		categoryName: row.categoryName || (row as any).category?.name || (row as any).product?.categoryName || '',
		brandName: row.brandName || (row as any).brand?.name || (row as any).product?.brandName || '',
	}))



	const details: DetailCard[] = [
		{ label: 'Total Amount', value: `$${money(orderTotal.value)}`, icon: CreditCard },
		{ label: 'Items', value: `${visibleOrderItemCount.value} product${visibleOrderItemCount.value !== 1 ? 's' : ''}`, icon: Package },
		{ label: 'Order Status', value: status ?? 'Unknown', icon: ShieldCheck },
		{ label: 'Order No.', value: orderNumber.value ?? '—', icon: Hash },
		{ label: 'Order Date', value: formatDate(orderDate.value), icon: Clock },
		{
			label: 'Payment',
			value: paymentMethodName.value && paymentStatus.value
				? `${paymentMethodName.value} · ${paymentStatus.value}`
				: paymentStatus.value || paymentMethodName.value || '—',
			icon: DollarSign,
		},
	]

	if (showCourier.value) {
		if (firstRow.value?.trackingNumber) {
			details.push({ label: 'Tracking No.', value: firstRow.value.trackingNumber, icon: Navigation })
		}
		if (firstRow.value?.estimatedArrival) {
			details.push({ label: 'Estimated Arrival', value: firstRow.value.estimatedArrival, icon: Clock })
		}
		if (deliveryAddress.value) {
			details.push({ label: 'Delivery To', value: deliveryAddress.value, icon: MapPin })
		}
		if (firstRow.value?.courierName) {
			details.push({ label: 'Courier', value: firstRow.value.courierName, icon: User })
		}
	} else {
		details.push({ label: 'Customer', value: customerName.value, icon: User })
	}

	return {
		id: orderNumber.value ?? '—',
		statusTitle: getStatusTitle(status),
		statusDescription: getStatusDescription(status),
		timeline: buildTimeline(status),
		items,
		details,
	}
})

/*  Step Dot Class Helper                                              */

function stepDotClass(step: TimelineStep): string {
	if (step.done) return 'bg-green-600'
	if (step.active) return 'bg-amber-500'
	return 'bg-slate-200'
}

/*  Bottom Tabs                                                        */

const tabs = [
	{ name: 'Home', icon: Home, active: false },
	{ name: 'Categories', icon: LayoutGrid, active: false },
	{ name: 'Cart', icon: ShoppingCart, active: false },
	{ name: 'Orders', icon: FileText, active: true },
	{ name: 'Account', icon: User, active: false },
]

/* ------------------------------------------------------------------ */
/*  Lifecycle                                                          */
let cleanupOrderListener: (() => void) | null = null

onMounted(async () => {
	// Ensure auth is initialized (covers Android case where Pinia state is fresh)
	if (!session.authReady) {
		await session.initAuth()
	}

	const userId = (route.params.userId as string)
		|| (route.query.userId as string)
		|| session.userId
		|| session.user?.id
		|| (session.user as any)?.userId

	// console.log("Current user ID:", userId)

	// Listen for live status changes
	cleanupOrderListener = orderNotificationService.onOrderUpdated((payload) => {
		const targetId = payload.orderId
		const updatedStatus = (payload.status || payload.orderStatus) as OrderStatus
		if (targetId && updatedStatus) {
			const found = allRows.value.find(r => r.orderId === targetId)
			if (found) {
				found.orderStatus = updatedStatus
			} else if (userId) {
				// Re-fetch to ensure fresh data
				orderItemStore.handleGetReportOrderByuserId(userId).then((res) => {
					allRows.value = excludePendingPayments(res.data ?? [])
				})
			}
		}
	})

	if (!userId) {
		console.warn("No user ID found — user may not be logged in")
		allRows.value = []
		return
	}

	isLoading.value = true
	try {
		const result = await orderItemStore.handleGetReportOrderByuserId(userId)
		allRows.value = excludePendingPayments(result.data)
	} catch (err) {
		console.error("Failed to load order report:", err)
		allRows.value = []
	} finally {
		isLoading.value = false
	}
})

onUnmounted(() => {
	if (cleanupOrderListener) {
		cleanupOrderListener()
		cleanupOrderListener = null
	}
})
const customerAvatarFailed = ref(false)
</script>

<template>
	<!-- Sticky Map/Courier Header Panel Deck -->
	<header class="relative h-87.5 w-full overflow-hidden">
		<template v-if="!mapFailed">
			<!-- Blurred copy fills the empty sides -->
			<img :src="bannerUrl" alt="" aria-hidden="true"
				class="absolute inset-0 h-full w-full object-cover blur-2xl scale-110" />

			<!-- Whole picture, ending above the profile bar -->
			<img :src="bannerUrl" alt="Customer service" fetchpriority="high"
				class="absolute inset-x-0 top-0 h-70 w-full object-contain" @error="onMapError" />
		</template>
		<div v-else class="absolute inset-0 bg-linear-to-br from-[#eef1f6] to-[#e3e8f0]" />

		<!-- Back and help buttons -->
		<div class="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 py-2">
			<button type="button" @click="navigate('/inventory')" aria-label="Go back"
				class="h-9 w-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center hover:shadow-md active:scale-95 transition">
				<ChevronLeft aria-hidden="true" class="h-5 w-5 text-slate-700" />
			</button>
			<button type="button" aria-label="Help"
				class="h-9 w-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:shadow-md transition">
				<HelpCircle aria-hidden="true" class="h-5 w-5 text-slate-700" />
			</button>
		</div>

		<!-- Floating customer profile bar -->
		<div class="absolute bottom-3 inset-x-4 z-20">
			<div class="bg-white/95 backdrop-blur rounded-md px-4 py-2 flex items-center gap-4">
				<img v-if="customerAvatar && !customerAvatarFailed" :src="customerAvatar" :alt="customerName"
					class="h-9 w-9 rounded-full object-cover shrink-0 ring-2 ring-white"
					@error="customerAvatarFailed = true" />
				<div v-else
					class="h-9 w-9 rounded-full bg-green-50 flex items-center justify-center shrink-0 ring-2 ring-white text-xs font-bold text-green-700">
					{{ customerInitials }}
				</div>
				<div class="flex-1 min-w-0">
					<p class="text-base text-slate-400 font-medium uppercase tracking-wider">Customer</p>
					<p class="text-xs font-bold text-green-700 truncate leading-tight">{{ customerName }}</p>
				</div>

				<button type="button" @click="navigate('/chart')" aria-label="Open chat"
					class="h-8 w-8 rounded-full bg-green-600 flex items-center justify-center shrink-0 hover:bg-green-700 transition">
					<MessageSquare aria-hidden="true" class="h-3.5 w-3.5 text-white" />
				</button>
			</div>
		</div>
	</header>

	<!-- Loading -->
	<div v-if="isLoading" class="flex-1 flex flex-col items-center justify-center gap-2 text-slate-400">
		<Loader2 aria-hidden="true" class="h-6 w-6 animate-spin text-green-600" />
		<p class="text-xs font-medium">Loading order…</p>
	</div>

	<!-- Not found or No Orders -->
	<div v-else-if="!selectedOrderRows.length"
		class="flex-1 flex flex-col items-center justify-center gap-3 text-slate-400 px-6 text-center py-16">
		<div class="w-14 h-14 rounded-2xl bg-emerald-50 text-green-500 flex items-center justify-center shadow-xs">
			<Package aria-hidden="true" class="h-7 w-7 text-green-500" />
		</div>
		<div class="space-y-1 max-w-xs">
			<p class="text-sm font-bold text-slate-800">
				{{ allRows.length === 0 ? 'No Orders Found' : 'Order Not Selected' }}
			</p>
			<p class="text-xs text-slate-400 leading-relaxed">
				{{ allRows.length === 0 ? "You haven’t placed any orders yet. Discover our latest skincareproducts!"
					: "Select an order from the list above to view full details." }}
			</p>
		</div>
		<button v-if="allRows.length === 0" @click="navigate('/inventory')"
			class="mt-2 btn btn-sm bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-bold px-4 shadow-xs cursor-pointer active:scale-95 transition">
			Browse Products
		</button>
		<button v-else-if="allRows.length > 0" @click="manualSelectedOrderId = allRows[0].orderId"
			class="mt-2 btn btn-sm bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-bold px-4 shadow-xs cursor-pointer active:scale-95 transition">
			View Latest Order
		</button>
	</div>

	<!-- Interactive Scroll Workspace Content Blocks Grid Layout -->
	<div v-else
		class="flex-1 overflow-y-auto px-4 pt-6 pb-28 space-y-5 md:grid md:grid-cols-[1.1fr_1fr] md:gap-8 md:space-y-0 md:px-8 no-scrollbar">
		<div>
			<span
				class="inline-flex items-center gap-1 rounded-full text-base font-bold px-2.5 py-1 uppercase tracking-wider"
				:class="statusMeta.badgeClasses">
				<component :is="statusMeta.badgeIcon" class="h-3 w-3" />
				{{ statusMeta.badgeText }}
			</span>

			<h2 class="mt-2 text-xl font-bold text-slate-900 tracking-tight">{{ order.statusTitle }}</h2>
			<p class="mt-1 text-xs text-slate-400 leading-relaxed md:max-w-sm">
				{{ order.statusDescription }}
			</p>

			<!-- Logistics Timeline Trace Block -->
			<ol class="mt-5">
				<li v-for="(step, i) in order.timeline" :key="step.label" class="relative pl-7 pb-5 last:pb-0">
					<span v-if="i < order.timeline.length - 1" class="absolute left-2.25 top-5 w-px h-full"
						:class="step.done ? 'bg-green-600' : 'bg-slate-200'" />
					<span
						class="absolute left-0 top-0.5 h-4.5 w-4.5 rounded-md flex items-center justify-center border-2 border-white"
						:class="stepDotClass(step)">
						<Check aria-hidden="true" v-if="step.done" class="h-2.5 w-2.5 text-white" />
						<span v-else class="h-1.5 w-1.5 rounded-md bg-white" />
					</span>

					<p class="text-sm font-bold leading-tight"
						:class="step.done ? 'text-green-600' : step.active ? 'text-amber-600' : 'text-slate-400'">
						{{ step.label }}
					</p>
					<p class="text-xs leading-snug mt-0.5"
						:class="step.done ? 'text-slate-500' : step.active ? 'text-slate-500' : 'text-slate-400'">
						{{ step.description }}
					</p>
					<p v-if="step.timestamp" class="text-base font-mono mt-0.5 font-semibold text-slate-400"
						:class="{ 'text-green-600': step.done && !step.active, 'text-amber-600': step.active }">
						{{ step.timestamp }}
					</p>
				</li>
			</ol>
		</div>

		<!-- Package Details Grid Container Frame Block -->
		<div class="space-y-3">
			<!-- Delivery Info Banner (only show values supplied by the order/profile) -->
			<div v-if="showDeliveryInfo" class="bg-white border border-slate-100 rounded-md p-4 space-y-2">
				<p class="text-base font-bold tracking-wider text-indigo-600 uppercase">Delivery Info</p>
				<div v-if="deliveryAddress" class="flex items-center gap-2">
					<MapPin aria-hidden="true" class="h-3.5 w-3.5 text-slate-400 shrink-0" />
					<p class="text-xs text-slate-700">{{ deliveryAddress }}</p>
				</div>
				<div v-if="firstRow?.courierPhone" class="flex items-center gap-2">
					<Phone aria-hidden="true" class="h-3.5 w-3.5 text-slate-400 shrink-0" />
					<p class="text-xs text-slate-700">{{ firstRow.courierPhone }}</p>
				</div>
			</div>

			<!-- Meta Fields Info Box Grid Matrices -->
			<div class="grid grid-cols-2 gap-2.5">
				<button v-for="detail in order.details" :key="detail.label" type="button"
					@click="detail.label === 'Items' && (showOrderItems = !showOrderItems)"
					:aria-expanded="detail.label === 'Items' ? showOrderItems : undefined"
					:aria-controls="detail.label === 'Items' ? 'order-items-panel' : undefined"
					:aria-label="detail.label === 'Items' ? `${showOrderItems ? 'Hide' : 'Select'} products, ${detail.value}` : undefined"
					:class="detail.label === 'Items' ? 'cursor-pointer hover:border-green-400 hover:bg-green-50/30 transition text-left relative' : 'text-left'"
					class="bg-white border border-slate-100 rounded-md p-2">
					<span class="h-7 w-7 rounded-lg bg-green-50/50 flex items-center justify-center">
						<component :is="detail.icon" class="h-3.5 w-3.5 text-green-600" aria-hidden="true" />
					</span>
					<p class="text-base text-slate-400 mt-2 leading-tight uppercase font-medium tracking-wide">
						{{ detail.label }}
					</p>
					<p class="text-xs font-bold text-slate-800 mt-0.5 truncate leading-tight">
						{{ detail.value }}
					</p>
					<ChevronRight aria-hidden="true" v-if="detail.label === 'Items'"
						class="absolute right-2 bottom-3 h-4 w-4 text-green-600 transition-transform"
						:class="{ 'rotate-90': showOrderItems }" />
				</button>
			</div>

			<!-- Show the selected order's products only after tapping its item count -->
			<div v-if="showOrderItems" id="order-items-panel" class="space-y-2">
				<p class="text-base font-semibold uppercase tracking-wider text-slate-400">All ordered products ·
					select
					one to view its order details</p>
				<button v-for="({ item, row }, index) in visibleOrderItems"
					:key="`${row.orderId}-${item.productId}-${index}`" type="button"
					@click="openProductInfoModal(item, row)"
					class="w-full bg-white rounded-xl border border-slate-100 px-3 py-3 flex items-center gap-3 text-left hover:border-green-500 transition">
					<img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.productName"
						class="h-10 w-10 rounded-lg object-cover bg-slate-50" />
					<span class="flex-1 min-w-0">
						<span class="block text-xs font-bold text-slate-800 truncate">{{ item.productName }}</span>
						<span class="block text-base text-slate-400">Order #{{ row.orderNumber }} · Qty {{
							item.quantity
						}} · ${{ money(item.totalPrice) }}</span>
						<span
							class="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-base font-semibold"
							:class="paymentBadgeClass(row.paymentStatus)">
							<span class="h-1.5 w-1.5 rounded-full" :class="paymentDotClass(row.paymentStatus)" />
							Payment {{ (row.paymentStatus || 'UNPAID').toUpperCase() }}
						</span>
					</span>
					<ChevronRight aria-hidden="true" class="h-4 w-4 text-slate-400 shrink-0" />
				</button>
			</div>
		</div>
	</div>

	<!-- Mobile Bottom Safe Navigation Deck Frame -->
	<nav
		class="fixed bottom-0 inset-x-0 bg-white border-t border-slate-100 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden z-30 shadow-lg">
		<ul class="flex items-stretch justify-between">
			<li v-for="tab in tabs" :key="tab.name" class="flex-1">
				<button class="w-full flex flex-col items-center gap-0.5 py-1 text-base font-medium transition"
					:class="tab.active ? 'text-green-600' : 'text-slate-400'">
					<component :is="tab.icon" class="h-4.5 w-4.5" />
					{{ tab.name }}
				</button>
			</li>
		</ul>
	</nav>

	<!-- Product Status & Information Modal Sheet -->
	<Teleport to="body">
		<Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0"
			enter-to-class="opacity-100" leave-active-class="transition duration-150 ease-in"
			leave-from-class="opacity-100" leave-to-class="opacity-0">
			<div v-if="isProductInfoModalOpen && selectedProductInfo"
				class="fixed inset-0 z-120 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
				@click.self="closeProductInfoModal">
				<div
					class="w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-slide-up">
					<!-- Modal Header -->
					<div
						class="px-6 pt-3.5 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/60">
						<div class="flex items-center gap-2">
							<span class="w-2 h-2 rounded-full bg-green-500"></span>
							<h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">
								Product Status & Info
							</h3>
						</div>
						<button type="button" @click="closeProductInfoModal"
							class="w-7 h-7 rounded-full bg-slate-200/80 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer text-xs font-bold leading-none"
							aria-label="Close">
							✕
						</button>
					</div>

					<div class="p-5 overflow-y-auto space-y-4 no-scrollbar">
						<!-- Product Card Hero -->
						<div class="flex items-center gap-3.5 bg-slate-50/80 p-3.5 rounded-md border border-slate-100">
							<img v-if="selectedProductInfo.imageUrl" :src="selectedProductInfo.imageUrl"
								:alt="selectedProductInfo.productName"
								class="w-16 h-16 rounded-xl object-cover bg-white border border-slate-200 shadow-2xs shrink-0" />
							<div v-else
								class="w-16 h-16 rounded-xl bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-sm shrink-0 uppercase">
								{{ selectedProductInfo.productName.slice(0, 2) }}
							</div>

							<div class="min-w-0 flex-1">
								<div class="flex items-center gap-1.5 flex-wrap mb-1">
									<span v-if="selectedProductInfo.brandName"
										class="text-base font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded uppercase">
										{{ selectedProductInfo.brandName }}
									</span>
									<span v-if="selectedProductInfo.categoryName"
										class="text-base font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
										{{ selectedProductInfo.categoryName }}
									</span>
								</div>
								<h4 class="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
									{{ selectedProductInfo.productName }}
								</h4>
								<div class="flex items-center gap-2 mt-1">
									<span class="text-xs font-bold text-green-500">
										${{ money(selectedProductInfo.totalPrice) }}
									</span>
									<span class="text-base text-slate-400 font-medium">
										Qty: {{ selectedProductInfo.quantity }}
									</span>
								</div>
							</div>
						</div>

						<!-- Status Alert Box -->
						<div class="p-3.5 rounded-md border flex flex-col gap-1.5"
							:class="getProductStatusMeta(selectedProductInfo.orderStatus).badgeClasses">
							<div class="flex items-center justify-between">
								<span class="text-xs font-bold uppercase tracking-wide">
									{{ getProductStatusMeta(selectedProductInfo.orderStatus).title }}
								</span>
								<span class="text-base font-bold px-2 py-0.5 rounded-full bg-white/90 shadow-2xs">
									{{ selectedProductInfo.orderStatus }}
								</span>
							</div>
							<p class="text-xs leading-relaxed opacity-90">
								{{ getProductStatusMeta(selectedProductInfo.orderStatus).description }}
							</p>
						</div>

						<!-- 4-Stage Progress Tracker -->
						<div class="py-1">
							<p class="text-[16px] font-bold uppercase tracking-wider mb-2">Order
								Progress</p>
							<div class="grid grid-cols-4 gap-1.5 text-center">
								<div v-for="(st, idx) in ['Confirmed', 'Processing', 'Shipping', 'Delivered']" :key="st"
									class="flex flex-col items-center gap-1">
									<div class="w-full h-2 rounded-md transition-colors"
										:class="idx + 1 <= getProductStatusMeta(selectedProductInfo.orderStatus).step ? 'bg-green-500' : 'bg-slate-200'">
									</div>
									<span class="text-base font-semibold truncate"
										:class="idx + 1 <= getProductStatusMeta(selectedProductInfo.orderStatus).step ? 'text-green-500' : 'text-slate-400'">
										{{ st }}
									</span>
								</div>
							</div>
						</div>

						<!-- Information Breakdown List -->
						<div class="space-y-1.5 pt-1">
							<p class="text-[16px] font-bold uppercase tracking-wider">Order
								Information</p>
							<div
								class="bg-slate-50/80 rounded-md p-4 border border-slate-100 divide-y divide-slate-100 text-[16px]">
								<div class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Order Number</span>
									<span class="font-mono font-bold text-slate-800">#{{
										selectedProductInfo.orderNumber
									}}</span>
								</div>
								<div v-if="selectedProductInfo.brandName"
									class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Brand</span>
									<span class="text-slate-800 font-semibold">{{ selectedProductInfo.brandName
									}}</span>
								</div>
								<div v-if="selectedProductInfo.categoryName"
									class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Category</span>
									<span class="text-slate-800 font-semibold">{{ selectedProductInfo.categoryName
									}}</span>
								</div>
								<div class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Order Date</span>
									<span class="text-slate-700 font-semibold">{{
										formatDate(selectedProductInfo.orderDate)
									}}</span>
								</div>
								<div class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Payment Method</span>
									<span class="text-slate-700 font-semibold">{{
										selectedProductInfo.paymentMethodName ||
										'—' }}</span>
								</div>
								<div class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Payment Status</span>
									<span class="inline-flex items-center gap-1.5 font-bold"
										:class="paymentTextClass(selectedProductInfo.paymentStatus)">
										<span class="w-1.5 h-1.5 rounded-full"
											:class="paymentDotClass(selectedProductInfo.paymentStatus)"></span>
										{{ (selectedProductInfo.paymentStatus || 'UNPAID').toUpperCase() }}
									</span>
								</div>
								<div class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Quantity</span>
									<span class="text-slate-800 font-bold">{{ selectedProductInfo.quantity }}
										item(s)</span>
								</div>
								<div class="flex items-center justify-between py-1.5">
									<span class="text-slate-500 font-medium">Subtotal</span>
									<span class="text-lg font-bold text-slate-900 tabular-nums">${{
										money(selectedProductInfo.totalPrice) }}</span>
								</div>
							</div>
						</div>
					</div>

					<!-- Modal Footer -->
					<div class="p-4 bg-white shrink-0">
						<button type="button" @click="closeProductInfoModal"
							class="w-full p-2 bg-color text-white rounded-md text-xs cursor-pointer transition">
							Close
						</button>
					</div>
				</div>
			</div>
		</Transition>
	</Teleport>
</template>
