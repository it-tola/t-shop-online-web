<script setup lang="ts">
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import ImagegenerateQrCode from '../utils/ImagegenerateQrCode.vue'
import {
Truck,
Bike,
CreditCard,
Wallet,
Lock,
ShieldCheck,
ChevronDown,
} from 'lucide-vue-next'

const router = useRouter();

interface WalletOption {
	id: string
	name: string
	description: string
	logoText: string
	logoBg: string
	logoTextColor: string
}
interface OrderItem {
	id: string
	name: string
	variant: string
	qty: number
	price: number
	image: string
}

interface ShippingForm {
	firstName: string
	lastName: string
	address: string
	city: string
	state: string
	zip: string
}

const shipping = ref<ShippingForm>({
	firstName: 'John',
	lastName: 'Doe',
	address: '123 Luxury Ave, Suite 400',
	city: 'New York',
	state: 'NY',
	zip: '10001',
})

const items = ref<OrderItem[]>([
	{
		id: 'tote',
		name: 'Signature Leather Tote',
		variant: 'Espresso Brown',
		qty: 1,
		price: 450.0,
		image:
			'https://images.unsplash.com/photo-1591561954557-26941169b49e?w=200&q=80',
	},
	{
		id: 'sneaker',
		name: 'Urban Minimalist Sneaker',
		variant: 'Arctic White',
		qty: 1,
		price: 220.0,
		image:
			'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&q=80',
	},
])

type DeliveryMethodId = 'standard' | 'express'

interface DeliveryMethod {
	id: DeliveryMethodId
	label: string
	detail: string
	price: number
}

const deliveryMethods: DeliveryMethod[] = [
	{ id: 'standard', label: 'Standard Shipping', detail: '3-5 business days', price: 0 },
	{ id: 'express', label: 'Express Delivery', detail: 'Next business day', price: 10000 },
]

const selectedDelivery = ref<DeliveryMethodId>('standard')

type PaymentTab = 'card' | 'wallet'
const paymentTab = ref<PaymentTab>('card')

const card = ref({
	name: '',
	number: '',
	expiry: '',
	cvv: '',
})

const subtotal = computed(() =>
	items.value.reduce((sum, item) => sum + item.price * item.qty, 0)
)

const shippingCost = computed(() => {
	const method = deliveryMethods.find((m) => m.id === selectedDelivery.value)
	return method ? method.price : 0
})

const taxRate = 0.08
const tax = computed(() => subtotal.value * taxRate)

const total = computed(() => subtotal.value + shippingCost.value + tax.value)

const currency = (value: number) =>
	value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const formError = ref<string | null>(null)

const validateShipping = (): string | null => {
	const { firstName, lastName, address, city, state, zip } = shipping.value
	if (!firstName.trim() || !lastName.trim())
		return 'Please enter your first and last name.'
	if (!address.trim())
		return 'Please enter a shipping address.'
	if (!city.trim())
		return 'Please enter a city.'
	if (!state.trim())
		return 'Please select a state.'
	if (!/^\d{5}(-\d{4})?$/.test(zip.trim()))
		return 'Please enter a valid ZIP code.'
	return null
}

const validateCard = (): string | null => {
	if (!card.value.name.trim())
		return 'Please enter the cardholder name.'
	const digits = card.value.number.replace(/\s+/g, '')
	if (!/^\d{13,19}$/.test(digits))
		return 'Please enter a valid card number.'
	if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.value.expiry.trim()))
		return 'Please enter expiry as MM/YY.'
	if (!/^\d{3,4}$/.test(card.value.cvv.trim()))
		return 'Please enter a valid CVV.'
	return null
}

const validateOrder = (): string | null => {
	const shippingError = validateShipping()
	if (shippingError) return shippingError

	if (paymentTab.value === 'card') {
		const cardError = validateCard()
		if (cardError) return cardError
	}

	return null
}
const isPlacingOrder = ref(false)
const showQrModal = ref(false)
const qrModalRef = ref<InstanceType<typeof ImagegenerateQrCode> | null>(null)
const txId = ref(`BK-${Date.now().toString().slice(-6)}`)

const selectedWallet = ref<string>('khqr')

const khqrString = computed(() => {
	const amtStr = Number(total.value || 0).toFixed(2)
	return `00020101021229300012khqr@tola01090887991349520459995303840540${amtStr.length}${amtStr}5802KH5911Tola Retail6010Phnom Penh62140110${txId.value.slice(0, 10)}6304ABCD`
})

const walletOptions: WalletOption[] = [
	{
		id: 'khqr',
		name: 'Bakong KHQR',
		description: 'Scan to pay with Bakong or any bank app',
		logoText: 'KHQR',
		logoBg: 'bg-[#e1251b]',
		logoTextColor: 'text-white',
	},
	{
		id: 'in_app',
		name: 'In-App Wallet Money',
		description: 'Pay instantly using your app wallet',
		logoText: 'APP',
		logoBg: 'bg-green-600',
		logoTextColor: 'text-white',
	},
	{
		id: 'aba',
		name: 'ABA PAY',
		description: 'Scan to pay with ABA Mobile',
		logoText: 'ABA',
		logoBg: 'bg-[#0a3d5c]',
		logoTextColor: 'text-white',
	},
]

/* Countdown timer used while the QR payment modal is open */
const QR_TIMEOUT_SECONDS = 60
const timeLeft = ref(QR_TIMEOUT_SECONDS)
let timer: ReturnType<typeof setInterval> | null = null
const stopTimer = () => {
	if (timer) {
		clearInterval(timer)
		timer = null
	}
}

const closeQrModal = () => {
	showQrModal.value = false
	stopTimer()
}

const startTimer = () => {
	stopTimer()
	timeLeft.value = QR_TIMEOUT_SECONDS
	timer = setInterval(() => {
		if (timeLeft.value <= 1) {
			timeLeft.value = 0
			stopTimer()
			closeQrModal()
			formError.value = 'Payment session expired. Please try again.'
			return
		}
		timeLeft.value -= 1
	}, 1000)
}

const placeOrder = () => {
	isPlacingOrder.value = true
	setTimeout(() => {
		isPlacingOrder.value = false
	}, 1200)
}

const openModal = async () => {
	formError.value = validateOrder()
	if (formError.value) return

	if (paymentTab.value === 'card') {
		placeOrder()
		return
	}

	txId.value = `BK-${Date.now().toString().slice(-6)}`
	isPlacingOrder.value = true

	setTimeout(async () => {
		showQrModal.value = true
		isPlacingOrder.value = false
		await nextTick()
		qrModalRef.value?.openModal()
	}, 350)
}

const handleQrPaymentSuccess = () => {
	stopTimer()
	showQrModal.value = false
}

onBeforeUnmount(() => {
	stopTimer()
})
</script>

<template>
	<div class="min-h-screen bg-slate-50 py-10 px-4">
		<div class="mx-auto max-w-5xl">
			<header class="mb-8">
				<h1 class="text-2xl font-bold text-slate-900">Checkout</h1>
				<p class="mt-1 text-sm text-slate-500">
					Review your items and complete your purchase.
				</p>
			</header>

			<p v-if="formError"
				class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
				role="alert">
				{{ formError }}
			</p>

			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
				<div class="space-y-6">
					<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
						<h2 class="mb-5 flex items-center gap-2 text-base font-semibold text-slate-900">
							<Truck aria-hidden="true" class="h-5 w-5 text-indigo-600" />
							Shipping address
						</h2>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<div>
								<label for="firstName" class="mb-1.5 block text-xs font-medium text-slate-500">First
									name</label>
								<input aria-label="First Name" id="firstName" v-model="shipping.firstName" type="text"
									autocomplete="given-name"
									class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
							</div>
							<div>
								<label for="lastName" class="mb-1.5 block text-xs font-medium text-slate-500">Last
									name</label>
								<input aria-label="Last Name" id="lastName" v-model="shipping.lastName" type="text"
									autocomplete="family-name"
									class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
							</div>

							<div class="sm:col-span-2">
								<label for="address"
									class="mb-1.5 block text-xs font-medium text-slate-500">Address</label>
								<input aria-label="Address" id="address" v-model="shipping.address" type="text"
									autocomplete="street-address"
									class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
							</div>

							<div>
								<label for="city" class="mb-1.5 block text-xs font-medium text-slate-500">City</label>
								<input aria-label="City" id="city" v-model="shipping.city" type="text"
									autocomplete="address-level2"
									class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
							</div>

							<div class="grid grid-cols-2 gap-4">
								<div>
									<label for="state"
										class="mb-1.5 block text-xs font-medium text-slate-500">State</label>
									<div class="relative">
										<select id="state" aria-label="State or province" v-model="shipping.state"
											class="w-full appearance-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100">
											<option value="NY">NY</option>
											<option value="CA">CA</option>
											<option value="TX">TX</option>
											<option value="FL">FL</option>
										</select>
										<ChevronDown aria-hidden="true"
											class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
									</div>
								</div>
								<div>
									<label for="zip" class="mb-1.5 block text-xs font-medium text-slate-500">ZIP
										Code</label>
									<input aria-label="ZIP Code" id="zip" v-model="shipping.zip" type="text"
										autocomplete="postal-code"
										class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
								</div>
							</div>
						</div>
					</section>

					<!-- Delivery method -->
					<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
						<h2 class="mb-5 flex items-center gap-2 text-base font-semibold text-slate-900">
							<Bike aria-hidden="true" class="h-5 w-5 text-indigo-600" />
							Delivery method
						</h2>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<button v-for="method in deliveryMethods" :key="method.id" type="button"
								@click="selectedDelivery = method.id"
								class="flex items-start justify-between rounded-lg border p-4 text-left transition"
								:class="selectedDelivery === method.id
									? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-200'
									: 'border-slate-200 hover:border-slate-300'
									">
								<div>
									<p class="text-sm font-semibold text-slate-900">{{ method.label }}</p>
									<p class="mt-1 text-xs text-slate-500">{{ method.detail }}</p>
									<p class="mt-2 text-sm font-semibold text-slate-900">
										{{ method.price === 0 ? 'Free' : currency(method.price) }}
									</p>
								</div>
								<span
									class="mt-0.5 inline-flex h-4 w-4 flex-none items-center justify-center rounded-full border"
									:class="selectedDelivery === method.id
										? 'border-indigo-600'
										: 'border-slate-300'
										">
									<span v-if="selectedDelivery === method.id"
										class="h-2 w-2 rounded-full bg-indigo-600" />
								</span>
							</button>
						</div>
					</section>
				</div>

				<div class="space-y-6">
					<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
						<h2 class="mb-4 text-base font-semibold text-slate-900">Order summary</h2>

						<ul class="space-y-4">
							<li v-for="item in items" :key="item.id" class="flex gap-3">
								<img fetchpriority="high" :src="item.image" :alt="item.name"
									class="h-14 w-14 flex-none rounded-lg object-cover" decoding="async" />
								<div class="flex-1 text-sm">
									<p class="font-medium text-slate-900">{{ item.name }}</p>
									<p class="mt-0.5 text-xs text-slate-500">
										{{ item.variant }} | Qty: {{ item.qty }}
									</p>
									<p class="mt-1.5 font-semibold text-slate-900">
										{{ currency(item.price) }}
									</p>
								</div>
							</li>
						</ul>

						<div class="my-4 border-t border-slate-100" />

						<dl class="space-y-2 text-sm">
							<div class="flex justify-between text-slate-500">
								<dt>Subtotal</dt>
								<dd class="text-slate-700">{{ currency(subtotal) }}</dd>
							</div>
							<div class="flex justify-between text-slate-500">
								<dt>Shipping</dt>
								<dd class="text-slate-700">
									{{ shippingCost === 0 ? 'Free' : currency(shippingCost) }}
								</dd>
							</div>
							<div class="flex justify-between text-slate-500">
								<dt>Tax</dt>
								<dd class="text-slate-700">{{ currency(tax) }}</dd>
							</div>
						</dl>

						<div class="my-4 border-t border-slate-100" />

						<div class="flex items-center justify-between">
							<span class="text-sm font-semibold text-slate-900">Total</span>
							<span class="text-lg font-bold text-indigo-600">{{ currency(total) }}</span>
						</div>
					</section>

					<section class="rounded-2xl border border-slate-200 bg-white p-6">
						<h2 class="mb-4 text-lg font-bold text-slate-900">Payment details</h2>

						<div class="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1.5">
							<button aria-label="card credit" type="button" @click="paymentTab = 'card'"
								class="flex items-center justify-center gap-2 rounded-lg py-2.5 text-base font-semibold transition cursor-pointer"
								:class="paymentTab === 'card'
									? 'bg-green-600 text-white shadow-sm'
									: 'text-slate-600 hover:text-slate-900'
									">
								<CreditCard class="h-4 w-4" aria-hidden="true"/>
								Card
							</button>
							<button type="button" aria-label="wallet" @click="paymentTab = 'wallet'"
								class="flex items-center justify-center gap-2 rounded-lg py-2.5 text-base font-semibold transition cursor-pointer"
								:class="paymentTab === 'wallet'
									? 'bg-green-600 text-white shadow-sm'
									: 'text-slate-600 hover:text-slate-900'
									">
								<Wallet class="h-4 w-4" aria-hidden="true"/>
								Bakong / Wallet
							</button>
						</div>

						<div v-if="paymentTab === 'card'" class="space-y-4">
							<div>
								<label for="cardName" class="mb-1.5 block text-base font-medium text-slate-700">Cardholder
									Name</label>
								<input aria-label="Cardholder Name" id="cardName" v-model="card.name" type="text"
									placeholder="John Doe" autocomplete="cc-name"
									class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100" />
							</div>
							<div>
								<label for="cardNumber" class="mb-1.5 block text-base font-medium text-slate-700">Card
									Number</label>
								<div class="relative">
									<input aria-label="Card Number" id="cardNumber" v-model="card.number" type="text"
										placeholder="•••• •••• •••• 4421" autocomplete="cc-number"
										class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-base text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100" />
									<CreditCard aria-hidden="true"
										class="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
								</div>
							</div>
							<div class="grid grid-cols-2 gap-4">
								<div>
									<label for="cardExpiry"
										class="mb-1.5 block text-base font-medium text-slate-700">Expiry Date</label>
									<input aria-label="Card Expiry Date" id="cardExpiry" v-model="card.expiry"
										type="text" placeholder="MM/YY" autocomplete="cc-exp"
										class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100" />
								</div>
								<div>
									<label for="cardCvv"
										class="mb-1.5 block text-base font-medium text-slate-700">CVV</label>
									<input aria-label="Card CVV" id="cardCvv" v-model="card.cvv" type="text"
										placeholder="•••" autocomplete="cc-csc"
										class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100" />
								</div>
							</div>
						</div>

						<div v-else
							class="rounded-2xl border border-dashed border-green-200 bg-green-50/30 p-4 text-center text-base text-slate-600">
							<div class="space-y-3">
								<button aria-label="select wallet" v-for="option in walletOptions" :key="option.id" type="button"
									@click="selectedWallet = option.id"
									class="flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3.5 transition cursor-pointer"
									:class="selectedWallet === option.id
										? 'border-green-600 bg-green-600 text-white'
										: 'border-green-600/30 bg-white hover:border-green-600'
										">
									<div class="flex items-center gap-3 text-left">
										<span
											class="flex h-10 w-10 flex-none items-center justify-center rounded-xl text-base font-extrabold leading-none"
											:class="selectedWallet === option.id ? 'bg-white text-green-600' : [option.logoBg, option.logoTextColor]">
											{{ option.logoText }}
										</span>
										<span>
											<span class="block text-base font-bold"
												:class="selectedWallet === option.id ? 'text-white' : 'text-slate-900'">
												{{ option.name }}
											</span>
											<span class="block text-base font-medium"
												:class="selectedWallet === option.id ? 'text-green-50' : 'text-slate-600'">
												{{ option.description }}
											</span>
										</span>
									</div>

									<span
										class="flex h-5 w-5 flex-none items-center justify-center rounded-full border-2"
										:class="selectedWallet === option.id
											? 'border-white'
											: 'border-green-600/50'
											">
										<span v-if="selectedWallet === option.id"
											class="h-2.5 w-2.5 rounded-full bg-white" />
									</span>
								</button>
							</div>
						</div>

						<button type="button" aria-label="modal" :disabled="isPlacingOrder" @click="openModal"
							class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-base font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer">
							<Lock class="h-5 w-5" aria-hidden="true" />
							{{ isPlacingOrder ? 'Processing...' : 'Place order' }}
						</button>

						<p class="mt-3 flex items-center justify-center gap-1.5 text-base text-slate-500">
							<ShieldCheck aria-hidden="true" class="h-4 w-4 text-green-600" />
							SSL Encrypted Secure Transaction
						</p>
					</section>
				</div>
			</div>
		</div>
		<ImagegenerateQrCode
			ref="qrModalRef"
			label="Tola Retail"
			:amount="total"
			:qr-string="khqrString"
			:transaction-id="txId"
			:payment-method="selectedWallet === 'aba' ? 'ABA' : 'BAKONG'"
			:is-preview-fallback="true"
			@payment-success="handleQrPaymentSuccess"
		/>
	</div>
</template>