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

/* ------------------------------------------------------------------ */
/*  Router & Stores                                                    */
/* ------------------------------------------------------------------ */

const router = useRouter()
const route = useRoute()
const navigate = (path: string) => router.push(path)

const orderItemStore = useOrderIteamStore()
const session = useAuthStore()

/* ------------------------------------------------------------------ */
/*  Types — matches the real "Order report retrieved successfully" API   */
/* ------------------------------------------------------------------ */

type OrderStatus = 'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED'

interface ReportOrderProduct {
	orderId: string
	orderNumber: string
	orderStatus: OrderStatus
	productId: string
	productName: string
	imageUrl: string
	quantity: number
	totalPrice: number
	paymentStatus: string | null
	paymentMethodId: string | null
	paymentMethodName: string | null
	userId: string
	username: string
	orderDate: string
	categoryName?: string
	categoryId?: string
	brandName?: string
	brandId?: string
}

interface TimelineStep {
	label: string
	description: string
	timestamp?: string
	done: boolean
	active?: boolean
}

interface DetailCard {
	label: string
	value: string
	icon: unknown
}

interface OrderItem {
	productId: string
	productName: string
	imageUrl: string
	totalPrice: number
	quantity: number
	initials: string
	categoryName?: string
	brandName?: string
}

interface OrderView {
	id: string
	statusTitle: string
	statusDescription: string
	timeline: TimelineStep[]
	items: OrderItem[]
	details: DetailCard[]
}

/* ------------------------------------------------------------------ */
/*  Reactive State                                                     */
/* ------------------------------------------------------------------ */

const allRows = ref<ReportOrderProduct[]>([])
const mapFailed = ref(false)
const isLoading = ref(false)
const imageFailed = ref<Record<string, boolean>>({})

/* ------------------------------------------------------------------ */
/*  Image Error Handlers                                               */

function onMapError() {
	mapFailed.value = true
}

function onThumbnailError(productId: string) {
	imageFailed.value[productId] = true
}

function onCourierImageError(e: Event) {
	const target = e.target as HTMLImageElement
	target.style.display = 'none'
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Order Selection                                                    */
/*  The API returns every order row for the user. Pick one by route    */
/*  param, otherwise the most recent order. Orders with status         */
/*  "DELIVERED" are considered complete and excluded from active view. */
/* ------------------------------------------------------------------ */

const requestedOrderKey = computed(() => {
	const p = route.params.orderId ?? route.params.orderNumber ?? route.query.orderId ?? route.query.orderNumber
	return typeof p === 'string' ? p : Array.isArray(p) ? p[0] : undefined
})

const manualSelectedOrderId = ref<string | null>(null)

// In-progress active orders (excluding DELIVERED and CANCELLED)
const activeRows = computed(() => {
	return allRows.value.filter((r) => {
		const s = (r.orderStatus || '').toUpperCase()
		return s !== 'DELIVERED' && s !== 'CANCELLED'
	})
})

const ordersById = computed(() => {
	const map = new Map<string, ReportOrderProduct[]>()
	for (const row of allRows.value) {
		if (!map.has(row.orderId)) map.set(row.orderId, [])
		map.get(row.orderId)!.push(row)
	}
	return map
})

// Safe timestamps + numeric orderNumber tiebreaker for latest active order
const mostRecentOrderId = computed(() => {
	let latest: ReportOrderProduct | undefined
	for (const row of activeRows.value) {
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

// Fallback to latest order among all orders (even if delivered/cancelled)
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

	// Prefer the most recent active order; fallback to most recent of all orders
	const fallbackId = mostRecentOrderId.value || mostRecentAnyOrderId.value
	return fallbackId ? ordersById.value.get(fallbackId) ?? [] : []
})

const activeOrderList = computed(() => {
	const list: { orderId: string; orderNumber: string; status: OrderStatus }[] = []
	for (const [orderId, rows] of ordersById.value.entries()) {
		if (rows.length > 0) {
			list.push({
				orderId,
				orderNumber: rows[0].orderNumber || orderId,
				status: rows[0].orderStatus,
			})
		}
	}
	return list
})

const firstRow = computed(() => selectedOrderRows.value[0])

/* ------------------------------------------------------------------ */
/*  Derived Customer / Order Info                                      */
/* ------------------------------------------------------------------ */

const customerName = computed(() => firstRow.value?.username ?? 'Guest')
const customerInitials = computed(() => getInitials(customerName.value) || 'GU')
const orderNumber = computed(() => firstRow.value?.orderNumber)
const orderStatus = computed<OrderStatus | null>(() => firstRow.value?.orderStatus ?? null)
const paymentStatus = computed(() => firstRow.value?.paymentStatus ?? null)
const paymentMethodName = computed(() => firstRow.value?.paymentMethodName ?? null)
const orderDate = computed(() => firstRow.value?.orderDate)

const orderTotal = computed(() =>
	selectedOrderRows.value.reduce((sum, r) => sum + (Number(r.totalPrice) || 0), 0)
)
const itemCount = computed(() =>
	selectedOrderRows.value.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0)
)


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

const showDeliveryInfo = computed(() => showCourier.value)

const courier = computed(() => {
	if (!showCourier.value) return { name: '', avatar: '', phone: '' }
	return {
		name: 'Julian Vance',
		avatar: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=200&h=200&fit=crop&crop=faces',
		phone: '+1 (555) 014-2371',
	}
})

const deliveryAddress = computed(() => {
	if (!showCourier.value) return ''
	return '221B Baker Street, London NW1 6XE'
})

/* ------------------------------------------------------------------ */
/*  Status Config                                                      */
/* ------------------------------------------------------------------ */

const statusMeta = computed(() => {
	switch (orderStatus.value) {
		case 'PENDING':
			return { badgeText: 'Pending', badgeClasses: 'bg-amber-50 text-amber-700', badgeIcon: Clock }
		case 'PAID':
			return { badgeText: 'Paid', badgeClasses: 'bg-blue-50 text-blue-700', badgeIcon: DollarSign }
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

/* ------------------------------------------------------------------ */
/*  Timeline Builder                                                   */
/* ------------------------------------------------------------------ */

function buildTimeline(status: OrderStatus | null): TimelineStep[] {
	if (!status || status === 'PENDING') {
		return [
			{ label: 'Delivered', description: 'Package signed and received', done: false },
			{ label: 'Out for Delivery', description: 'Courier is on the way to your location', done: false },
			{ label: 'Shipped', description: 'Left the fulfillment center', done: false },
			{ label: 'Order Confirmed', description: "We've received your order", timestamp: 'Pending', done: true, active: true },
		]
	}

	if (status === 'PAID') {
		return [
			{ label: 'Delivered', description: 'Package signed and received', done: false },
			{ label: 'Out for Delivery', description: 'Courier is on the way to your location', done: false },
			{ label: 'Shipped', description: 'Left the fulfillment center', done: false },
			{ label: 'Payment Confirmed', description: 'Your payment was received', timestamp: 'Completed', done: true, active: true },
			{ label: 'Order Confirmed', description: "We've received your order", done: true },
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

/* ------------------------------------------------------------------ */
/*  Status Title & Description                                         */
/* ------------------------------------------------------------------ */

function getStatusTitle(status: OrderStatus | null): string {
	switch (status) {
		case 'PENDING': return 'Order Pending'
		case 'PAID': return 'Payment Confirmed'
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
		case 'PAID': return 'Your payment has been received. We are preparing your items for shipment.'
		case 'PROCESSING': return 'Your order is being processed at our fulfillment center. Hang tight!'
		case 'SHIPPING': return 'Your package is on the move. Track its journey in real-time below.'
		case 'DELIVERED': return 'Your package has been delivered. Thank you for shopping with us!'
		case 'CANCELLED': return 'This order was cancelled. Contact support if you need assistance.'
		case 'REFUNDED': return 'A refund has been issued to your original payment method.'
		default: return 'View your order status and tracking information below.'
	}
}

/* ------------------------------------------------------------------ */
/*  Product Status & Information Modal Handler                         */
/* ------------------------------------------------------------------ */

interface ProductStatusInfo {
	productId: string
	productName: string
	imageUrl: string
	quantity: number
	totalPrice: number
	orderNumber: string
	orderStatus: OrderStatus
	paymentStatus: string | null
	paymentMethodName: string | null
	orderDate: string
	username: string
	categoryName?: string
	brandName?: string
}

const isProductInfoModalOpen = ref(false)
const selectedProductInfo = ref<ProductStatusInfo | null>(null)

function openProductInfoModal(item: OrderItem) {
	const matchingRow = selectedOrderRows.value.find((r) => r.productId === item.productId)
	selectedProductInfo.value = {
		productId: item.productId,
		productName: item.productName,
		imageUrl: item.imageUrl,
		quantity: item.quantity,
		totalPrice: item.totalPrice,
		orderNumber: matchingRow?.orderNumber || orderNumber.value || '—',
		orderStatus: matchingRow?.orderStatus || orderStatus.value || 'PENDING',
		paymentStatus: matchingRow?.paymentStatus || paymentStatus.value || 'PAID',
		paymentMethodName: matchingRow?.paymentMethodName || paymentMethodName.value || 'ABA Pay',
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
		case 'PAID':
			return {
				title: 'Payment Confirmed',
				description: 'Payment verified. Preparing items for packaging.',
				badgeClasses: 'bg-blue-50 text-blue-800 border-blue-200',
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

/* ------------------------------------------------------------------ */
/*  Main Order Computed Object                                         */
/* ------------------------------------------------------------------ */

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
		{ label: 'Items', value: `${itemCount.value} product${itemCount.value !== 1 ? 's' : ''}`, icon: Package },
		{ label: 'Order Status', value: status ?? 'Unknown', icon: ShieldCheck },
		{ label: 'Order No.', value: orderNumber.value ?? '—', icon: Hash },
		{ label: 'Order Date', value: formatDate(orderDate.value), icon: Clock },
		{
			label: 'Payment',
			value: paymentMethodName.value
				? `${paymentMethodName.value}${paymentStatus.value ? ` · ${paymentStatus.value}` : ''}`
				: 'Not selected',
			icon: DollarSign,
		},
	]

	if (showCourier.value) {
		details.push(
			{ label: 'Tracking No.', value: 'LX-88420931', icon: Navigation },
			{ label: 'Estimated Arrival', value: '2:45 – 4:15 PM', icon: Clock },
			{ label: 'Delivery To', value: deliveryAddress.value, icon: MapPin },
			{ label: 'Courier', value: courier.value.name, icon: User }
		)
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

/* ------------------------------------------------------------------ */
/*  Step Dot Class Helper                                              */
/* ------------------------------------------------------------------ */

function stepDotClass(step: TimelineStep): string {
	if (step.done) return 'bg-green-600'
	if (step.active) return 'bg-amber-500'
	return 'bg-slate-200'
}

/* ------------------------------------------------------------------ */
/*  Bottom Tabs                                                        */
/* ------------------------------------------------------------------ */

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
					const rows = (res as any)?.data
					if (Array.isArray(rows)) {
						allRows.value = rows as unknown as ReportOrderProduct[]
					} else if (Array.isArray(res)) {
						allRows.value = res as unknown as ReportOrderProduct[]
					}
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
		const rows = (result as any)?.data
		if (Array.isArray(rows)) {
			allRows.value = rows as unknown as ReportOrderProduct[]
		} else if (Array.isArray(result)) {
			allRows.value = result as unknown as ReportOrderProduct[]
		} else {
			allRows.value = []
		}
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
</script>

<template>
	<div class="w-full h-full flex flex-col overflow-hidden bg-slate-50/40 relative no-scrollbar">
		<!-- Sticky Map/Courier Header Panel Deck -->
		<header class="relative h-[190px] w-full overflow-hidden bg-[#eef1f6] shrink-0 border-b border-slate-100">
			<img fetchpriority="high" src="https://imgs.search.brave.com/LjDWQTW31LQPkrCZlMXQzgz5-E1G-IZUxv1cGUnujrg/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/aW1nYWNhZGVteS5j/b20vc2l0ZXMvZGVm/YXVsdC9maWxlcy9p/bWctYWNhZGVteS1h/Y2FkZW1pY3MtdHJh/bnNpdGlvbi5qcGc"
				alt="" class="absolute inset-0 h-full w-full object-cover opacity-90" @error="onMapError" />
			<div v-if="mapFailed" class="absolute inset-0 bg-gradient-to-br from-[#eef1f6] to-[#e3e8f0]" />

			<!-- Action controls row layout -->
			<div class="absolute top-0 inset-x-0 flex items-center justify-between px-4 pt-4 pb-2 z-20">
				<button @click="navigate('/inventory')"
					class="h-9 w-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:shadow-md active:scale-95 transition"
					aria-label="Go back">
					<ChevronLeft class="h-5 w-5 text-slate-700" />
				</button>
				<h1
					class="text-xs font-bold tracking-wider text-green-700 bg-white/80 px-2.5 py-1 rounded-full shadow-xs">
					{{ orderLabel }}
				</h1>
				<button
					class="h-9 w-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:shadow-md transition">
					<HelpCircle class="h-5 w-5 text-slate-700" />
				</button>
			</div>

			<!-- Floating Profile Bar Container Block -->
			<div class="absolute bottom-3 inset-x-4 z-20">
				<div class="bg-white/95 backdrop-blur rounded-xl shadow-md px-3 py-2 flex items-center gap-3">
					<!-- Courier Avatar (delivery statuses) -->
					<template v-if="showCourier">
						<img fetchpriority="high" :src="courier.avatar" :alt="courier.name"
							class="h-9 w-9 rounded-full object-cover shrink-0 ring-2 ring-white"
							@error="onCourierImageError" />
						<div class="flex-1 min-w-0">
							<p class="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Courier Assigned
							</p>
							<p class="text-xs font-bold text-green-700 truncate leading-tight">{{ courier.name }}</p>
						</div>
						<button
							class="h-8 w-8 rounded-full border border-slate-100 flex items-center justify-center shrink-0 hover:bg-slate-50 transition">
							<Phone class="h-3.5 w-3.5 text-green-600" />
						</button>
					</template>

					<!-- Customer Avatar (non-delivery statuses) -->
					<template v-else>
						<div
							class="h-9 w-9 rounded-full bg-green-50 flex items-center justify-center shrink-0 ring-2 ring-white text-xs font-bold text-green-700">
							{{ customerInitials }}
						</div>
						<div class="flex-1 min-w-0">
							<p class="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Customer</p>
							<p class="text-xs font-bold text-green-700 truncate leading-tight">{{ customerName }}</p>
						</div>
					</template>

					<button @click="navigate('/chart')"
						class="h-8 w-8 rounded-full bg-green-600 flex items-center justify-center shrink-0 hover:bg-green-700 transition">
						<MessageSquare class="h-3.5 w-3.5 text-white" />
					</button>
				</div>
			</div>
		</header>

		<!-- Multiple Active Orders Selector Pill Bar -->
		<div v-if="activeOrderList.length > 1" class="px-4 py-2 bg-white border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
			<span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">Orders:</span>
			<button
				v-for="ord in activeOrderList"
				:key="ord.orderId"
				type="button"
				@click="manualSelectedOrderId = ord.orderId"
				class="px-2.5 py-1 rounded-full text-xs font-bold transition shrink-0 cursor-pointer flex items-center gap-1.5"
				:class="(firstRow?.orderId === ord.orderId) ? 'bg-[#14A44D] text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
			>
				<span>#{{ ord.orderNumber }}</span>
				<span class="text-[9px] px-1.5 py-0.2 rounded font-semibold uppercase" :class="(firstRow?.orderId === ord.orderId) ? 'bg-white/20 text-white' : 'bg-white text-slate-500 border border-slate-200/50'">
					{{ ord.status }}
				</span>
			</button>
		</div>

		<!-- Loading -->
		<div v-if="isLoading" class="flex-1 flex flex-col items-center justify-center gap-2 text-slate-400">
			<Loader2 class="h-6 w-6 animate-spin text-green-600" />
			<p class="text-xs font-medium">Loading order…</p>
		</div>

		<!-- Not found or No Orders -->
		<div v-else-if="!selectedOrderRows.length"
			class="flex-1 flex flex-col items-center justify-center gap-3 text-slate-400 px-6 text-center py-16">
			<div class="w-14 h-14 rounded-2xl bg-emerald-50 text-[#14A44D] flex items-center justify-center shadow-xs">
				<Package class="h-7 w-7 text-[#14A44D]" />
			</div>
			<div class="space-y-1 max-w-xs">
				<p class="text-sm font-bold text-slate-800">
					{{ allRows.length === 0 ? 'No Orders Found' : 'Order Not Selected' }}
				</p>
				<p class="text-xs text-slate-400 leading-relaxed">
					{{ allRows.length === 0 ? 'You haven’t placed any orders yet. Discover our latest skincare products!' : 'Select an order from the list above to view full details.' }}
				</p>
			</div>
			<button v-if="allRows.length === 0" @click="navigate('/inventory')"
				class="mt-2 btn btn-sm bg-[#14A44D] hover:bg-[#0f8a3f] text-white rounded-xl text-xs font-bold px-4 shadow-xs cursor-pointer active:scale-95 transition">
				Browse Products
			</button>
			<button v-else-if="allRows.length > 0" @click="manualSelectedOrderId = allRows[0].orderId"
				class="mt-2 btn btn-sm bg-[#14A44D] hover:bg-[#0f8a3f] text-white rounded-xl text-xs font-bold px-4 shadow-xs cursor-pointer active:scale-95 transition">
				View Latest Order
			</button>
		</div>

		<!-- Interactive Scroll Workspace Content Blocks Grid Layout -->
		<div v-else
			class="flex-1 overflow-y-auto px-4 pt-5 pb-28 space-y-5 md:grid md:grid-cols-[1.1fr_1fr] md:gap-8 md:space-y-0 md:px-8 no-scrollbar">
			<div>
				<span
					class="inline-flex items-center gap-1 rounded-full text-[10px] font-bold px-2.5 py-1 uppercase tracking-wider"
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
						<span v-if="i < order.timeline.length - 1" class="absolute left-[9px] top-5 w-px h-full"
							:class="step.done ? 'bg-green-600' : 'bg-slate-200'" />
						<span
							class="absolute left-0 top-0.5 h-[18px] w-[18px] rounded-full flex items-center justify-center border-2 border-white shadow-xs"
							:class="stepDotClass(step)">
							<Check v-if="step.done" class="h-2.5 w-2.5 text-white" />
							<span v-else class="h-1.5 w-1.5 rounded-full bg-white" />
						</span>

						<p class="text-sm font-bold leading-tight"
							:class="step.done ? 'text-green-600' : step.active ? 'text-amber-600' : 'text-slate-400'">
							{{ step.label }}
						</p>
						<p class="text-xs leading-snug mt-0.5"
							:class="step.done ? 'text-slate-500' : step.active ? 'text-slate-500' : 'text-slate-400'">
							{{ step.description }}
						</p>
						<p v-if="step.timestamp" class="text-[10px] font-mono mt-0.5 font-semibold text-slate-400"
							:class="{ 'text-green-600': step.done && !step.active, 'text-amber-600': step.active }">
							{{ step.timestamp }}
						</p>
					</li>
				</ol>
			</div>

			<!-- Package Details Grid Container Frame Block -->
			<div class="space-y-3">
				<!-- Product Cards (Click to view product status & information modal) -->
				<button
					v-for="item in order.items"
					:key="item.productId"
					type="button"
					@click="openProductInfoModal(item)"
					class="w-full bg-white rounded-xl border border-slate-100 shadow-xs px-3 py-2.5 flex items-center gap-3 text-left hover:shadow-sm hover:border-emerald-200 transition group cursor-pointer active:scale-[0.99]"
					title="Click to view product status & information"
				>
					<!-- Thumbnail with fallback placeholder -->
					<div class="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
						<img
							fetchpriority="high"
							:src="item.imageUrl"
							:alt="item.productName"
							class="h-12 w-12 rounded-lg object-cover bg-slate-50 border border-slate-100 group-hover:scale-105 transition-transform duration-200"
							:class="{ hidden: imageFailed[item.productId] }"
							@error="onThumbnailError(item.productId)"
						/>
					</div>

					<div class="flex-1 min-w-0">
						<div class="flex items-center gap-1.5 flex-wrap">
							<span v-if="item.brandName" class="text-[9px] font-bold tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded uppercase">
								{{ item.brandName }}
							</span>
							<span v-if="item.categoryName" class="text-[9px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
								{{ item.categoryName }}
							</span>
							<span v-if="!item.brandName && !item.categoryName" class="text-[9px] font-bold tracking-wider text-emerald-600 uppercase">Product</span>
							<span class="text-[10px] text-slate-400 font-medium">• Status & Info</span>
						</div>
						<p class="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition truncate leading-snug mt-1">
							{{ item.productName }}
						</p>
						<p class="text-[11px] text-slate-400 truncate leading-none mt-1">
							${{ money(item.totalPrice) }} &middot; Qty {{ item.quantity }}
						</p>
					</div>
					<ChevronRight class="h-4 w-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition shrink-0" />
				</button>

				<!-- Delivery Info Banner (SHIPPING / DELIVERED only) -->
				<div v-if="showDeliveryInfo"
					class="bg-white border border-slate-100 rounded-xl shadow-xs p-3 space-y-2">
					<p class="text-[9px] font-bold tracking-wider text-indigo-600 uppercase">Delivery Info</p>
					<div class="flex items-center gap-2">
						<MapPin class="h-3.5 w-3.5 text-slate-400 shrink-0" />
						<p class="text-xs text-slate-700">{{ deliveryAddress }}</p>
					</div>
					<div v-if="courier.phone" class="flex items-center gap-2">
						<Phone class="h-3.5 w-3.5 text-slate-400 shrink-0" />
						<p class="text-xs text-slate-700">{{ courier.phone }}</p>
					</div>
				</div>

				<!-- Meta Fields Info Box Grid Matrices -->
				<div class="grid grid-cols-2 gap-2.5">
					<div v-for="detail in order.details" :key="detail.label"
						class="bg-white border border-slate-100 rounded-xl shadow-xs p-3">
						<span class="h-7 w-7 rounded-lg bg-green-50/50 flex items-center justify-center">
							<component :is="detail.icon" class="h-3.5 w-3.5 text-green-600" />
						</span>
						<p class="text-[10px] text-slate-400 mt-2 leading-tight uppercase font-medium tracking-wide">
							{{ detail.label }}
						</p>
						<p class="text-xs font-bold text-slate-800 mt-0.5 truncate leading-tight">
							{{ detail.value }}
						</p>
					</div>
				</div>
			</div>
		</div>

		<!-- Mobile Bottom Safe Navigation Deck Frame -->
		<nav
			class="fixed bottom-0 inset-x-0 bg-white border-t border-slate-100 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden z-30 shadow-lg">
			<ul class="flex items-stretch justify-between">
				<li v-for="tab in tabs" :key="tab.name" class="flex-1">
					<button class="w-full flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium transition"
						:class="tab.active ? 'text-green-600' : 'text-slate-400'">
						<component :is="tab.icon" class="h-4.5 w-4.5" />
						{{ tab.name }}
					</button>
				</li>
			</ul>
		</nav>

		<!-- Product Status & Information Modal Sheet -->
		<Teleport to="body">
			<Transition
				enter-active-class="transition duration-200 ease-out"
				enter-from-class="opacity-0"
				enter-to-class="opacity-100"
				leave-active-class="transition duration-150 ease-in"
				leave-from-class="opacity-100"
				leave-to-class="opacity-0"
			>
				<div
					v-if="isProductInfoModalOpen && selectedProductInfo"
					class="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
					@click.self="closeProductInfoModal"
				>
					<div
						class="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] animate-slide-up"
					>
						<!-- Modal Header -->
						<div class="px-5 pt-3.5 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/60">
							<div class="flex items-center gap-2">
								<span class="w-2 h-2 rounded-full bg-[#14A44D]"></span>
								<h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">
									Product Status & Info
								</h3>
							</div>
							<button
								type="button"
								@click="closeProductInfoModal"
								class="w-7 h-7 rounded-full bg-slate-200/80 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer text-xs font-bold leading-none"
								aria-label="Close"
							>
								✕
							</button>
						</div>

						<div class="p-5 overflow-y-auto space-y-4 no-scrollbar">
							<!-- Product Card Hero -->
							<div class="flex items-center gap-3.5 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100">
								<img
									v-if="selectedProductInfo.imageUrl"
									:src="selectedProductInfo.imageUrl"
									:alt="selectedProductInfo.productName"
									class="w-16 h-16 rounded-xl object-cover bg-white border border-slate-200 shadow-2xs shrink-0"
								/>
								<div
									v-else
									class="w-16 h-16 rounded-xl bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-sm shrink-0 uppercase"
								>
									{{ selectedProductInfo.productName.slice(0, 2) }}
								</div>

								<div class="min-w-0 flex-1">
									<div class="flex items-center gap-1.5 flex-wrap mb-1">
										<span v-if="selectedProductInfo.brandName" class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded uppercase">
											{{ selectedProductInfo.brandName }}
										</span>
										<span v-if="selectedProductInfo.categoryName" class="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
											{{ selectedProductInfo.categoryName }}
										</span>
									</div>
									<h4 class="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
										{{ selectedProductInfo.productName }}
									</h4>
									<div class="flex items-center gap-2 mt-1">
										<span class="text-xs font-bold text-[#14A44D]">
											${{ money(selectedProductInfo.totalPrice) }}
										</span>
										<span class="text-[11px] text-slate-400 font-medium">
											Qty: {{ selectedProductInfo.quantity }}
										</span>
									</div>
								</div>
							</div>

							<!-- Status Alert Box -->
							<div
								class="p-3.5 rounded-2xl border flex flex-col gap-1.5"
								:class="getProductStatusMeta(selectedProductInfo.orderStatus).badgeClasses"
							>
								<div class="flex items-center justify-between">
									<span class="text-xs font-extrabold uppercase tracking-wide">
										{{ getProductStatusMeta(selectedProductInfo.orderStatus).title }}
									</span>
									<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 shadow-2xs">
										{{ selectedProductInfo.orderStatus }}
									</span>
								</div>
								<p class="text-xs leading-relaxed opacity-90">
									{{ getProductStatusMeta(selectedProductInfo.orderStatus).description }}
								</p>
							</div>

							<!-- 4-Stage Progress Tracker -->
							<div class="py-1">
								<p class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Order Progress</p>
								<div class="grid grid-cols-4 gap-1.5 text-center">
									<div
										v-for="(st, idx) in ['Confirmed', 'Processing', 'Shipping', 'Delivered']"
										:key="st"
										class="flex flex-col items-center gap-1"
									>
										<div
											class="w-full h-1.5 rounded-full transition-colors"
											:class="idx + 1 <= getProductStatusMeta(selectedProductInfo.orderStatus).step ? 'bg-[#14A44D]' : 'bg-slate-200'"
										></div>
										<span
											class="text-[9px] font-semibold truncate"
											:class="idx + 1 <= getProductStatusMeta(selectedProductInfo.orderStatus).step ? 'text-[#14A44D]' : 'text-slate-400'"
										>
											{{ st }}
										</span>
									</div>
								</div>
							</div>

							<!-- Information Breakdown List -->
							<div class="space-y-1.5 pt-1">
								<p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Order Information</p>
								<div class="bg-slate-50/80 rounded-2xl p-3 border border-slate-100 divide-y divide-slate-100 text-xs">
									<div class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Order Number</span>
										<span class="font-mono font-bold text-slate-800">#{{ selectedProductInfo.orderNumber }}</span>
									</div>
									<div v-if="selectedProductInfo.brandName" class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Brand</span>
										<span class="text-slate-800 font-semibold">{{ selectedProductInfo.brandName }}</span>
									</div>
									<div v-if="selectedProductInfo.categoryName" class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Category</span>
										<span class="text-slate-800 font-semibold">{{ selectedProductInfo.categoryName }}</span>
									</div>
									<div class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Order Date</span>
										<span class="text-slate-700 font-semibold">{{ formatDate(selectedProductInfo.orderDate) }}</span>
									</div>
									<div class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Payment Method</span>
										<span class="text-slate-700 font-semibold">{{ selectedProductInfo.paymentMethodName || 'ABA Pay' }}</span>
									</div>
									<div class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Payment Status</span>
										<span class="inline-flex items-center gap-1 font-bold text-emerald-700">
											<span class="w-1.5 h-1.5 rounded-full bg-[#14A44D]"></span>
											{{ selectedProductInfo.paymentStatus || 'PAID' }}
										</span>
									</div>
									<div class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Quantity</span>
										<span class="text-slate-800 font-bold">{{ selectedProductInfo.quantity }} item(s)</span>
									</div>
									<div class="flex items-center justify-between py-1.5">
										<span class="text-slate-500 font-medium">Subtotal</span>
										<span class="text-sm font-extrabold text-slate-900">${{ money(selectedProductInfo.totalPrice) }}</span>
									</div>
								</div>
							</div>
						</div>

						<!-- Modal Footer -->
						<div class="p-4 bg-white border-t border-slate-100 shrink-0">
							<button
								type="button"
								@click="closeProductInfoModal"
								class="w-full btn btn-sm bg-[#14A44D] hover:bg-[#0f8a3f] text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer active:scale-[0.99] transition"
							>
								Close
							</button>
						</div>
					</div>
				</div>
			</Transition>
		</Teleport>
	</div>
</template>
