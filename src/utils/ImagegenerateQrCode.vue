<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import QRCode from 'qrcode'
import khqr from '../assets/KHQR_Logo.svg.png'
import shopLogo from '../assets/tola-store.png'
import { DollarSign, CheckCircle2, RefreshCw } from 'lucide-vue-next'
import { payWayService } from '../services/abaService'
import { checkBakongPayment } from '../services/generateQrService'

interface Props {
	label?: string
	amount?: number
	currencySymbol?: string
	qrString?: string
	qrImage?: string
	transactionId?: string
	deeplink?: string
	paymentMethod?: string
	orderId?: string
	md5?: string
}

const props = withDefaults(defineProps<Props>(), {
	label: 'shopKh',
	amount: 10,
	currencySymbol: '',
	transactionId: '',
	qrString: '',
	qrImage: '',
	deeplink: '',
	paymentMethod: 'KHQR',
	orderId: '',
	md5: ''
})

const emit = defineEmits<{
	(e: 'payment-success', data: any): void
	(e: 'close'): void
}>()

const qrImage = ref<string>('')
const QR_TIMEOUT_SECONDS = 300
const timeLeft = ref(QR_TIMEOUT_SECONDS)
let timer: ReturnType<typeof setInterval> | null = null
let pollingTimer: ReturnType<typeof setInterval> | null = null

const isChecking = ref(false)
const isPaid = ref(false)
const checkError = ref('')
const paymentExpired = ref(false)
let pollInFlight = false
const paymentModal = ref<HTMLDialogElement | null>(null)

const generateQr = async (value: string) => {
	if (!value) return

	qrImage.value = await QRCode.toDataURL(value, {
		width: 300,
		margin: 1,
		errorCorrectionLevel: 'H',
		color: {
			dark: '#0a1a3a',
			light: '#ffffff'
		}
	})
}

watch(
	() => [props.qrString, props.qrImage],
	([valStr, valImg]) => {
		if (valImg && (valImg.startsWith('data:image') || valImg.startsWith('http'))) {
			qrImage.value = valImg
		} else if (valStr) {
			generateQr(valStr)
		}
	},
	{ immediate: true }
)

const isOpen = ref(false)

const openModal = () => {
	isOpen.value = true
	isPaid.value = false
	checkError.value = ''
	paymentExpired.value = false
	try {
		paymentModal.value?.showModal()
	} catch (e) { }
	startTimer()
	startPolling()

	// If user is on a mobile device and deeplink is available, auto-open ABA app
	if (props.deeplink && typeof window !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
		setTimeout(() => {
			openAbaApp()
		}, 600)
	}
}

const openAbaApp = () => {
	if (props.deeplink && typeof window !== 'undefined') {
		window.location.href = props.deeplink
	}
}

const closeModal = () => {
	clearTimer()
	stopPolling()
	isOpen.value = false
	try {
		paymentModal.value?.close()
	} catch (e) { }
	emit('close')
}

const isBakong = computed(() => {
	const method = (props.paymentMethod || '').toUpperCase()
	return method === 'BAKONG' || method === 'KHQR' || (Boolean(props.md5) && !props.deeplink)
})

const checkPaymentStatus = async () => {
	// 1. If Bakong / KHQR payment or md5 is provided, check with Bakong checkPayment endpoint
	if (isBakong.value || props.md5) {
		const md5 = props.md5
		if (!md5) return null
		if (pollInFlight) return false

		pollInFlight = true
		isChecking.value = true
		checkError.value = ''
		try {
			const res = await checkBakongPayment(md5)
			if (res?.error) {
				checkError.value = res.error
				stopPolling()
				return false
			}
			const data = res?.data
			if (String(res?.responseCode) === '0' && data != null) {
				isPaid.value = true
				clearTimer()
				stopPolling()
				emit('payment-success', data ?? res)
				setTimeout(() => {
					closeModal()
				}, 2000)
				return true
			}
			return false
		} catch (err) {
			checkError.value = 'Could not check payment due to a network error. Please retry.'
			stopPolling()
			return false
		} finally {
			isChecking.value = false
			pollInFlight = false
		}
	}

	// 2. Otherwise check with ABA PayWay
	const tranId = props.transactionId
	const orderId = props.orderId
	if (!tranId && !orderId) return null

	isChecking.value = true
	try {
		let res: any = null
		if (tranId) {
			res = await payWayService.checkPayment(tranId)
		} else if (orderId) {
			res = await payWayService.checkPaymentByOrder(orderId)
		}

		const data = res?.data ?? res
		const pStatus = (data?.paymentStatus || data?.payment_status || res?.paymentStatus || '').toUpperCase()
		const oStatus = (data?.orderStatus || data?.order_status || res?.orderStatus || '').toUpperCase()

		if (pStatus === 'PAID' || pStatus === 'APPROVED' || oStatus === 'PAID') {
			isPaid.value = true
			clearTimer()
			stopPolling()
			emit('payment-success', data)
			setTimeout(() => {
				closeModal()
			}, 2000)
			return true
		}
		return false
	} catch (err) {
		// Silently continue polling
		return false
	} finally {
		isChecking.value = false
	}
}

const startPolling = () => {
	stopPolling()
	// Poll every four seconds while the QR is valid.
	pollingTimer = setInterval(() => {
		checkPaymentStatus()
	}, 4000)
}

const stopPolling = () => {
	if (pollingTimer) {
		clearInterval(pollingTimer)
		pollingTimer = null
	}
}

const startTimer = () => {
	clearTimer()
	timeLeft.value = QR_TIMEOUT_SECONDS

	timer = setInterval(() => {
		if (timeLeft.value <= 1) {
			timeLeft.value = 0
			paymentExpired.value = true
			stopPolling()
			clearTimer()
		} else {
			timeLeft.value--
		}
	}, 1000)
}

const clearTimer = () => {
	if (timer) {
		clearInterval(timer)
		timer = null
	}
}

const formattedTime = computed(() => {
	const m = Math.floor(timeLeft.value / 60)
	const s = timeLeft.value % 60
	return `${m}:${s.toString().padStart(2, '0')}`
})

const formattedAmount = computed(() =>
	Number(props.amount || 0).toLocaleString('en-US')
)

onUnmounted(() => {
	clearTimer()
	stopPolling()
})

defineExpose({ openModal, closeModal, checkPaymentStatus })
</script>
<template>
	<Teleport to="body">
		<dialog ref="paymentModal" :class="['modal', { 'modal-open': isOpen }]" class="z-[9999]" :open="isOpen">
			<div
				class="modal-box payment-modal-box w-full max-w-[900px] p-0 overflow-hidden font-sans bg-white relative z-50">

				<!-- SUCCESS OVERLAY IF PAYMENT VERIFIED -->
				<div v-if="isPaid"
					class="p-8 text-center flex flex-col items-center justify-center min-h-[380px] bg-white">
					<div
						class="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 animate-bounce">
						<CheckCircle2 class="w-10 h-10" />
					</div>
					<h3 class="font-bold text-xl text-slate-900">Payment Successful!</h3>
					<p class="text-xs text-slate-500 mt-1 mb-4">Your order has been updated to PAID in our database.</p>
					<div class="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-mono font-bold rounded-full">
						Transaction Verified
					</div>
				</div>

				<div v-else class="payment-layout">
					<aside class="shop-panel">
						<div class="shop-brand">
							<img :src="shopLogo" alt="Shop logo" class="shop-logo" />
							<div>
								<p class="shop-name">SkinCare Store</p>
								<p class="shop-caption">A simple and secure checkout</p>
							</div>
						</div>
						<div class="shop-message">
							<span class="secure-mark">✓</span>
							<p>Scan the code with your banking app to complete your payment.</p>
						</div>
						<p class="shop-secure">Secure payment · Powered by KHQR</p>
					</aside>
					<section class="payment-panel">
						<!-- <div class="flex items-center justify-between px-4 pt-4">
						<span class="text-lg font-bold text-red-600 font-mono">
							{{ formattedTime }}
						</span>

						<button type="button" @click="closeModal" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 text-slate-500">
							✕
						</button>
					</div> -->

						<!-- TOP BAR -->
						<div class="relative">
							<div class="bg-[#ec2f35] h-14 flex items-center justify-center px-6">
								<img loading="lazy" :src="khqr" class="h-5 w-auto object-contain logo-white"
									alt="KHQR Logo" />
							</div>
							<div class="header-extension"></div>
						</div>

						<!-- BODY -->
						<div class="px-6 pt-4 pb-6">

							<!-- Merchant -->
							<div class="mb-3">
								<p class="text-xs uppercase text-gray-400">Merchant</p>
								<p class="text-base font-semibold text-gray-800">
									{{ label }}
								</p>
							</div>

							<!-- Amount -->
							<div class="mb-5">
								<p class="text-xs uppercase text-gray-400">Amount</p>
								<div class="flex items-end gap-1">
									<span class="text-xl text-gray-700">
										<DollarSign />
										{{ currencySymbol }}
									</span>
									<span class="text-xl font-bold text-gray-900">
										{{ formattedAmount }}
									</span>
								</div>
							</div>

							<!-- Open in ABA Mobile App Button -->
							<div v-if="deeplink" class="mb-4">
								<button type="button" @click="openAbaApp"
									class="w-full py-3.5 px-4 rounded-2xl bg-[#005477] hover:bg-[#003d57] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#005477]/25 transition active:scale-[0.98]">
									<svg class="w-5 h-5 fill-current" viewBox="0 0 24 24">
										<path
											d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z" />
									</svg>
									<span>Pay in ABA Mobile App</span>
								</button>

								<div class="relative flex py-3 items-center">
									<div class="flex-grow border-t border-slate-200"></div>
									<span
										class="flex-shrink mx-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">or
										scan KHQR below</span>
									<div class="flex-grow border-t border-slate-200"></div>
								</div>
							</div>

							<!-- QR -->
							<div class="flex justify-center">
								<div class="relative w-[220px] h-[220px] p-2 border rounded-xl bg-white shadow-inner">

									<img loading="lazy" v-if="qrImage" :src="qrImage"
										class="w-full h-full object-contain" alt="QR Code" />

									<div v-else class="flex items-center justify-center h-full">
										<div
											class="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full">
										</div>
									</div>

									<!-- center icon -->
									<div v-if="qrImage"
										class="absolute inset-0 flex items-center justify-center pointer-events-none">
										<div
											class="w-12 h-12 rounded-full bg-red-600 border-4 border-white flex items-center justify-center shadow-md">
											<DollarSign v-if="currencySymbol !== '៛'" class="text-white" />
											<span v-else class="text-white text-sm font-bold">
												{{ currencySymbol }}
											</span>
										</div>
									</div>

								</div>
							</div>

							<!-- Live verification indicator -->
							<div
								class="mt-3 flex items-center justify-center gap-2 py-1 px-3 bg-slate-50 border border-slate-200/60 rounded-full text-[11px] text-slate-500 max-w-fit mx-auto">
								<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
								<span>{{ isBakong ? 'Auto-verifying payment with Bakong KHQR...' :
									'Auto-verifyingpayment with ABA...' }}</span>
							</div>
							<p v-if="checkError" role="alert" class="mt-2 text-center text-xs text-red-600">{{
								checkError }}</p>
							<p v-if="paymentExpired" class="mt-2 text-center text-xs text-amber-700">This QR has
								expired. If you paid, retry the payment check or contact support.</p>

							<!-- Manual Check Button -->
							<div class="mt-2.5">
								<button type="button" @click="checkPaymentStatus" :disabled="isChecking"
									class="w-full py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]">
									<RefreshCw
										:class="['w-3.5 h-3.5', isChecking ? 'animate-spin text-emerald-600' : 'text-slate-500']" />
									<span>{{ isChecking ? 'Checking status...' : checkError ? 'Retry payment check' :
										'IHave Paid · Check Status' }}</span>
								</button>
							</div>

							<!-- FOOTER -->
							<div class="mt-4 pt-3 border-t text-[11px] text-gray-400 flex justify-between">
								<span>Payment ID: {{ (transactionId || md5 || '').substring(0, 14) }}</span>
								<span>{{ paymentMethod || (isBakong ? 'BAKONG' : 'ABA') }}</span>
							</div>

						</div>
					</section>
				</div>
			</div>
			<div v-if="isOpen" class="modal-backdrop bg-black/50 fixed inset-0" @click="closeModal"></div>
		</dialog>
	</Teleport>
</template>

<style scoped>
.font-sans {
	font-family:
		-apple-system,
		BlinkMacSystemFont,
		"Segoe UI",
		Roboto,
		sans-serif;
}

.payment-modal-box {
	max-height: min(92dvh, 760px);
}

.payment-layout {
	display: grid;
	grid-template-columns: minmax(230px, .8fr) minmax(360px, 1.2fr);
	min-height: 600px;
}

.shop-panel {
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	padding: 32px;
	color: #fff;
	background: linear-gradient(150deg, #163b32, #245b4c 62%, #34745e);
}

.shop-brand {
	display: flex;
	align-items: center;
	gap: 12px;
}

.shop-logo {
	display: block;
	flex: 0 0 48px;
	width: 48px;
	height: 48px;
	padding: 5px;
	object-fit: contain;
	border-radius: 14px;
	background: #fff;
}

.shop-name {
	font-weight: 700;
	font-size: 16px;
}

.shop-caption {
	margin-top: 2px;
	color: #d6e8df;
	font-size: 12px;
}

.shop-message {
	max-width: 250px;
}

.secure-mark {
	display: grid;
	place-items: center;
	width: 38px;
	height: 38px;
	margin-bottom: 16px;
	border: 1px solid #ffffff55;
	border-radius: 50%;
	font-weight: 700;
}

.shop-message p {
	font-size: 20px;
	line-height: 1.45;
	font-weight: 600;
}

.shop-secure {
	color: #d6e8df;
	font-size: 11px;
}

.payment-panel {
	min-width: 0;
	overflow-y: auto;
}

@media (max-width: 640px) {
	.payment-modal-box {
		width: calc(100vw - 24px);
		max-height: calc(100dvh - 24px);
	}

	.payment-layout {
		display: block;
		min-height: 0;
	}

	.shop-panel {
		display: none;
	}

	.payment-panel {
		overflow-y: auto;
	}
}

/* Make the logo white */
.logo-white {
	filter: brightness(0) invert(1);
}

/* Bottom-right extension */
.header-extension {
	position: absolute;
	right: 0;
	bottom: -30px;
	width: 60px;
	height: 32px;

	background: #ec2f35;

	clip-path: polygon(20px 0,
			100% 0,
			100% 100%,
			40px 50%);
}
</style>
