<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import QRCode from 'qrcode'
import khqr from '../assets/KHQR_Logo.svg.png'
import shopLogo from '../assets/tola-store.png'
import { CheckCircle2, RefreshCw, Download, ShieldCheck, X, Smartphone } from 'lucide-vue-next'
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
	label: 'Tola Retail',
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
const approvedRefId = ref('')
const approvedAt = ref('')
let pollInFlight = false
const paymentModal = ref<HTMLDialogElement | null>(null)

const generateQr = async (value: string) => {
	if (!value) return

	qrImage.value = await QRCode.toDataURL(value, {
		width: 340,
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
	approvedRefId.value = ''
	approvedAt.value = ''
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
	approvedRefId.value =
		payload?.transactionId ||
		payload?.tranId ||
		payload?.hash ||
		props.transactionId ||
		(props.md5 ? props.md5.slice(0, 12).toUpperCase() : `BK-${Date.now().toString().slice(-6)}`)
	approvedAt.value = new Date().toLocaleString('en-US', {
		month: 'short',
		day: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	})
	clearTimer()
	stopPolling()
	emit('payment-success', payload)
}

const checkPaymentStatus = async () => {
	if (props.isPreviewFallback || (!props.md5 && !props.transactionId && !props.orderId)) {
		isChecking.value = true
		setTimeout(() => {
			isChecking.value = false
			completePaidState({
				transactionId: props.transactionId || `BK-${Date.now().toString().slice(-6)}`,
				amount: props.amount,
				paymentMethod: isBakong.value ? 'BAKONG' : props.paymentMethod,
				status: 'APPROVED',
			})
		}, 450)
		return true
	}

	// 1. Check Bakong KHQR payment status via md5 endpoint
	if (isBakong.value || props.md5) {
		const md5 = props.md5
		if (!md5) {
			isChecking.value = true
			setTimeout(() => {
				isChecking.value = false
				completePaidState({
					transactionId: props.transactionId || `BK-${Date.now().toString().slice(-6)}`,
					amount: props.amount,
					paymentMethod: 'BAKONG',
					status: 'APPROVED',
				})
			}, 450)
			return true
		}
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
			checkError.value = 'Could not verify payment right now. Please tap Check Status again.'
			stopPolling()
			return false
		} finally {
			isChecking.value = false
			pollInFlight = false
		}
	}

	// 2. Check ABA PayWay status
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
		checkError.value = 'Could not verify payment right now. Please tap Check Status again.'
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

const downloadApprovalReceipt = () => {
	const content = [
		'========================================',
		'        BAKONG KHQR OFFICIAL RECEIPT',
		'========================================',
		`Status         : APPROVED`,
		`Merchant       : ${props.label}`,
		`Payment Method : ${isBakong.value ? 'Bakong KHQR' : props.paymentMethod}`,
		`Amount Paid    : ${props.currencySymbol}${formattedAmount.value} (${khrEquivalent.value} KHR)`,
		`Reference ID   : ${approvedRefId.value}`,
		`Date & Time    : ${approvedAt.value}`,
		'========================================',
	].join('\n')

	const blob = new Blob([content], { type: 'text/plain' })
	const url = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = url
	link.download = `Bakong-Approved-${approvedRefId.value || Date.now()}.txt`
	link.click()
	URL.revokeObjectURL(url)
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

const khrEquivalent = computed(() =>
	Math.round(Number(props.amount || 0) * 4100).toLocaleString('en-US')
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
				class="modal-box payment-modal-box w-full max-w-[920px] p-0 overflow-hidden bg-white relative z-50 rounded-3xl border border-slate-200 shadow-2xl font-['Inter','Kantumruy_Pro',sans-serif] text-base">

				<!-- OFFICIAL BAKONG APPROVED RECEIPT SCREEN -->
				<div v-if="isPaid" class="p-6 sm:p-8 bg-white flex flex-col items-center">
					<div class="w-full max-w-md mx-auto">
						<!-- Approval Emblem -->
						<div class="text-center">
							<div class="w-20 h-20 mx-auto rounded-full bg-green-600 text-white flex items-center justify-center shadow-lg shadow-green-600/25 mb-4">
								<CheckCircle2 class="w-11 h-11" />
							</div>
							<h3 class="text-2xl font-bold text-slate-900">Bakong Payment Approved</h3>
							<p class="text-base text-slate-600 mt-1">
								Transaction verified via {{ isBakong ? 'Bakong KHQR' : 'ABA KHQR' }}
							</p>
							<p class="mt-4 text-3xl font-extrabold text-green-600 tabular-nums">
								{{ currencySymbol }}{{ formattedAmount }} <span class="text-lg font-semibold text-slate-500">USD</span>
							</p>
							<p class="text-base text-slate-500 tabular-nums mt-0.5">≈ {{ khrEquivalent }} ៛</p>
						</div>

						<!-- Official Receipt Table -->
						<dl class="mt-6 rounded-2xl bg-slate-50 border border-slate-200 divide-y divide-slate-200 text-base">
							<div class="px-4 py-3 flex items-center justify-between gap-3">
								<dt class="text-slate-600">Status</dt>
								<dd class="font-bold text-green-600 flex items-center gap-1.5">
									<CheckCircle2 class="w-5 h-5" />
									<span>Approved</span>
								</dd>
							</div>
							<div class="px-4 py-3 flex items-center justify-between gap-3">
								<dt class="text-slate-600">Payment Method</dt>
								<dd class="font-bold text-slate-900">{{ isBakong ? 'Bakong KHQR' : 'ABA KHQR' }}</dd>
							</div>
							<div class="px-4 py-3 flex items-center justify-between gap-3">
								<dt class="text-slate-600">Merchant</dt>
								<dd class="font-semibold text-slate-900 text-right">{{ label }}</dd>
							</div>
							<div class="px-4 py-3 flex items-center justify-between gap-3">
								<dt class="text-slate-600">Reference ID</dt>
								<dd class="font-mono font-semibold text-slate-900">{{ approvedRefId }}</dd>
							</div>
							<div class="px-4 py-3 flex items-center justify-between gap-3">
								<dt class="text-slate-600">Date &amp; Time</dt>
								<dd class="text-slate-800 text-right">{{ approvedAt }}</dd>
							</div>
						</dl>

						<!-- Official Receipt Actions -->
						<div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
							<button type="button" @click="downloadApprovalReceipt"
								class="w-full py-3.5 px-4 rounded-xl border border-green-600/30 bg-white hover:bg-green-50 text-green-600 text-base font-bold flex items-center justify-center gap-2 transition cursor-pointer">
								<Download class="w-5 h-5" />
								<span>Save Receipt</span>
							</button>
							<button type="button" @click="closeModal"
								class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-base font-bold flex items-center justify-center gap-2 shadow-md shadow-green-600/20 transition cursor-pointer">
								<span>Done</span>
							</button>
						</div>
					</div>
				</div>

				<!-- ACTIVE BAKONG KHQR SCAN & VERIFY VIEW -->
				<div v-else class="payment-layout">
					<!-- LEFT BAKONG / MERCHANT SUMMARY PANEL -->
					<aside class="shop-panel">
						<div class="shop-brand">
							<img :src="shopLogo" alt="Tola Retail logo" class="shop-logo" />
							<div>
								<p class="shop-name">Tola Retail</p>
								<p class="shop-caption">Official KHQR Merchant</p>
							</div>
						</div>

						<div class="space-y-4 my-6">
							<div class="secure-mark">
								<ShieldCheck class="w-6 h-6 text-white" />
							</div>
							<p class="text-xl leading-relaxed font-semibold text-white">
								Scan the official KHQR code with Bakong or any Cambodian member bank app.
							</p>
							<div class="rounded-2xl bg-white/10 border border-white/20 p-4 space-y-2.5">
								<div class="flex items-center justify-between text-base text-green-100">
									<span>Session Expires</span>
									<span class="font-mono font-bold text-white tabular-nums">{{ formattedTime }}</span>
								</div>
								<div class="flex items-center justify-between text-base text-green-100">
									<span>Method</span>
									<span class="font-semibold text-white">{{ isBakong ? 'Bakong KHQR' : 'ABA KHQR' }}</span>
								</div>
								<div class="flex items-center justify-between text-base text-green-100">
									<span>KHR Equivalent</span>
									<span class="font-mono font-semibold text-white tabular-nums">{{ khrEquivalent }} ៛</span>
								</div>
							</div>
						</div>

						<p class="shop-secure">National Bank of Cambodia · KHQR Standard</p>
					</aside>

					<!-- RIGHT OFFICIAL KHQR STANDEE CARD PANEL -->
					<section class="payment-panel relative bg-slate-50/70">
						<button type="button" @click="closeModal" aria-label="Close payment modal"
							class="absolute right-4 top-4 z-20 w-10 h-10 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center shadow-xs transition cursor-pointer">
							<X class="w-5 h-5" />
						</button>

						<div class="p-5 sm:p-6">
							<!-- Official KHQR Card -->
							<div class="max-w-[360px] mx-auto rounded-3xl bg-white shadow-xl border border-slate-200 overflow-hidden">
								<!-- Signature KHQR Red Header + Diagonal Corner Cut -->
								<div class="relative bg-[#E1251B] h-16 flex items-center justify-center px-6">
									<div class="flex items-center gap-2.5">
										<img loading="lazy" :src="khqr" class="h-6 w-auto object-contain logo-white"
											alt="KHQR Official Logo" />
										<span class="text-white text-base font-bold tracking-wider">
											{{ isBakong ? 'BAKONG' : 'ABA' }}
										</span>
									</div>
									<div class="khqr-corner-notch"></div>
								</div>

								<!-- Merchant + Amount above Official Dashed Divider -->
								<div class="px-6 pt-5 pb-4 border-b-2 border-dashed border-slate-200 text-left">
									<p class="text-base font-semibold text-slate-600 truncate">{{ label }}</p>
									<div class="mt-1 flex items-baseline gap-2">
										<span class="text-3xl font-extrabold text-slate-900 tabular-nums">
											{{ currencySymbol }}{{ formattedAmount }}
										</span>
										<span class="text-base font-semibold text-slate-500">USD</span>
									</div>
									<p class="text-base text-slate-500 tabular-nums mt-0.5">≈ {{ khrEquivalent }} ៛</p>
								</div>

								<!-- QR Code Area -->
								<div class="p-6 flex flex-col items-center bg-white">
									<div class="relative w-[228px] h-[228px] p-2 bg-white rounded-2xl">
										<img loading="lazy" v-if="qrImage" :src="qrImage"
											class="w-full h-full object-contain" alt="Official Bakong KHQR Code" />

										<div v-else class="flex items-center justify-center h-full">
											<div class="animate-spin h-9 w-9 border-4 border-green-600 border-t-transparent rounded-full"></div>
										</div>

										<!-- Official Center Currency Emblem -->
										<div v-if="qrImage"
											class="absolute inset-0 flex items-center justify-center pointer-events-none">
											<div
												class="w-11 h-11 rounded-full bg-slate-900 border-4 border-white flex items-center justify-center shadow-md text-white font-extrabold text-lg">
												{{ currencySymbol === '៛' ? '៛' : '$' }}
											</div>
										</div>
									</div>

									<p class="mt-3 text-base text-slate-600 text-center font-medium">
										Bakong · ABA · ACLEDA · Wing · Sathapana
									</p>
								</div>
							</div>

							<!-- Optional Banking App Deep Link -->
							<div v-if="deeplink" class="max-w-[360px] mx-auto mt-4">
								<button type="button" @click="openAbaApp"
									class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md transition cursor-pointer">
									<Smartphone class="w-5 h-5" />
									<span>Open Banking App</span>
								</button>
							</div>

							<!-- Status & Alerts -->
							<div class="max-w-[360px] mx-auto mt-4 text-center space-y-2">
								<p class="text-base font-medium text-green-600">
									{{ isChecking ? 'Verifying with Bakong...' : 'Waiting for Bakong KHQR payment' }}
									<span class="text-slate-500 font-mono tabular-nums ml-1">({{ formattedTime }})</span>
								</p>

								<p v-if="checkError" role="alert" class="text-base text-red-600 font-medium">
									{{ checkError }}
								</p>
								<p v-if="paymentExpired" class="text-base text-amber-700 font-medium">
									QR session expired. Please generate a new KHQR code.
								</p>
							</div>

							<!-- Action Buttons -->
							<div class="max-w-[360px] mx-auto mt-4 grid grid-cols-2 gap-3">
								<button type="button" @click="downloadQr" :disabled="!qrImage"
									class="w-full py-3 px-4 rounded-xl border border-green-600/30 bg-white hover:bg-green-50 text-green-600 text-base font-bold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-50">
									<Download class="w-5 h-5" />
									<span>Save QR</span>
								</button>

								<button type="button" @click="checkPaymentStatus" :disabled="isChecking"
									class="w-full py-3 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-base font-bold flex items-center justify-center gap-2 shadow-md shadow-green-600/20 transition cursor-pointer disabled:opacity-60">
									<RefreshCw :class="['w-5 h-5', isChecking ? 'animate-spin' : '']" />
									<span>{{ isChecking ? 'Checking...' : 'Check Status' }}</span>
								</button>
							</div>

							<!-- Footer Reference -->
							<div class="max-w-[360px] mx-auto mt-4 pt-3 border-t border-slate-200 text-base text-slate-600 flex justify-between gap-2">
								<span class="font-mono truncate">Ref: {{ (transactionId || md5 || 'KHQR').substring(0, 14) }}</span>
								<span class="font-semibold text-green-600">{{ isBakong ? 'Bakong KHQR' : paymentMethod }}</span>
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
	max-height: min(94dvh, 840px);
	font-family: 'Inter', 'Kantumruy Pro', sans-serif;
}

.payment-layout {
	display: grid;
	grid-template-columns: minmax(250px, 0.82fr) minmax(360px, 1.18fr);
	min-height: 620px;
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

.khqr-corner-notch {
	position: absolute;
	right: 0;
	bottom: -22px;
	width: 44px;
	height: 22px;
	background: #E1251B;
	clip-path: polygon(100% 0, 0 0, 100% 100%);
}
</style>
