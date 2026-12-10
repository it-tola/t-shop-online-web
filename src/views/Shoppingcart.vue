<script setup lang="ts">
import { ref, computed, onMounted, nextTick, onBeforeUnmount, watch } from 'vue'
import { Trash, Truck, Bike, Lock, ShieldCheck, CircleOff } from 'lucide-vue-next'
import image from "../assets/tola-store.png"
import { useRouter, useRoute } from 'vue-router'
import { useHead } from "@vueuse/head"
import type { AddToCartResponse } from '../types/addToCart'
import Swal from 'sweetalert2'
import ImagegenerateQrCode from '../utils/ImagegenerateQrCode.vue'
import type { RequestQrPaymentRequest } from '../types/generateQrRequest'
import { payWayService } from '../services/abaService'
import type { PayWayPurchaseRequest } from '../types/aba'
import type { AuthSession } from '../types/auth.ts'
import { useQrPaymentStore } from '../stores/requestQrPayment'
import { useDeliverySettingStore } from '../stores/deliverySetting.store'
import type { DeliverySettingResponse } from '../types/deliverySetting'
import type { WalletOption } from '../types/wallet.ts'
import { useCartStore } from '../stores/cartStore'
import type { CreateOrderRequest } from '../types/orderProduct'
import { useOrderIteamStore } from '../stores/OrderIteam.store.ts'
import { useAuthStore } from '../stores/auth.store.ts'
import { useAddressStore } from '../stores/address.store.ts'
import MiniLocationMap from '../components/MiniLocationMap.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
if (!authStore.authReady) {
	authStore.initAuth()
}

const getUserId = () => {
	if (!authStore.authReady) {
		authStore.initAuth()
	}
	return authStore.userId || authStore.user?.id || (authStore.user as any)?.userId || ""
}
const orderIteamStore = useOrderIteamStore()
const deliverySetting = useDeliverySettingStore()
const deliverySettingResponse = ref<DeliverySettingResponse[]>([])
const id = computed(() => getUserId());
const email = computed(() => authStore.user?.email || '');
const firstName = computed(() => authStore.user?.firstName || '');
const lastName = computed(() => authStore.user?.lastName || '');
const userName = computed(() => `${firstName.value} ${lastName.value}`.trim() || 'Valued Customer');
const qrPaymentStore = useQrPaymentStore()
const cartStore = useCartStore()
const addToCartData = ref<AddToCartResponse[]>([...cartStore.items])
const selectedWallet = ref<string>('ce554195-3326-472e-aeed-9b6148f69542')
const isAbaSelected = computed(() => {
	return selectedWallet.value === 'ce554195-3326-472e-aeed-9b6148f69542' ||
		selectedWallet.value === 'ABA' ||
		selectedWallet.value === 'ABA Pay'
})
const isKhqrSelected = computed(() => !isAbaSelected.value)
const formError = ref<string | null>(null)
const isPlacingOrder = ref(false)
const qrModalRef = ref<InstanceType<typeof ImagegenerateQrCode> | null>(null)
let timer: ReturnType<typeof setInterval> | null = null
const promoCode = ref('')
const promoApplied = ref(false)
const createdOrderId = ref<string | null>(null)

// Reactively keep addToCartData in sync with cartStore.items
watch(() => cartStore.items, (newItems: AddToCartResponse[]) => {
	if (newItems && newItems.length > 0) {
		addToCartData.value = newItems.map((item: AddToCartResponse) => ({ ...item }))
	} else if (!newItems || newItems.length === 0) {
		addToCartData.value = []
	}
}, { immediate: true, deep: true })

// Watch for auth changes so cart items are immediately loaded for customers or admins
watch(
	() => authStore.userId || authStore.user?.id || (authStore.user as any)?.userId,
	async (newUserId) => {
		if (newUserId) {
			await cartStore.fetchCart(newUserId)
			await loadSavedAddress(newUserId)
		}
	},
	{ immediate: true }
)

const createOrderRequest = computed<CreateOrderRequest>(() => ({
	userId: id.value,
	orderItems: addToCartData.value.map((items) => ({
		productId: items.productId,
		quantity: items.quantity
	}))
}))

useHead({
	title: "Checkout | shopKh",
	meta: [
		{
			property: "og:title",
			content: "Checkout | shopKh",
		},
		{
			property: "og:description",
			content: "Complete your order securely.",
		},
		{
			property: "og:image",
			content: image,
		},
		{
			property: "og:type",
			content: "website",
		},
	],
})

onMounted(async () => {
	if (route.query.checkout === 'true') {
		showCheckoutForm.value = true
	}
	const userId = getUserId()
	await cartStore.fetchCart(userId)
	if (userId) {
		await loadSavedAddress(userId)
	}
	if (cartStore.items.length > 0) {
		addToCartData.value = cartStore.items.map(item => ({ ...item }))
	}
	await deliverySetting.getDeliveryMethodUserViewerStore()
	deliverySettingResponse.value = deliverySetting.item
	if (deliverySettingResponse.value.length > 0 && !selectedDelivery.value) {
		selectedDelivery.value = deliverySettingResponse.value[0].id
	}
})

function increment(item: AddToCartResponse) {
	const stockLimit = item.availableStock ?? 99

	if (stockLimit > item.quantity) {
		item.quantity++
		cartStore.updateItemQuantity(item.id || item.cartItemId || item.productId, item.quantity)
	} else {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: `Maximum stock reached`,
			timer: 3000,
			showConfirmButton: false,
		})
	}
}

function decrement(item: AddToCartResponse) {
	if (item.quantity > 1) {
		item.quantity -= 1
		cartStore.updateItemQuantity(item.id || item.cartItemId || item.productId, item.quantity)
	}
}

function removeItem(id: string) {
	addToCartData.value = addToCartData.value.filter((i) => i.id !== id && i.cartItemId !== id && i.productId !== id)
	cartStore.removeItem(id)
}

const navigate = (path: string): void => {
	router.push(path)
}

const currency = (n: number) =>
	new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)

interface ShippingForm {
	firstName: string
	lastName: string
	address: string
	phone: string
}

const shipping = ref<ShippingForm>({
	firstName: firstName.value,
	lastName: lastName.value,
	address: '',
	phone: authStore.phoneNumber || authStore.user?.phoneNumber || '',
})

const addressStore = useAddressStore()

async function loadSavedAddress(userId: string) {
	if (!userId) return
	const record = await addressStore.fetchAddressByUserId(userId)
	if (record?.address && !shipping.value.address) {
		shipping.value.address = record.address
	} else if (addressStore.currentAddress && !shipping.value.address) {
		shipping.value.address = addressStore.currentAddress
	}
	if (record?.phoneNumber && !shipping.value.phone) {
		shipping.value.phone = record.phoneNumber
	}
}

watch(() => shipping.value.address, (newAddr) => {
	if (newAddr && newAddr !== addressStore.currentAddress) {
		addressStore.setAddress(newAddr)
	}
})

const trandScriptNo = ref<string>("");
const generateTranscriptNo = (length: number = 8) => {
	const charts = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	trandScriptNo.value = "TLK-" + Array.from({ length }, () => charts[Math.floor(Math.random() * charts.length)]).join("");
	return trandScriptNo.value;
}
generateTranscriptNo()

const selectedDelivery = ref<string | null>(null)

const shippingCost = computed(() => {
	const method = deliverySettingResponse.value.find(
		m => m.id === selectedDelivery.value
	)

	return method ? method.settingValue : 0
})

function applyPromo() {
	if (!promoCode.value) return
	promoApplied.value = true
}

const subtotal = computed(() =>
	addToCartData.value.reduce((sum, i) => sum + i.salePrice * i.quantity, 0)
)
const total = computed(() => subtotal.value + shippingCost.value)

const walletOptions: WalletOption[] = [
	{
		id: 'ce554195-3326-472e-aeed-9b6148f69542',
		name: 'ABA Pay',
		description: 'Scan to pay with ABA Mobile or deep link',
		logoText: 'ABA',
		logoBg: 'bg-[#0a3d5c]',
		logoTextColor: 'text-white',
	},
	{
		id: '69905ce8-5b7e-4995-9a89-0c26cc048889',
		name: 'KHQR',
		description: 'Scan to pay with any banking app',
		logoText: 'KHQR',
		logoBg: 'bg-[#e6213d]',
		logoTextColor: 'text-white',
	},
]

const stopTimer = () => {
	if (timer) {
		clearInterval(timer)
		timer = null
	}
}

const qrData = ref<any>(null)

const requestQrPayment = async () => {
	try {
		if (isAbaSelected.value) {
			const abaPayload: PayWayPurchaseRequest = {
				orderId: createdOrderId.value ?? '',
				amount: Number(total.value.toFixed(2)),
				currency: 'USD',
				firstName: shipping.value.firstName.trim() || firstName.value || 'Dara',
				lastName: shipping.value.lastName.trim() || lastName.value || 'Sok',
				paymentMethod: 'ABA',
				email: email.value || 'customer@example.com',
				phone: shipping.value.phone.trim() || authStore.phoneNumber || authStore.user?.phoneNumber || '012345678',
			}

			const abaRes = await payWayService.purchaseQr(abaPayload)
			const qrString = abaRes?.qrString || abaRes?.qr_string || abaRes?.data?.qrString || abaRes?.data?.qr_string || ''
			const qrImg = abaRes?.qrImage || abaRes?.qr_image || abaRes?.data?.qrImage || abaRes?.data?.qr_image || ''
			const tranId = abaRes?.tranId || abaRes?.data?.tranId || abaRes?.orderId || ''
			const deeplink = abaRes?.abapay_deeplink || abaRes?.data?.abapay_deeplink || abaRes?.abapay_url || abaRes?.data?.abapay_url || ''

			qrData.value = {
				qr: qrString,
				qrImage: qrImg,
				transactionId: tranId,
				deeplink: deeplink,
				paymentMethod: 'ABA',
				label: 'ABA Mobile Payment',
			}

			if (qrString || qrImg || deeplink) {
				await nextTick()
				qrModalRef.value?.openModal()
			}
			return abaRes
		} else {
			const khqrPayload: RequestQrPaymentRequest = {
				amount: Number(total.value.toFixed(2)),
				transactionId: trandScriptNo.value,
				payMethod: 'BAKONG',
				currency: 'USD',
				orderId: createdOrderId.value ?? '',
				email: email.value || 'customer@example.com',
				userName: userName.value,
			}

			const khqrRes = await qrPaymentStore.generateQrPaymentRequest(khqrPayload)
			if (khqrRes) {
				qrData.value = {
					qr: khqrRes.qr,
					md5: khqrRes.md5,
					transactionId: khqrRes.transactionId || trandScriptNo.value,
					deeplink: '',
					paymentMethod: 'BAKONG',
					label: 'Bakong KHQR Payment',
				}
				await nextTick()
				qrModalRef.value?.openModal()
			}
			return khqrRes
		}
	} catch (error: any) {
		console.error("Payment generation error:", error)
		throw error
	}
}

onBeforeUnmount(() => {
	stopTimer()
})

const showCheckoutForm = ref(false)

const handlePaymentSuccess = async (data: any) => {
	// console.log('Payment verified and saved as PAID in database:', data)
	Swal.fire({
		icon: 'success',
		title: 'Payment Successful!',
		text: 'Your order has been paid and confirmed in our system.',
		confirmButtonColor: '#005477',
	})
	// Reset cart view & clear cart data
	addToCartData.value = []
	cartStore.clearCart()
	showCheckoutForm.value = false
	const userId = getUserId()
	if (userId) {
		await cartStore.fetchCart(userId)
	}
}

const goToCheckout = () => {
	if (addToCartData.value.length === 0) return
	showCheckoutForm.value = true
}

const handlePlaceOrder = async () => {
	if (isPlacingOrder.value) return

	if (addToCartData.value.length === 0) {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: 'Your cart is empty',
			timer: 2000,
			showConfirmButton: false,
		})
		return
	}

	const currentUserId = id.value || getUserId()
	if (!currentUserId) {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: 'Please sign in to place your order',
			timer: 2500,
			showConfirmButton: false,
		})
		return
	}

	if (!shipping.value.address.trim()) {
		formError.value = 'Please enter your shipping address.'
		if (typeof window !== 'undefined') {
			window.scrollTo({ top: 0, behavior: 'smooth' })
		}
		return
	}
	formError.value = null

	isPlacingOrder.value = true

	try {
		// Save or update address via Pinia store (PUT /address/{id} if user has location, else POST /address)
		if (currentUserId && shipping.value.address.trim()) {
			try {
				await addressStore.saveAddress({
					address: shipping.value.address.trim(),
					userId: currentUserId,
					phoneNumber: shipping.value.phone.trim() || undefined,
				})
			} catch (addrErr) {
				console.warn("Could not save address via addressStore:", addrErr)
			}
		}

		const orderPayload: CreateOrderRequest = {
			userId: currentUserId,
			orderItems: addToCartData.value.map((item) => ({
				productId: item.productId,
				quantity: item.quantity,
			})),
		}

		if (!trandScriptNo.value) {
			generateTranscriptNo(8)
		}

		// 1. Create Order in backend
		const response = await orderIteamStore.checkOutProduct(orderPayload)
		const orderId = response?.data?.id ?? ''
		createdOrderId.value = orderId

		// console.log("Order created successfully, orderId:", orderId)
		if (!orderId) {
			throw new Error("Failed to retrieve order ID from backend.")
		}

		// 2. Generate Payment according to selected wallet
		if (isAbaSelected.value) {
			const abaPayload: PayWayPurchaseRequest = {
				orderId: orderId,
				amount: Number(total.value.toFixed(2)),
				currency: 'USD',
				firstName: shipping.value.firstName.trim() || firstName.value || 'Dara',
				lastName: shipping.value.lastName.trim() || lastName.value || 'Sok',
				paymentMethod: 'ABA',
				email: email.value || 'customer@example.com',
				phone: shipping.value.phone.trim() || authStore.phoneNumber || authStore.user?.phoneNumber || '012345678',
			}

			// console.log("Sending ABA Pay request:", abaPayload)
			const abaRes = await payWayService.purchaseQr(abaPayload)
			// console.log("ABA response received:", abaRes)

			const qrString = abaRes?.qrString || abaRes?.qr_string || abaRes?.data?.qrString || abaRes?.data?.qr_string || ''
			const qrImg = abaRes?.qrImage || abaRes?.qr_image || abaRes?.data?.qrImage || abaRes?.data?.qr_image || ''
			const tranId = abaRes?.tranId || abaRes?.data?.tranId || abaRes?.orderId || orderId
			const deeplink = abaRes?.abapay_deeplink || abaRes?.data?.abapay_deeplink || abaRes?.abapay_url || abaRes?.data?.abapay_url || ''

			qrData.value = {
				qr: qrString,
				qrImage: qrImg,
				transactionId: tranId,
				deeplink: deeplink,
				paymentMethod: 'ABA',
				label: 'ABA Mobile Payment',
			}

			if (qrString || qrImg || deeplink) {
				await nextTick()
				qrModalRef.value?.openModal()
			} else {
				console.warn("ABA QR string was empty in response", abaRes)
			}
		} else {
			const khqrPayload: RequestQrPaymentRequest = {
				amount: Number(total.value.toFixed(2)),
				transactionId: trandScriptNo.value,
				payMethod: 'BAKONG',
				currency: 'USD',
				orderId: orderId,
				email: email.value || 'customer@example.com',
				userName: userName.value,
			}

			// // console.log("Sending KHQR payment request:", khqrPayload)
			const khqrResponse = await qrPaymentStore.generateQrPaymentRequest(khqrPayload)
			// // console.log("KHQR response received:", khqrResponse)

			qrData.value = {
				qr: khqrResponse?.qr || '',
				md5: khqrResponse?.md5 || '',
				transactionId: khqrResponse?.transactionId || trandScriptNo.value,
				deeplink: '',
				paymentMethod: 'BAKONG',
				label: 'Bakong KHQR Payment',
			}

			if (khqrResponse?.qr) {
				await nextTick()
				qrModalRef.value?.openModal()
			} else {
				console.warn("KHQR QR response was empty", khqrResponse)
			}
		}

		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: response?.message || 'Order placed successfully!',
			timer: 2500,
			showConfirmButton: false,
		})

		// 3. Refresh cart in store
		await cartStore.fetchCart(currentUserId)
	} catch (error: any) {
		console.error('Failed to place order or generate payment:', error)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: error?.response?.data?.message || error.message || 'Failed to place order. Please try again.',
			timer: 4000,
			showConfirmButton: false,
		})
	} finally {
		isPlacingOrder.value = false
	}
}
</script>

<template>
	<div class="w-full max-w-none mx-0 py-1 pb-24 lg:pb-6 no-scrollbar">
		<p v-if="formError"
			class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
			role="alert">
			{{ formError }}
		</p>

		<div
			:class="['grid gap-6', showCheckoutForm ? 'grid-cols-1 lg:grid-cols-[1fr_380px]' : 'max-w-3xl mx-auto w-full']">
			<div class="w-full space-y-4 no-scrollbar">

				<!-- Loading Skeleton -->
				<div v-if="cartStore.isLoading && addToCartData.length === 0"
					class="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm space-y-4 animate-pulse">
					<div class="h-5 bg-slate-200 rounded w-1/3"></div>
					<div class="flex gap-4 items-center">
						<div class="w-20 h-20 bg-slate-200 rounded-xl"></div>
						<div class="flex-1 space-y-2">
							<div class="h-4 bg-slate-200 rounded w-2/3"></div>
							<div class="h-4 bg-slate-200 rounded w-1/4"></div>
						</div>
					</div>
					<div class="flex gap-4 items-center">
						<div class="w-20 h-20 bg-slate-200 rounded-xl"></div>
						<div class="flex-1 space-y-2">
							<div class="h-4 bg-slate-200 rounded w-1/2"></div>
							<div class="h-4 bg-slate-200 rounded w-1/4"></div>
						</div>
					</div>
				</div>

				<!-- Empty Bag -->
				<div v-else-if="addToCartData.length === 0"
					class="rounded-2xl border border-slate-100 bg-white p-10 text-center text-sm text-slate-500 shadow-sm flex flex-col items-center justify-center gap-3">
					<div class="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
						<CircleOff class="w-8 h-8" />
					</div>
					<p class="font-bold text-base text-slate-800">Your bag is empty</p>
					<p class="text-xs text-slate-400 max-w-xs">No items currently in your shopping cart. Browse products
						to add items.</p>
					<button type="button" @click="router.push('/inventory')"
						class="mt-2 px-5 py-2.5 rounded-xl bg-[#005477] text-white text-xs font-bold shadow-md hover:bg-[#003d57] transition">
						Explore Products
					</button>
				</div>

				<!-- Items List (Always at top of cart) -->
				<section v-else class="w-full bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-sm">
					<div class="w-full">
						<!-- Header -->
						<div class="flex items-center justify-between mb-4">
							<h2 class="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
								<span>Your items</span>
								<span
									class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
									{{ addToCartData.length }}
								</span>
							</h2>

							<span class="text-xs text-slate-500">
								Subtotal: <strong class="text-slate-900 font-bold">{{ currency(subtotal) }}</strong>
							</span>
						</div>

						<!-- Cart items list -->
						<div class="space-y-3">
							<div v-for="item in addToCartData" :key="item.id || item.cartItemId || item.productId"
								class="w-full flex gap-3 sm:gap-4 items-center rounded-xl border border-slate-100 bg-slate-50/50 p-3 sm:p-4 shadow-sm hover:bg-slate-50 transition">
								<!-- Product image -->
								<div
									class="h-20 w-20 sm:h-24 sm:w-24 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0 shadow-xs">
									<img loading="lazy" :src="item.thumbnail" :alt="item.productName"
										class="w-full h-full object-cover" />
								</div>

								<!-- Product information -->
								<div class="flex-1 min-w-0">
									<!-- Name + remove -->
									<div class="flex items-start justify-between gap-2">
										<h3
											class="font-semibold text-sm sm:text-base text-slate-900 leading-snug line-clamp-2 min-w-0">
											{{ item.productName }}
										</h3>

										<button type="button"
											class="rounded-lg p-1.5 shrink-0 text-slate-400 hover:text-red-500 hover:bg-red-50 active:bg-red-100 transition"
											aria-label="Remove item"
											@click="removeItem(item.id || item.cartItemId || item.productId)">
											<Trash class="h-4 w-4" />
										</button>
									</div>

									<!-- Quantity + price -->
									<div class="flex flex-wrap items-center justify-between gap-3 mt-3">
										<!-- Quantity counter -->
										<div
											class="inline-flex rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0 shadow-xs">
											<button type="button"
												class="px-2.5 py-1 text-sm text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition"
												@click="decrement(item)" aria-label="Decrease quantity">
												−
											</button>

											<span
												class="min-w-8 text-center px-2 py-1 text-xs font-bold text-slate-800 border-x border-slate-200 flex items-center justify-center">
												{{ item.quantity }}
											</span>

											<button type="button"
												class="px-2.5 py-1 text-sm text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition"
												@click="increment(item)" aria-label="Increase quantity">
												+
											</button>
										</div>

										<!-- Price -->
										<p class="text-sm sm:text-base font-bold text-emerald-600 whitespace-nowrap">
											{{ currency(item.salePrice * item.quantity) }}
										</p>
									</div>
								</div>
							</div>
						</div>

						<!-- Desktop Checkout Button when not showing checkout form -->
						<div v-if="!showCheckoutForm" class="mt-5 flex justify-end pb-1 hidden sm:flex">
							<button type="button" :disabled="addToCartData.length === 0" @click="goToCheckout"
								class="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md transition active:scale-[0.98] hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70">
								<Lock class="h-4 w-4" />
								Proceed to Checkout
							</button>
						</div>
					</div>
				</section>

				<!-- Shipping address (Shown beneath items during checkout) -->
				<section v-if="showCheckoutForm"
					class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
					<h2 class="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
						<Truck class="h-5 w-5 text-indigo-600" />
						Shipping address
					</h2>

					<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
						<div>
							<label for="firstName" class="mb-1 block text-xs font-medium text-slate-500">First
								name</label>
							<input aria-label="First Name" id="firstName" v-model="shipping.firstName" type="text"
								autocomplete="given-name" placeholder="Jon"
								class="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>
						<div>
							<label for="lastName" class="mb-1 block text-xs font-medium text-slate-500">Last
								name</label>
							<input aria-label="Last Name" id="lastName" placeholder="Doe" v-model="shipping.lastName"
								type="text" autocomplete="family-name"
								class="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>

						<div>
							<label for="phone" class="mb-1 block text-xs font-medium text-slate-500">Phone</label>
							<input aria-label="Phone" id="phone" placeholder="012345678" v-model="shipping.phone"
								type="tel" autocomplete="tel"
								class="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>

						<div class="sm:col-span-2">
							<MiniLocationMap
								v-model="shipping.address"
								@selectLocation="(loc) => shipping.address = loc.address"
							/>
						</div>
					</div>
				</section>

				<!-- Delivery method -->
				<section v-if="showCheckoutForm"
					class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
					<h2 class="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
						<Bike class="h-5 w-5 text-indigo-600" />
						Delivery method
					</h2>

					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<button v-for="method in deliverySettingResponse" :key="method.id" type="button"
							@click="selectedDelivery = method.id"
							class="flex items-start justify-between rounded-xl border p-3.5 text-left transition"
							:class="selectedDelivery === method.id
								? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-200 shadow-xs'
								: 'border-slate-200 hover:border-slate-300 bg-white'">
							<div>
								<p class="text-sm font-bold text-slate-900">{{ method.settingKey }}</p>
								<p class="mt-0.5 text-xs text-slate-500">Express Delivery</p>
								<p class="mt-1.5 text-sm font-bold text-emerald-600">
									{{ method.settingValue === 0 ? 'Free' : currency(method.settingValue) }}
								</p>
							</div>
							<span
								class="mt-0.5 inline-flex h-4 w-4 flex-none items-center justify-center rounded-full border"
								:class="selectedDelivery === method.id ? 'border-indigo-600' : 'border-slate-300'">
								<span v-if="selectedDelivery === method.id"
									class="h-2 w-2 rounded-full bg-indigo-600" />
							</span>
						</button>
					</div>
				</section>
			</div>

			<!-- Right column: summary + payment, only when checking out -->
			<div v-if="showCheckoutForm" class="space-y-1">
				<!-- Order summary -->
				<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<div class="flex items-center justify-between mb-3">
						<h2 class="text-base font-semibold text-slate-900">Order summary</h2>
						<span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
							{{ addToCartData.length }} items
						</span>
					</div>

					<!-- Items list in Checkout View -->
					<div class="mb-4 space-y-2.5 max-h-56 overflow-y-auto pr-1">
						<div v-for="item in addToCartData" :key="item.id || item.cartItemId || item.productId"
							class="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 border border-slate-100">
							<img loading="lazy" :src="item.thumbnail" :alt="item.productName"
								class="h-12 w-12 rounded-lg object-cover bg-white border border-slate-200 shrink-0" />
							<div class="flex-1 min-w-0 text-xs">
								<p class="font-bold text-slate-900 line-clamp-1">{{ item.productName }}</p>
								<p class="text-slate-500">Qty: <span class="font-semibold text-slate-800">{{
									item.quantity }}</span> &bull; {{ currency(item.salePrice) }}</p>
							</div>
							<span class="text-xs font-bold text-emerald-600 shrink-0">
								{{ currency((item.salePrice || 0) * item.quantity) }}
							</span>
						</div>
					</div>

					<dl class="space-y-2 text-sm">
						<div class="flex justify-between text-slate-500">
							<dt>Subtotal</dt>
							<dd class="text-slate-700">{{ currency(subtotal) }}</dd>
						</div>
						<div class="flex justify-between text-slate-500">
							<dt>Shipping</dt>
							<dd class="text-slate-700">{{ shippingCost === 0 ? 'Free' : currency(shippingCost) }}</dd>
						</div>
					</dl>

					<div class="my-4 border-t border-slate-100"></div>

					<label for="promoCode" class="mb-1.5 block text-xs font-medium text-slate-500">Promo code</label>
					<div class="mb-4 flex gap-2">
						<input aria-label="Promo Code" id="promoCode" v-model="promoCode" type="text"
							placeholder="Enter code"
							class="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
						<button type="button"
							class="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50"
							@click="applyPromo">
							Apply
						</button>
					</div>
					<p v-if="promoApplied" class="-mt-3 mb-3 text-xs text-emerald-600">Promo code applied</p>

					<div class="my-4 border-t border-slate-100"></div>

					<div class="flex items-center justify-between">
						<span class="text-sm font-semibold text-slate-900">Total</span>
						<span class="text-lg font-bold text-indigo-600">{{ currency(total) }}</span>
					</div>
				</section>

				<!-- Payment details -->
				<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-4 text-sm font-semibold text-slate-900">Payment details</h2>

					<div
						class="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
						<div class="space-y-3">
							<button v-for="option in walletOptions" :key="option.id" type="button"
								@click="selectedWallet = option.id"
								class="flex w-full items-center justify-between rounded-full border-2 px-4 py-3 transition"
								:class="selectedWallet === option.id
									? 'border-[#49ad35] bg-color'
									: 'border-[#49ad35]/60 bg-white hover:border-[#49ad35]'">
								<div class="flex items-center gap-3">
									<span
										class="flex h-9 w-9 flex-none items-center justify-center rounded-full text-[9px] font-extrabold leading-none"
										:class="[option.logoBg, option.logoTextColor]">
										{{ option.logoText }}
									</span>
									<span class="text-left">
										<span class="block text-sm font-bold"
											:class="selectedWallet === option.id ? 'text-white' : 'text-slate-900'">
											{{ option.name }}
										</span>
										<span class="block text-xs font-medium"
											:class="selectedWallet === option.id ? 'text-white/90' : 'text-slate-500'">
											{{ option.description }}
										</span>
									</span>
								</div>

								<span class="flex h-5 w-5 flex-none items-center justify-center rounded-full border-2"
									:class="selectedWallet === option.id ? 'border-white' : 'border-[#f5a3bb]'">
									<span v-if="selectedWallet === option.id"
										class="h-2.5 w-2.5 rounded-full bg-white"></span>
								</span>
							</button>
						</div>
					</div>

					<button type="button" :disabled="isPlacingOrder || addToCartData.length === 0"
						@click="handlePlaceOrder"
						class="mt-5 hidden w-full items-center justify-center gap-2 rounded-lg bg-green-600 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-green-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:flex">
						<Lock class="h-4 w-4" />
						{{ isPlacingOrder ? 'Processing...' : 'Place order' }}
					</button>

					<!-- <p class="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
						<ShieldCheck class="h-3.5 w-3.5" />
						SSL Encrypted Secure Transaction
					</p> -->

					<button type="button"
						class="mt-3 w-full text-center text-xs font-medium text-slate-500 hover:text-slate-700"
						@click="showCheckoutForm = false">
						‹ Back to cart
					</button>
				</section>
			</div>
		</div>
	</div>

	<ImagegenerateQrCode ref="qrModalRef" :qr-string="qrData?.qr" :qr-image="qrData?.qrImage" :amount="total"
		:order-id="createdOrderId || ''"
		:label="qrData?.label || (isAbaSelected ? 'ABA Mobile Payment' : 'Bakong KHQR Payment')"
		:transaction-id="qrData?.transactionId" :deeplink="qrData?.deeplink"
		:payment-method="qrData?.paymentMethod || (isAbaSelected ? 'ABA' : 'BAKONG')"
		:md5="qrData?.md5 || ''"
		@payment-success="handlePaymentSuccess" />

	<!-- Sticky Mobile Bottom Checkout Bar -->
	<div v-if="addToCartData.length > 0"
		class="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex items-center justify-between pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
		<div>
			<span class="text-[11px] text-slate-500 block font-medium">Total ({{ addToCartData.length }} items)</span>
			<span class="text-lg font-black text-slate-900 leading-tight">{{ currency(total) }}</span>
		</div>

		<button v-if="!showCheckoutForm" type="button" @click="goToCheckout"
			class="px-5 py-2.5 rounded-xl bg-color text-white font-bold text-sm shadow-md hover:bg-green-500 active:scale-95 flex items-center gap-1.5 transition">
			<Lock class="w-4 h-4" />
			<span>Check out</span>
		</button>

		<button v-else type="button" :disabled="isPlacingOrder" @click="handlePlaceOrder"
			class="px-5 py-2.5 rounded-xl bg-green-600 text-white font-bold text-sm shadow-md hover:bg-green-700 active:scale-95 flex items-center gap-1.5 transition disabled:opacity-60">
			<Lock class="w-4 h-4" />
			<span>{{ isPlacingOrder ? 'Processing...' : 'Pay with ABA' }}</span>
		</button>
	</div>
</template>