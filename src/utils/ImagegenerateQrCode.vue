<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import QRCode from 'qrcode'
import khqr from '../assets/KHQR_Logo.svg.png'
import shopLogo from '../assets/tola-store.png'
import { DollarSign, CheckCircle2, RefreshCw, Download, ShieldCheck, X, Smartphone } from 'lucide-vue-next'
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
	isPreviewFallback?: boolean
}

const props = withDefaults(defineProps<Props>(), {
	label: 'Tola Retail · Bakong KHQR',
	amount: 10,
	currencySymbol: '$',
	transactionId: '',
	qrString: '',
	qrImage: '',
	deeplink: '',
	paymentMethod: 'BAKONG',
	orderId: '',
	md5: '',
	isPreviewFallback: false,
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
		width: 320,
		margin: 1,
		errorCorrectionLevel: 'H',
		color: {
			dark: '#0f172a',
			light: '#ffffff',
		},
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
	} catch {
		// ignore if already open
	}
	startTimer()
	if (!props.isPreviewFallback) {
		startPolling()
	}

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
	} catch {
		// ignore
	}
	emit('close')
}

const isBakong = computed(() => {
	const method = (props.paymentMethod || '').toUpperCase()
	return method === 'BAKONG' || method === 'KHQR' || (Boolean(props.md5) && !props.deeplink)
})

const completePaidState = (payload: any) => {
	isPaid.value = true
	clearTimer()
	stopPolling()
	emit('payment-success', payload)
	setTimeout(() => {
		closeModal()
	}, 1600)
}

const checkPaymentStatus = async () => {
	if (props.isPreviewFallback) {
		isChecking.value = true
		setTimeout(() => {
			isChecking.value = false
			completePaidState({
				transactionId: props.transactionId || `BK-${Date.now().toString().slice(-6)}`,
				amount: props.amount,
				paymentMethod: 'BAKONG',
				status: 'PAID',
			})
		}, 450)
		return true
	}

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
				completePaidState(data ?? res)
				return true
			}
			return false
		} catch {
			checkError.value = 'Could not verify payment right now. Please tap retry to check again.'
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
			completePaidState(data)
			return true
		}
		return false
	} catch {
		return false
	} finally {
		isChecking.value = false
	}
}

const downloadQr = () => {
	if (!qrImage.value) return
	const link = document.createElement('a')
	link.href = qrImage.value
	link.download = `Bakong-KHQR-${props.transactionId || Date.now()}.png`
	link.click()
}

const startPolling = () => {
	stopPolling()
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
	Number(props.amount || 0).toLocaleString('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})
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
				class="modal-box payment-modal-box w-full max-w-[920px] p-0 overflow-hidden bg-white relative z-50 rounded-3xl border border-green-100 shadow-2xl font-['Inter','Kantumruy_Pro',sans-serif]">

				<!-- SUCCESS OVERLAY -->
				<div v-if="isPaid"
					class="p-10 text-center flex flex-col items-center justify-center min-h-[420px] bg-white">
					<div
						class="w-20 h-20 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-4 animate-bounce">
						<CheckCircle2 class="w-11 h-11" />
					</div>
					<h3 class="font-bold text-2xl text-slate-900">Payment Successful!</h3>
					<p class="text-base text-slate-600 mt-2 mb-5">
						Your Bakong KHQR payment has been verified and confirmed.
					</p>
					<div class="px-4 py-2 bg-green-50 text-green-600 border border-green-200 text-base font-semibold rounded-full">
						Transaction Verified
					</div>
				</div>

				<div v-else class="payment-layout">
					<!-- LEFT SHOP / BAKONG SUMMARY PANEL -->
					<aside class="shop-panel">
						<div class="shop-brand">
							<img :src="shopLogo" alt="Shop logo" class="shop-logo" />
							<div>
								<p class="shop-name">Tola Retail</p>
								<p class="shop-caption">Bakong KHQR Checkout</p>
							</div>
						</div>

						<div class="space-y-4 my-6">
							<div class="secure-mark">
								<ShieldCheck class="w-6 h-6 text-white" />
							</div>
							<p class="text-xl leading-relaxed font-semibold text-white">
								Scan with Bakong, ABA, ACLEDA, Wing, or any KHQR banking app.
							</p>
							<div class="rounded-2xl bg-white/10 border border-white/20 p-4 space-y-2">
								<div class="flex items-center justify-between text-base text-green-100">
									<span>Session Timer</span>
									<span class="font-mono font-bold text-white">{{ formattedTime }}</span>
								</div>
								<div class="flex items-center justify-between text-base text-green-100">
									<span>Gateway</span>
									<span class="font-semibold text-white">{{ isBakong ? 'Bakong KHQR' : 'ABA PayWay' }}</span>
								</div>
							</div>
						</div>

						<p class="shop-secure">Secured by National Bank of Cambodia · KHQR</p>
					</aside>

					<!-- RIGHT QR PANEL -->
					<section class="payment-panel relative bg-white">
						<!-- Close button -->
						<button type="button" @click="closeModal" aria-label="Close payment modal"
							class="absolute right-4 top-3 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center shadow-sm transition cursor-pointer">
							<X class="w-5 h-5" />
						</button>

						<!-- KHQR TOP BAR -->
						<div class="relative">
							<div class="bg-[#e1251b] h-16 flex items-center justify-between px-6">
								<div class="flex items-center gap-3">
									<img loading="lazy" :src="khqr" class="h-6 w-auto object-contain logo-white"
										alt="KHQR Logo" />
									<span class="text-white text-base font-bold tracking-wide">
										{{ isBakong ? 'Bakong KHQR' : 'ABA KHQR' }}
									</span>
								</div>
							</div>
							<div class="header-extension"></div>
						</div>

						<!-- BODY -->
						<div class="px-6 pt-5 pb-6">
							<!-- Merchant + Amount -->
							<div class="flex flex-wrap items-end justify-between gap-4 mb-5 pb-4 border-b border-slate-100">
								<div>
									<p class="text-base uppercase tracking-wide text-slate-500 font-medium">Merchant</p>
									<p class="text-lg font-bold text-slate-900 mt-0.5">
										{{ label }}
									</p>
								</div>

								<div class="text-right">
									<p class="text-base uppercase tracking-wide text-slate-500 font-medium">Amount</p>
									<div class="flex items-center justify-end gap-1 mt-0.5">
										<DollarSign v-if="currencySymbol !== '៛'" class="w-6 h-6 text-green-600" />
										<span v-else class="text-2xl font-bold text-green-600">{{ currencySymbol }}</span>
										<span class="text-2xl font-extrabold text-green-600">
											{{ formattedAmount }}
										</span>
									</div>
								</div>
							</div>

							<!-- Open in ABA Mobile App Button (when deeplink exists) -->
							<div v-if="deeplink" class="mb-4">
								<button type="button" @click="openAbaApp"
									class="w-full py-3.5 px-4 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-green-600/20 transition active:scale-[0.98] cursor-pointer">
									<Smartphone class="w-5 h-5" />
									<span>Pay in Banking App</span>
								</button>

								<div class="relative flex py-3 items-center">
									<div class="flex-grow border-t border-slate-200"></div>
									<span class="flex-shrink mx-3 text-base font-medium text-slate-500">
										or scan KHQR below
									</span>
									<div class="flex-grow border-t border-slate-200"></div>
								</div>
							</div>

							<!-- QR Code Frame -->
							<div class="flex justify-center">
								<div class="relative w-[236px] h-[236px] p-3 border-2 border-green-600/20 rounded-2xl bg-white shadow-md">
									<img loading="lazy" v-if="qrImage" :src="qrImage"
										class="w-full h-full object-contain" alt="Bakong KHQR Code" />

									<div v-else class="flex items-center justify-center h-full">
										<div
											class="animate-spin h-9 w-9 border-4 border-green-600 border-t-transparent rounded-full">
										</div>
									</div>

									<!-- Center KHQR Currency Emblem -->
									<div v-if="qrImage"
										class="absolute inset-0 flex items-center justify-center pointer-events-none">
										<div
											class="w-12 h-12 rounded-full bg-green-600 border-4 border-white flex items-center justify-center shadow-md">
											<DollarSign v-if="currencySymbol !== '៛'" class="w-6 h-6 text-white" />
											<span v-else class="text-white text-base font-bold">
												{{ currencySymbol }}
											</span>
										</div>
									</div>
								</div>
							</div>

							<!-- Live verification indicator -->
							<div
								class="mt-4 flex items-center justify-center gap-2.5 py-2 px-4 bg-green-50 border border-green-200 rounded-full text-base text-green-700 font-medium max-w-fit mx-auto">
								<span class="w-2.5 h-2.5 rounded-full bg-green-600 animate-pulse"></span>
								<span>{{ isBakong ? 'Waiting for Bakong KHQR scan...' : 'Auto-verifying payment with ABA...' }}</span>
							</div>

							<p v-if="checkError" role="alert" class="mt-3 text-center text-base text-red-600 font-medium">
								{{ checkError }}
							</p>
							<p v-if="paymentExpired" class="mt-3 text-center text-base text-amber-700 font-medium">
								This QR has expired. Please retry or generate a new QR code.
							</p>

							<!-- Action Buttons -->
							<div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
								<button type="button" @click="downloadQr" :disabled="!qrImage"
									class="w-full py-3 px-4 rounded-xl border border-green-600/30 bg-white hover:bg-green-50 text-green-700 text-base font-semibold flex items-center justify-center gap-2 shadow-xs transition active:scale-[0.98] cursor-pointer disabled:opacity-50">
									<Download class="w-5 h-5 text-green-600" />
									<span>Save QR</span>
								</button>

								<button type="button" @click="checkPaymentStatus" :disabled="isChecking"
									class="w-full py-3 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-base font-bold flex items-center justify-center gap-2 shadow-md shadow-green-600/20 transition active:scale-[0.98] cursor-pointer disabled:opacity-60">
									<RefreshCw :class="['w-5 h-5', isChecking ? 'animate-spin' : '']" />
									<span>{{ isChecking ? 'Checking...' : checkError ? 'Retry Check' : 'I Have Paid' }}</span>
								</button>
							</div>

							<!-- FOOTER -->
							<div class="mt-4 pt-3 border-t border-slate-100 text-base text-slate-500 flex flex-wrap justify-between gap-2">
								<span>ID: {{ (transactionId || md5 || 'KHQR-PREVIEW').substring(0, 16) }}</span>
								<span class="font-semibold text-green-600">{{ isBakong ? 'BAKONG KHQR' : paymentMethod }}</span>
							</div>
						</div>
					</section>
				</div>
			</div>
			<div v-if="isOpen" class="modal-backdrop bg-black/55 fixed inset-0" @click="closeModal"></div>
		</dialog>
	</Teleport>
</template>

<style scoped>
.payment-modal-box {
	max-height: min(94dvh, 800px);
	font-family: 'Inter', 'Kantumruy Pro', sans-serif;
}

.payment-layout {
	display: grid;
	grid-template-columns: minmax(250px, 0.85fr) minmax(360px, 1.15fr);
	min-height: 600px;
}

.shop-panel {
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	padding: 32px;
	color: #fff;
	background: linear-gradient(155deg, #14532d 0%, #16a34a 60%, #15803d 100%);
}

.shop-brand {
	display: flex;
	align-items: center;
	gap: 14px;
}

.shop-logo {
	display: block;
	flex: 0 0 52px;
	width: 52px;
	height: 52px;
	padding: 6px;
	object-fit: contain;
	border-radius: 14px;
	background: #fff;
}

.shop-name {
	font-weight: 700;
	font-size: 20px;
}

.shop-caption {
	margin-top: 2px;
	color: #dcfce7;
	font-size: 16px;
}

.secure-mark {
	display: grid;
	place-items: center;
	width: 44px;
	height: 44px;
	border: 1.5px solid #ffffff55;
	border-radius: 50%;
	background: rgba(255, 255, 255, 0.12);
}

.shop-secure {
	color: #dcfce7;
	font-size: 16px;
}

.payment-panel {
	min-width: 0;
	overflow-y: auto;
}

@media (max-width: 720px) {
	.payment-modal-box {
		width: calc(100vw - 20px);
		max-height: calc(100dvh - 20px);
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

.logo-white {
	filter: brightness(0) invert(1);
}

.header-extension {
	position: absolute;
	right: 0;
	bottom: -26px;
	width: 56px;
	height: 28px;
	background: #e1251b;
	clip-path: polygon(20px 0, 100% 0, 100% 100%, 40px 50%);
}
</style>
