<script setup lang="ts">
import { ref, computed, onMounted, nextTick, onBeforeUnmount } from 'vue'
import { Trash, Truck, Bike, Lock, ShieldCheck, CircleOff } from 'lucide-vue-next'
import image from "../assets/LogoStore.png"
import { useRouter } from 'vue-router'
import { useHead } from "@vueuse/head"
import type { AddToCartResponse } from '../types/addToCart'
import Swal from 'sweetalert2'
import ImagegenerateQrCode from '../utils/ImagegenerateQrCode.vue'
import type { RequestQrPaymentRequest } from '../types/generateQrRequest'
import type { AuthSession } from '../types/auth.ts'
import { useQrPaymentStore } from '../stores/requestQrPayment'
import { useDeliverySettingStore } from '../stores/deliverySetting.store'
import type { DeliverySettingResponse } from '../types/deliverySetting'
import type { WalletOption } from '../types/wallet.ts'
import { useCartStore } from '../stores/cartStore'
import type { CreateOrderRequest } from '../types/orderProduct'
import { useOrderIteamStore } from '../stores/OrderIteam.store.ts'
import { useAuthStore } from '../stores/auth.store.ts'

const router = useRouter()
const authStore = useAuthStore()
const authSession: Partial<AuthSession> = JSON.parse(
	localStorage.getItem("auth_session") || sessionStorage.getItem("auth_session") || "{}");
const orderIteamStore = useOrderIteamStore()
const deliverySetting = useDeliverySettingStore()
const deliverySettingResponse = ref<DeliverySettingResponse[]>([])
const email = computed(() => authStore.user?.email || authSession.user?.email || '');
const id = computed(() => authStore.user?.id || authSession.user?.id || '');
const firstName = computed(() => authStore.user?.firstName || authSession.user?.firstName || '');
const lastName = computed(() => authStore.user?.lastName || authSession.user?.lastName || '');
const userName = computed(() => `${firstName.value} ${lastName.value}`.trim());
const qrPaymentStore = useQrPaymentStore()
const cartStore = useCartStore()
const addToCartData = ref<AddToCartResponse[]>([])
const selectedWallet = ref<string>('ABA Pay')
const formError = ref<string | null>(null)
const isPlacingOrder = ref(false)
const qrModalRef = ref<InstanceType<typeof ImagegenerateQrCode> | null>(null)
let timer: ReturnType<typeof setInterval> | null = null
const promoCode = ref('')
const promoApplied = ref(false)
const createdOrderId = ref<string | null>(null)
console.log(createdOrderId.value)
const createOrderRequest = computed<CreateOrderRequest>(() => ({
	userId: id.value,
	orderItems: addToCartData.value.map((items) => {
		return {
			productId: items.productId,
			quantity: items.quantity
		}
	})
}))

useHead({
	title: "Checkout | Skin Care Store",
	meta: [
		{
			property: "og:title",
			content: "Checkout | Skin Care Store",
		},
		{
			property: "og:description",
			content: "Complete your skincare order securely.",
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
	const userId = authSession.user?.id
	if (!userId) return
	await cartStore.fetchCart(userId)
	addToCartData.value = cartStore.items
	await deliverySetting.getDeliveryMethodUserViewerStore()
	deliverySettingResponse.value = deliverySetting.item
})

function increment(item: AddToCartResponse) {
	if (item.availableStock > item.quantity) {
		item.quantity++
	} else {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: `Maximum stock reached, You can only buy ${item.availableStock} items`,
			timer: 3000,
			showConfirmButton: false,
		})
	}
}

function decrement(item: AddToCartResponse) {
	if (item.quantity > 1) item.quantity -= 1
}

function removeItem(id: string) {
	addToCartData.value = addToCartData.value.filter((i) => i.id !== id)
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
}

const shipping = ref<ShippingForm>({
	firstName: firstName.value,
	lastName: lastName.value,
	address: '',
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
		id: 'ABA',
		name: 'ABA',
		description: 'Scan to pay with ABA Mobile',
		logoText: 'ABA',
		logoBg: 'bg-[#0a3d5c]',
		logoTextColor: 'text-white',
	},
	{
		id: 'KHQR',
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


const requestQrPaymentRequest = computed<RequestQrPaymentRequest>(() => ({
	email: email.value,
	userName: userName.value,
	amount: total.value,
	transactionId: trandScriptNo.value,
	currency: 'USD',
	payMethod: selectedWallet.value,
	orderId: createdOrderId.value ?? '',
}))
const qrData = ref<any>(null)
const requestQrPayment = async () => {
	const response = await qrPaymentStore.generateQrPaymentRequest(
		requestQrPaymentRequest.value
	)
	if (response) {
		qrData.value = response
		await nextTick()
		qrModalRef.value?.openModal()
	}
	return response
}

onBeforeUnmount(() => {
	stopTimer()
})
const showCheckoutForm = ref(false)
const goToCheckout = async () => {
	if (addToCartData.value.length === 0) return

	isPlacingOrder.value = true
	showCheckoutForm.value = true

	try {
		const response = await orderIteamStore.checkOutProduct(
			createOrderRequest.value
		)

		createdOrderId.value = response.data.id

		await requestQrPayment()

		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: response.message,
			timer: 2000,
			showConfirmButton: false,
		})
	} catch (error: any) {
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "error",
			title: error.message,
			timer: 2000,
			showConfirmButton: false,
		})
	} finally {
		isPlacingOrder.value = false
	}
}
// const goToCheckout = async () => {
// 	if (addToCartData.value.length === 0) return
// 	showCheckoutForm.value = true
// 	try {
// 		const response = await orderIteamStore.checkOutProduct(createOrderRequest.value)
// 		createdOrderId.value = response.data.id

// 		console.log("Created Order ID:", createdOrderId.value)

// 		await requestQrPayment()
// 		Swal.fire({
// 			toast: true,
// 			position: "top-end",
// 			icon: "success",
// 			title: response.message,
// 			timer: 2000,
// 			showConfirmButton: false,
// 		})
// 		await requestQrPayment()
// 	}
// 	catch (error: any) {
// 		Swal.fire({
// 			toast: true,
// 			position: "top-end",
// 			icon: "error",
// 			title: error.message,
// 			timer: 2000,
// 			showConfirmButton: false,
// 		})
// 	}
// 	finally {
// 		isPlacingOrder.value = false
// 	}
// }
</script>

<template>
	<div class="w-full max-w-none mx-0 py-1">
		<p v-if="formError"
			class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
			role="alert">
			{{ formError }}
		</p>

		<div
			:class="['grid gap-6', showCheckoutForm ? 'grid-cols-1 lg:grid-cols-[1fr_380px]' : 'max-w-3xl mx-auto w-full']">
			<div class="w-full space-y-1">
				<!-- Shipping address -->
				<section v-if="showCheckoutForm" class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-5 flex items-center gap-2 text-base font-semibold text-slate-900">
						<Truck class="h-5 w-5 text-indigo-600" />
						Shipping address
					</h2>

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="firstName" class="mb-1.5 block text-xs font-medium text-slate-500">First
								name</label>
							<input aria-label="First Name" id="firstName" v-model="shipping.firstName" type="text" autocomplete="given-name"
								placeholder="Jon"
								class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>
						<div>
							<label for="lastName" class="mb-1.5 block text-xs font-medium text-slate-500">Last
								name</label>
							<input aria-label="Last Name" id="lastName" placeholder="Doe" v-model="shipping.lastName" type="text"
								autocomplete="family-name"
								class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>

						<div class="sm:col-span-2">
							<label for="address" class="mb-1.5 block text-xs font-medium text-slate-500">Address</label>
							<input aria-label="Address" id="address" placeholder="address" v-model="shipping.address" type="text"
								autocomplete="street-address"
								class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>
					</div>
				</section>

				<!-- Delivery method -->
				<section v-if="showCheckoutForm" class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-5 flex items-center gap-2 text-base font-semibold text-slate-900">
						<Bike class="h-5 w-5 text-indigo-600" />
						Delivery method
					</h2>

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<button v-for="method in deliverySettingResponse" :key="method.id" type="button"
							@click="selectedDelivery = method.id"
							class="flex items-start justify-between rounded-lg border p-4 text-left transition" :class="selectedDelivery === method.id
								? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-200'
								: 'border-slate-200 hover:border-slate-300'">
							<div>
								<p class="text-sm font-semibold text-slate-900">{{ method.settingKey }}</p>
								<p class="mt-1 text-xs text-slate-500">Express Delivery</p>
								<p class="mt-2 text-sm font-semibold text-slate-900">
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

				<!-- Items -->
				<div v-if="addToCartData.length === 0" class="rounded-lg p-10 text-center text-sm text-slate-500">
					<CircleOff /> Your bag is empty. No items for check out !!
				</div>
				<section v-else
					class="w-full bg-white px-0 py-3 sm:px-2 sm:py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
					<div class="w-full max-w-5xl mx-auto">
						<!-- Header -->
						<div class="flex items-center justify-between mb-4 sm:mb-5">
							<h2 class="text-base sm:text-lg font-semibold text-slate-900">
								Your items
							</h2>

							<span class="text-xs sm:text-sm text-slate-500">
								{{ addToCartData.length }} item{{ addToCartData.length > 1 ? 's' : '' }}
							</span>
						</div>

						<!-- Cart items -->
						<div class="space-y-3 sm:space-y-4">
							<div v-for="item in addToCartData" :key="item.id"
								class="w-full flex gap-3 sm:gap-4 items-start rounded-xl border border-slate-100 bg-white p-3 sm:p-4 shadow-sm">
								<!-- Product image -->
								<div class="h-20 w-20 sm:h-24 sm:w-24 rounded-lg overflow-hidden bg-slate-200 shrink-0">
									<img loading="lazy" :src="item.thumbnail" :alt="item.productName"
										class="w-full h-full object-cover" />
								</div>

								<!-- Product information -->
								<div class="flex-1 min-w-0">
									<!-- Name + remove -->
									<div class="flex items-start justify-between gap-2">
										<h3
											class="font-semibold text-sm sm:text-base text-slate-900 leading-5 line-clamp-2 min-w-0">
											{{ item.productName }}
										</h3>

										<button type="button"
											class="rounded-md p-1.5 shrink-0 hover:bg-red-50 active:bg-red-100"
											aria-label="Remove item" @click="removeItem(item.id)">
											<Trash class="h-4 w-4 text-red-500" />
										</button>
									</div>

									<!-- Quantity + price -->
									<div class="flex flex-wrap items-center justify-between gap-3 mt-4">
										<!-- Quantity -->
										<div
											class="inline-flex rounded-lg border border-slate-200 overflow-hidden shrink-0">
											<button type="button"
												class="px-3 py-1.5 text-sm hover:bg-slate-50 active:bg-slate-100"
												@click="decrement(item)" aria-label="Decrease quantity">
												−
											</button>

											<span
												class="min-w-9 text-center px-2 py-1.5 text-sm border-x border-slate-200">
												{{ item.quantity }}
											</span>

											<button type="button"
												class="px-3 py-1.5 text-sm hover:bg-slate-50 active:bg-slate-100"
												@click="increment(item)" aria-label="Increase quantity">
												+
											</button>
										</div>

										<!-- Price -->
										<p class="text-sm sm:text-base font-semibold text-indigo-600 whitespace-nowrap">
											{{ currency(item.salePrice) }}
										</p>
									</div>
								</div>
							</div>
						</div>

						<!-- Checkout -->
						<div class="mt-5 sm:mt-6 flex justify-end pb-2">
							<button type="button" :disabled="addToCartData.length === 0" @click="goToCheckout"
								class="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-color px-6 py-3 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-70">
								<Lock class="h-4 w-4" />
								Check out
							</button>
						</div>
					</div>
				</section>
			</div>

			<!-- Right column: summary + payment, only when checking out -->
			<div v-if="showCheckoutForm" class="space-y-1">
				<!-- Order summary -->
				<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-4 text-base font-semibold text-slate-900">Order summary</h2>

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
						<input aria-label="Promo Code" id="promoCode" v-model="promoCode" type="text" placeholder="Enter code"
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
						@click="requestQrPayment"
						class="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-70">
						<Lock class="h-4 w-4" />
						{{ isPlacingOrder ? 'Processing...' : 'Place order' }}
					</button>

					<p class="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
						<ShieldCheck class="h-3.5 w-3.5" />
						SSL Encrypted Secure Transaction
					</p>

					<button type="button"
						class="mt-3 w-full text-center text-xs font-medium text-slate-500 hover:text-slate-700"
						@click="showCheckoutForm = false">
						‹ Back to cart
					</button>
				</section>
			</div>
		</div>
	</div>

	<ImagegenerateQrCode ref="qrModalRef" :qr-string="qrData?.qr" :amount="total" label="QR Payment"
		:transaction-id="qrData?.transactionId" />
</template>