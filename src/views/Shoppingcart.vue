<script setup lang="ts">
import { ref, computed, onMounted, nextTick, onBeforeUnmount } from 'vue'
import { Trash, Truck, Bike, CreditCard, Wallet, Lock, ShieldCheck, ChevronDown } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { AddToCartResponse } from '../types/addToCart'
import * as AddToCartService from '../services/addToCartService'
import Swal from 'sweetalert2'
import ImagegenerateQrCode from '../utils/ImagegenerateQrCode.vue'
import type { RequestQrPaymentRequest } from '../types/generateQrRequest'
import type { AuthSession } from '../types/auth.ts'
import { useQrPaymentStore } from '../stores/requestQrPayment'
import { useCartStore } from '../stores/cartStore'
const router = useRouter()

const qrPaymentStore = useQrPaymentStore()

const cartStore = useCartStore()
/* -------------------------------------------------------------------------- */
/* Cart data                                                                   */
/* -------------------------------------------------------------------------- */

const addToCartData = ref<AddToCartResponse[]>( [] )

onMounted( async () =>
{
	const userId = authSession.user?.id
	if ( !userId ) return
	await cartStore.fetchCart( userId )
	addToCartData.value = cartStore.items

} )
function increment ( item: AddToCartResponse )
{
	if ( item.availableStock > item.quantity )
	{
		item.quantity++
	} else
	{
		Swal.fire( {
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: `Maximum stock reached, You can only buy ${ item.availableStock } items`,
			timer: 3000,
			showConfirmButton: false,
		} )
	}
}
function decrement ( item: AddToCartResponse )
{
	if ( item.quantity > 1 ) item.quantity -= 1
}
function removeItem ( id: string )
{
	addToCartData.value = addToCartData.value.filter( ( i ) => i.id !== id )
}

const navigate = ( path: string ): void =>
{
	router.push( path )
}

const currency = ( n: number ) =>
	new Intl.NumberFormat( 'en-US', { style: 'currency', currency: 'USD' } ).format( n )

/* -------------------------------------------------------------------------- */
/* Shipping form                                                              */
/* -------------------------------------------------------------------------- */

interface ShippingForm
{
	firstName: string
	lastName: string
	address: string
	city: string
	state: string
	zip: string
}

const shipping = ref<ShippingForm>( {
	firstName: 'John',
	lastName: 'Doe',
	address: '123 Luxury Ave, Suite 400',
	city: 'New York',
	state: 'NY',
	zip: '10001',
} )

/* -------------------------------------------------------------------------- */
/* Delivery method                                                            */
/* -------------------------------------------------------------------------- */

type DeliveryMethodId = 'standard' | 'express'

interface DeliveryMethod
{
	id: DeliveryMethodId
	label: string
	detail: string
	price: number
}
const trandScriptNo = ref<string>( "" );
const generateTranscriptNo = ( length: number = 8 ) =>
{
	const charts = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	trandScriptNo.value = "TLK-" + Array.from( { length }, () => charts[ Math.floor( Math.random() * charts.length ) ] ).join( "" );
	return trandScriptNo.value;
}
generateTranscriptNo()
const deliveryMethods: DeliveryMethod[] = [
	{ id: 'standard', label: 'Standard Shipping', detail: '3-5 business days', price: 0 },
	{ id: 'express', label: 'Express Delivery', detail: 'Next business day', price: 2.5 },
]

const selectedDelivery = ref<DeliveryMethodId>( 'standard' )

const shippingCost = computed( () =>
{
	const method = deliveryMethods.find( ( m ) => m.id === selectedDelivery.value )
	return method ? method.price : 0
} )

/* -------------------------------------------------------------------------- */
/* Promo code                                                                 */
/* -------------------------------------------------------------------------- */

const promoCode = ref( '' )
const promoApplied = ref( false )
function applyPromo ()
{
	if ( !promoCode.value ) return
	promoApplied.value = true
}

/* -------------------------------------------------------------------------- */
/* Totals (driven by real cart data)                                         */
/* -------------------------------------------------------------------------- */

const subtotal = computed( () =>
	addToCartData.value.reduce( ( sum, i ) => sum + i.salePrice * i.quantity, 0 )
)
const taxRate = 0.08
const tax = computed( () => subtotal.value * taxRate )
const total = computed( () => subtotal.value + shippingCost.value + tax.value )

/* -------------------------------------------------------------------------- */
/* Payment                                                                    */
/* -------------------------------------------------------------------------- */

type PaymentTab = 'card' | 'wallet'
const paymentTab = ref<PaymentTab>( 'card' )

const card = ref( {
	name: '',
	number: '',
	expiry: '',
	cvv: '',
} )

interface WalletOption
{
	id: string
	name: string
	description: string
	logoText: string
	logoBg: string
	logoTextColor: string
}

const walletOptions: WalletOption[] = [
	{
		id: 'aba',
		name: 'ABA PAY',
		description: 'Scan to pay with ABA Mobile',
		logoText: 'ABA',
		logoBg: 'bg-[#0a3d5c]',
		logoTextColor: 'text-white',
	},
	{
		id: 'khqr',
		name: 'KHQR',
		description: 'Scan to pay with any banking app',
		logoText: 'KHQR',
		logoBg: 'bg-[#e6213d]',
		logoTextColor: 'text-white',
	},
]

const selectedWallet = ref<string>( 'aba' )

/* -------------------------------------------------------------------------- */
/* Validation                                                                 */
/* -------------------------------------------------------------------------- */

const formError = ref<string | null>( null )

const validateShipping = (): string | null =>
{
	const { firstName, lastName, address, city, state, zip } = shipping.value
	if ( !firstName.trim() || !lastName.trim() ) return 'Please enter your first and last name.'
	if ( !address.trim() ) return 'Please enter a shipping address.'
	if ( !city.trim() ) return 'Please enter a city.'
	if ( !state.trim() ) return 'Please select a state.'
	if ( !/^\d{5}(-\d{4})?$/.test( zip.trim() ) ) return 'Please enter a valid ZIP code.'
	return null
}

const validateCard = (): string | null =>
{
	if ( !card.value.name.trim() ) return 'Please enter the cardholder name.'
	const digits = card.value.number.replace( /\s+/g, '' )
	if ( !/^\d{13,19}$/.test( digits ) ) return 'Please enter a valid card number.'
	if ( !/^(0[1-9]|1[0-2])\/\d{2}$/.test( card.value.expiry.trim() ) ) return 'Please enter expiry as MM/YY.'
	if ( !/^\d{3,4}$/.test( card.value.cvv.trim() ) ) return 'Please enter a valid CVV.'
	return null
}

const validateOrder = (): string | null =>
{
	if ( addToCartData.value.length === 0 ) return 'Your bag is empty.'

	const shippingError = validateShipping()
	if ( shippingError ) return shippingError

	if ( paymentTab.value === 'card' )
	{
		const cardError = validateCard()
		if ( cardError ) return cardError
	}

	return null
}

/* -------------------------------------------------------------------------- */
/* Order placement / QR modal                                                 */
/* -------------------------------------------------------------------------- */

const isPlacingOrder = ref( false )
const showQrModal = ref( false )
const qrModalRef = ref<InstanceType<typeof ImagegenerateQrCode> | null>( null )

const QR_TIMEOUT_SECONDS = 60
const timeLeft = ref( QR_TIMEOUT_SECONDS )
let timer: ReturnType<typeof setInterval> | null = null

const stopTimer = () =>
{
	if ( timer )
	{
		clearInterval( timer )
		timer = null
	}
}

const authSession: AuthSession = JSON.parse(
	sessionStorage.getItem( "auth_session" ) || "{}"
);

const email = authSession.user.email;
const id = authSession.user.id;
const userName = `${ authSession.user.firstName } ${ authSession.user.lastName }`;

const requestQrPaymentRequest = computed<RequestQrPaymentRequest>( () => ( {
	email: email,
	userName: userName,
	amount: total.value,
	transactionId: trandScriptNo.value,
	currency: 'USD'
} ) )
const qrData = ref<any>( null )
const requestQrPayment = async () =>
{
	const response = await qrPaymentStore.generateQrPaymentRequest(
		requestQrPaymentRequest.value
	)

	if ( response )
	{
		qrData.value = response

		await nextTick()
		qrModalRef.value?.openModal()
	}

	return response
}
const closeQrModal = () =>
{
	showQrModal.value = false
	stopTimer()
}

const startTimer = () =>
{
	stopTimer()
	timeLeft.value = QR_TIMEOUT_SECONDS
	timer = setInterval( () =>
	{
		if ( timeLeft.value <= 1 )
		{
			timeLeft.value = 0
			stopTimer()
			// QR code expired before the customer paid — close and let them retry.
			closeQrModal()
			formError.value = 'Payment session expired. Please try again.'
			return
		}
		timeLeft.value -= 1
	}, 1000 )
}

const placeOrder = () =>
{
	isPlacingOrder.value = true
	setTimeout( () =>
	{
		isPlacingOrder.value = false
		// TODO: navigate to an order-confirmation page once the API call is wired up.
	}, 1200 )
}

const openModal = async () =>
{
	formError.value = validateOrder()
	if ( formError.value ) return

	// Card payments don't need the QR flow — submit directly.
	if ( paymentTab.value === 'card' )
	{
		placeOrder()
		return
	}

	isPlacingOrder.value = true

	setTimeout( async () =>
	{
		showQrModal.value = true
		isPlacingOrder.value = false
		startTimer()
		await nextTick()
		qrModalRef.value
	}, 1000 )
}

onBeforeUnmount( () =>
{
	stopTimer()
} )
</script>

<template>
	<div class="mx-auto max-w-6xl m-0">
		<p v-if=" formError "
			class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
			role="alert">
			{{ formError }}
		</p>

		<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_380px]">
			<div class="space-y-1">
				<section class="rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
					<h2 class="mb-5 text-base font-semibold text-slate-900">Your items</h2>

					<div v-if=" addToCartData.length === 0 "
						class="rounded-lg bg-slate-50 p-10 text-center text-sm text-slate-500">
						Your bag is empty.
					</div>

					<div class="space-y-4">
						<div v-for=" item in addToCartData " :key=" item.id "
							class="flex gap-4 items-start rounded-lg border border-slate-100 p-4">
							<div class="h-20 w-20 rounded-lg overflow-hidden bg-slate-200 shrink-0">
								<img :src=" item.thumbnail " :alt=" item.productName "
									class="w-full h-full object-cover" />
							</div>

							<div class="flex-1 min-w-0">
								<div class="flex items-start justify-between">
									<h3 class="font-semibold text-sm text-slate-900">{{ item.productName }}</h3>
									<button class="rounded-md p-1 hover:bg-red-50" aria-label="Remove item"
										@click="removeItem( item.id )">
										<Trash class="h-4 w-4 text-red-500" />
									</button>
								</div>

								<div class="flex items-end justify-between mt-4">
									<div class="inline-flex rounded-md border border-slate-200 overflow-hidden">
										<button class="px-2.5 py-1 text-sm hover:bg-slate-50" @click="decrement( item )"
											aria-label="Decrease quantity">
											-
										</button>
										<span class="px-3 py-1 text-sm border-x border-slate-200">{{ item.quantity
										}}</span>
										<button class="px-2.5 py-1 text-sm hover:bg-slate-50" @click="increment( item )"
											aria-label="Increase quantity">
											+
										</button>
									</div>

									<p class="text-sm font-semibold text-indigo-600">{{ currency( item.salePrice )
									}}
									</p>
								</div>
							</div>
						</div>
					</div>

					<button
						class="mt-5 inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
						@click="navigate( '/inventory' )">
						<span>‹</span> Continue shopping
					</button>
				</section>

				<!-- Shipping address -->
				<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-5 flex items-center gap-2 text-base font-semibold text-slate-900">
						<Truck class="h-5 w-5 text-indigo-600" />
						Shipping address
					</h2>

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="firstName" class="mb-1.5 block text-xs font-medium text-slate-500">First
								name</label>
							<input id="firstName" v-model=" shipping.firstName " type="text" autocomplete="given-name"
								class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>
						<div>
							<label for="lastName" class="mb-1.5 block text-xs font-medium text-slate-500">Last
								name</label>
							<input id="lastName" v-model=" shipping.lastName " type="text" autocomplete="family-name"
								class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>

						<div class="sm:col-span-2">
							<label for="address" class="mb-1.5 block text-xs font-medium text-slate-500">Address</label>
							<input id="address" v-model=" shipping.address " type="text" autocomplete="street-address"
								class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>

						<div>
							<label for="city" class="mb-1.5 block text-xs font-medium text-slate-500">City</label>
							<input id="city" v-model=" shipping.city " type="text" autocomplete="address-level2"
								class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
						</div>

						<div class="grid grid-cols-2 gap-4">
							<div>
								<label for="state" class="mb-1.5 block text-xs font-medium text-slate-500">State</label>
								<div class="relative">
									<select id="state" v-model=" shipping.state "
										class="w-full appearance-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100">
										<option value="NY">NY</option>
										<option value="CA">CA</option>
										<option value="TX">TX</option>
										<option value="FL">FL</option>
									</select>
									<ChevronDown
										class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
								</div>
							</div>
							<div>
								<label for="zip" class="mb-1.5 block text-xs font-medium text-slate-500">ZIP
									Code</label>
								<input id="zip" v-model=" shipping.zip " type="text" autocomplete="postal-code"
									class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
							</div>
						</div>
					</div>
				</section>

				<!-- Delivery method -->
				<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-5 flex items-center gap-2 text-base font-semibold text-slate-900">
						<Bike class="h-5 w-5 text-indigo-600" />
						Delivery method
					</h2>

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<button v-for=" method in deliveryMethods " :key=" method.id " type="button"
							@click="selectedDelivery = method.id"
							class="flex items-start justify-between rounded-lg border p-4 text-left transition" :class=" selectedDelivery === method.id
								? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-200'
								: 'border-slate-200 hover:border-slate-300'
								">
							<div>
								<p class="text-sm font-semibold text-slate-900">{{ method.label }}</p>
								<p class="mt-1 text-xs text-slate-500">{{ method.detail }}</p>
								<p class="mt-2 text-sm font-semibold text-slate-900">
									{{ method.price === 0 ? 'Free' : currency( method.price ) }}
								</p>
							</div>
							<span
								class="mt-0.5 inline-flex h-4 w-4 flex-none items-center justify-center rounded-full border"
								:class=" selectedDelivery === method.id ? 'border-indigo-600' : 'border-slate-300' ">
								<span v-if=" selectedDelivery === method.id "
									class="h-2 w-2 rounded-full bg-indigo-600" />
							</span>
						</button>
					</div>
				</section>
			</div>

			<!-- Right column -->
			<div class="space-y-1">
				<!-- Order summary -->
				<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-4 text-base font-semibold text-slate-900">Order summary</h2>

					<dl class="space-y-2 text-sm">
						<div class="flex justify-between text-slate-500">
							<dt>Subtotal</dt>
							<dd class="text-slate-700">{{ currency( subtotal ) }}</dd>
						</div>
						<div class="flex justify-between text-slate-500">
							<dt>Shipping</dt>
							<dd class="text-slate-700">{{ shippingCost === 0 ? 'Free' : currency( shippingCost ) }}
							</dd>
						</div>
						<div class="flex justify-between text-slate-500">
							<dt>Tax</dt>
							<dd class="text-slate-700">{{ currency( tax ) }}</dd>
						</div>
					</dl>

					<div class="my-4 border-t border-slate-100" />

					<label for="promoCode" class="mb-1.5 block text-xs font-medium text-slate-500">Promo
						code</label>
					<div class="mb-4 flex gap-2">
						<input id="promoCode" v-model=" promoCode " type="text" placeholder="Enter code"
							class="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
						<button type="button"
							class="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50"
							@click=" applyPromo ">
							Apply
						</button>
					</div>
					<p v-if=" promoApplied " class="-mt-3 mb-3 text-xs text-emerald-600">Promo code applied</p>

					<div class="my-4 border-t border-slate-100" />

					<div class="flex items-center justify-between">
						<span class="text-sm font-semibold text-slate-900">Total</span>
						<span class="text-lg font-bold text-indigo-600">{{ currency( total ) }}</span>
					</div>
				</section>

				<!-- Payment details -->
				<section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 class="mb-4 text-sm font-semibold text-slate-900">Payment details</h2>

					<div class="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
						<button type="button" @click="paymentTab = 'card'"
							class="flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition"
							:class=" paymentTab === 'card' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700' ">
							<CreditCard class="h-3.5 w-3.5" />
							Card
						</button>
						<button type="button" @click="paymentTab = 'wallet'"
							class="flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition"
							:class=" paymentTab === 'wallet' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700' ">
							<Wallet class="h-3.5 w-3.5" />
							Wallet
						</button>
					</div>

					<div v-if=" paymentTab === 'card' " class="space-y-4">
						<div>
							<label for="cardName" class="mb-1.5 block text-xs font-medium text-slate-500">Cardholder
								Name</label>
							<input id="cardName" v-model=" card.name " type="text" placeholder="John Doe"
								autocomplete="cc-name"
								class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
						</div>
						<div>
							<label for="cardNumber" class="mb-1.5 block text-xs font-medium text-slate-500">Card
								Number</label>
							<div class="relative">
								<input id="cardNumber" v-model=" card.number " type="text"
									placeholder="•••• •••• •••• 4421" autocomplete="cc-number"
									class="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-9 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
								<CreditCard
									class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
							</div>
						</div>
						<div class="grid grid-cols-2 gap-4">
							<div>
								<label for="cardExpiry" class="mb-1.5 block text-xs font-medium text-slate-500">Expiry
									Date</label>
								<input id="cardExpiry" v-model=" card.expiry " type="text" placeholder="MM/YY"
									autocomplete="cc-exp"
									class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
							</div>
							<div>
								<label for="cardCvv" class="mb-1.5 block text-xs font-medium text-slate-500">CVV</label>
								<input id="cardCvv" v-model=" card.cvv " type="text" placeholder="•••"
									autocomplete="cc-csc"
									class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
							</div>
						</div>
					</div>

					<div v-else
						class="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
						<div class="space-y-3">
							<button v-for=" option in walletOptions " :key=" option.id " type="button"
								@click="selectedWallet = option.id"
								class="flex w-full items-center justify-between rounded-full border-2 px-4 py-3 transition"
								:class=" selectedWallet === option.id
									? 'border-[#49ad35] bg-[#49ad35]'
									: 'border-[#49ad35]/60 bg-white hover:border-[#49ad35]'
									">
								<div class="flex items-center gap-3">
									<span
										class="flex h-9 w-9 flex-none items-center justify-center rounded-full text-[9px] font-extrabold leading-none"
										:class=" [ option.logoBg, option.logoTextColor ] ">
										{{ option.logoText }}
									</span>
									<span class="text-left">
										<span class="block text-sm font-bold"
											:class=" selectedWallet === option.id ? 'text-white' : 'text-slate-900' ">
											{{ option.name }}
										</span>
										<span class="block text-xs font-medium"
											:class=" selectedWallet === option.id ? 'text-white/90' : 'text-slate-500' ">
											{{ option.description }}
										</span>
									</span>
								</div>

								<span class="flex h-5 w-5 flex-none items-center justify-center rounded-full border-2"
									:class=" selectedWallet === option.id ? 'border-white' : 'border-[#f5a3bb]' ">
									<span v-if=" selectedWallet === option.id "
										class="h-2.5 w-2.5 rounded-full bg-white" />
								</span>
							</button>
						</div>
					</div>

					<button type="button" :disabled=" isPlacingOrder || addToCartData.length === 0 "
						@click=" requestQrPayment "
						class="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70">
						<Lock class="h-4 w-4" />
						{{ isPlacingOrder ? 'Processing...' : 'Place order' }}
					</button>

					<p class="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
						<ShieldCheck class="h-3.5 w-3.5" />
						SSL Encrypted Secure Transaction
					</p>
				</section>
			</div>
		</div>
	</div>

	<ImagegenerateQrCode ref="qrModalRef" :qr-string=" qrData?.qr " :amount=" total " label="QR Payment"
		:transaction-id=" qrData?.transactionId " />
</template>