<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import QRCode from 'qrcode'
import khqr from '../assets/KHQR_Logo.svg.png'
import { DollarSign, CheckCircle2, RefreshCw } from 'lucide-vue-next'
import { payWayService } from '../services/abaService'
import { checkBakongPayment } from '../services/generateQrService'

interface Props
{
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

const props = withDefaults( defineProps<Props>(), {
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
} )

const emit = defineEmits<{
	( e: 'payment-success', data: any ): void
	( e: 'close' ): void
}>()

const qrImage = ref<string>( '' )
const timeLeft = ref( 180 )
let timer: ReturnType<typeof setInterval> | null = null
let pollingTimer: ReturnType<typeof setInterval> | null = null

const isChecking = ref( false )
const isPaid = ref( false )
const paymentModal = ref<HTMLDialogElement | null>( null )

const generateQr = async ( value: string ) =>
{
	if ( !value ) return

	qrImage.value = await QRCode.toDataURL( value, {
		width: 300,
		margin: 1,
		errorCorrectionLevel: 'H',
		color: {
			dark: '#0a1a3a',
			light: '#ffffff'
		}
	} )
}

watch(
	() => [props.qrString, props.qrImage],
	([valStr, valImg]) =>
	{
		if ( valImg && (valImg.startsWith('data:image') || valImg.startsWith('http')) ) {
			qrImage.value = valImg
		} else if ( valStr ) {
			generateQr( valStr )
		}
	},
	{ immediate: true }
)

const isOpen = ref( false )

const openModal = () =>
{
	isOpen.value = true
	isPaid.value = false
	try
	{
		paymentModal.value?.showModal()
	} catch (e) {}
	startTimer()
	startPolling()

	// If user is on a mobile device and deeplink is available, auto-open ABA app
	if ( props.deeplink && typeof window !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ) {
		setTimeout(() => {
			openAbaApp()
		}, 600)
	}
}

const openAbaApp = () => {
	if ( props.deeplink && typeof window !== 'undefined' ) {
		window.location.href = props.deeplink
	}
}

const closeModal = () =>
{
	clearTimer()
	stopPolling()
	isOpen.value = false
	try
	{
		paymentModal.value?.close()
	} catch (e) {}
	emit('close')
}

const isBakong = computed(() => {
	const method = (props.paymentMethod || '').toUpperCase()
	return method === 'BAKONG' || method === 'KHQR' || (Boolean(props.md5) && !props.deeplink)
})

const checkPaymentStatus = async () =>
{
	// 1. If Bakong / KHQR payment or md5 is provided, check with Bakong checkPayment endpoint
	if ( isBakong.value || props.md5 )
	{
		const md5 = props.md5 || props.transactionId
		if ( !md5 ) return null

		isChecking.value = true
		try
		{
			const res = await checkBakongPayment( md5 )
			const code = res?.responseCode ?? (res as any)?.code
			const msg = (res?.responseMessage || (res as any)?.message || '').toLowerCase()
			const data = res?.data

			if ( code === 0 || msg === 'success' || data?.hash )
			{
				isPaid.value = true
				clearTimer()
				stopPolling()
				emit( 'payment-success', data ?? res )
				setTimeout( () =>
				{
					closeModal()
				}, 2000 )
				return true
			}
			return false
		} catch ( err )
		{
			return false
		} finally
		{
			isChecking.value = false
		}
	}

	// 2. Otherwise check with ABA PayWay
	const tranId = props.transactionId
	const orderId = props.orderId
	if ( !tranId && !orderId ) return null

	isChecking.value = true
	try
	{
		let res: any = null
		if ( tranId )
		{
			res = await payWayService.checkPayment( tranId )
		} else if ( orderId )
		{
			res = await payWayService.checkPaymentByOrder( orderId )
		}

		const data = res?.data ?? res
		const pStatus = ( data?.paymentStatus || data?.payment_status || res?.paymentStatus || '' ).toUpperCase()
		const oStatus = ( data?.orderStatus || data?.order_status || res?.orderStatus || '' ).toUpperCase()

		if ( pStatus === 'PAID' || pStatus === 'APPROVED' || oStatus === 'PAID' )
		{
			isPaid.value = true
			clearTimer()
			stopPolling()
			emit( 'payment-success', data )
			setTimeout( () =>
			{
				closeModal()
			}, 2000 )
			return true
		}
		return false
	} catch ( err )
	{
		// Silently continue polling
		return false
	} finally
	{
		isChecking.value = false
	}
}

const startPolling = () =>
{
	stopPolling()
	// Poll every 2.5 seconds to query ABA PayWay and trigger DB update to PAID
	pollingTimer = setInterval( () =>
	{
		checkPaymentStatus()
	}, 2500 )
}

const stopPolling = () =>
{
	if ( pollingTimer )
	{
		clearInterval( pollingTimer )
		pollingTimer = null
	}
}

const startTimer = () =>
{
	clearTimer()
	timeLeft.value = 180

	timer = setInterval( () =>
	{
		if ( timeLeft.value <= 1 )
		{
			closeModal()
		} else
		{
			timeLeft.value--
		}
	}, 1000 )
}

const clearTimer = () =>
{
	if ( timer )
	{
		clearInterval( timer )
		timer = null
	}
}

const formattedTime = computed( () =>
{
	const m = Math.floor( timeLeft.value / 60 )
	const s = timeLeft.value % 60
	return `${ m }:${ s.toString().padStart( 2, '0' ) }`
} )

const formattedAmount = computed( () =>
	Number( props.amount || 0 ).toLocaleString( 'en-US' )
)

onUnmounted( () =>
{
	clearTimer()
	stopPolling()
} )

defineExpose( { openModal, closeModal, checkPaymentStatus } )
</script>
<template>
	<Teleport to="body">
		<dialog ref="paymentModal" :class="['modal', { 'modal-open': isOpen }]" class="z-[9999]" :open="isOpen">
			<div class="modal-box w-full max-w-[380px] p-0 overflow-hidden font-sans bg-white relative z-50">
				
				<!-- SUCCESS OVERLAY IF PAYMENT VERIFIED -->
				<div v-if="isPaid" class="p-8 text-center flex flex-col items-center justify-center min-h-[380px] bg-white">
					<div class="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 animate-bounce">
						<CheckCircle2 class="w-10 h-10" />
					</div>
					<h3 class="font-bold text-xl text-slate-900">Payment Successful!</h3>
					<p class="text-xs text-slate-500 mt-1 mb-4">Your order has been updated to PAID in our database.</p>
					<div class="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-mono font-bold rounded-full">
						Transaction Verified
					</div>
				</div>

				<div v-else>
					<div class="flex items-center justify-between px-4 pt-4">
						<h3 class="font-bold text-lg text-slate-800">{{ isBakong ? 'Scan with Bakong KHQR' : 'Scan to Pay with ABA' }}</h3>
						<span class="text-lg font-bold text-red-600 font-mono">
							{{ formattedTime }}
						</span>

						<button type="button" @click="closeModal" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 text-slate-500">
							✕
						</button>
					</div>

					<!-- TOP BAR -->
					<div class="relative mt-3">
						<div class="bg-[#ec2f35] h-14 flex items-center justify-center px-6">
							<img loading="lazy" :src=" khqr " class="h-5 w-auto object-contain logo-white" alt="KHQR Logo" />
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
							<button
								type="button"
								@click="openAbaApp"
								class="w-full py-3.5 px-4 rounded-2xl bg-[#005477] hover:bg-[#003d57] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#005477]/25 transition active:scale-[0.98]"
							>
								<svg class="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>
								<span>Pay in ABA Mobile App</span>
							</button>

							<div class="relative flex py-3 items-center">
								<div class="flex-grow border-t border-slate-200"></div>
								<span class="flex-shrink mx-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">or scan KHQR below</span>
								<div class="flex-grow border-t border-slate-200"></div>
							</div>
						</div>

						<!-- QR -->
						<div class="flex justify-center">
							<div class="relative w-[220px] h-[220px] p-2 border rounded-xl bg-white shadow-inner">

								<img loading="lazy" v-if=" qrImage " :src=" qrImage " class="w-full h-full object-contain" alt="QR Code" />

								<div v-else class="flex items-center justify-center h-full">
									<div class="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full">
									</div>
								</div>

								<!-- center icon -->
								<div v-if=" qrImage " class="absolute inset-0 flex items-center justify-center pointer-events-none">
									<div
										class="w-12 h-12 rounded-full bg-red-600 border-4 border-white flex items-center justify-center shadow-md">
										<DollarSign v-if=" currencySymbol !== '៛' " class="text-white" />
										<span v-else class="text-white text-sm font-bold">
											{{ currencySymbol }}
										</span>
									</div>
								</div>

							</div>
						</div>

						<!-- Live verification indicator -->
						<div class="mt-3 flex items-center justify-center gap-2 py-1 px-3 bg-slate-50 border border-slate-200/60 rounded-full text-[11px] text-slate-500 max-w-fit mx-auto">
							<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
							<span>{{ isBakong ? 'Auto-verifying payment with Bakong KHQR...' : 'Auto-verifying payment with ABA...' }}</span>
						</div>

						<!-- Manual Check Button -->
						<div class="mt-2.5">
							<button
								type="button"
								@click="checkPaymentStatus"
								:disabled="isChecking"
								class="w-full py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
							>
								<RefreshCw :class="['w-3.5 h-3.5', isChecking ? 'animate-spin text-emerald-600' : 'text-slate-500']" />
								<span>{{ isChecking ? 'Checking status...' : 'I Have Paid · Check Status' }}</span>
							</button>
						</div>

						<!-- FOOTER -->
						<div class="mt-4 pt-3 border-t text-[11px] text-gray-400 flex justify-between">
							<span>Payment ID: {{ (transactionId || md5 || '').substring(0, 14) }}</span>
							<span>{{ paymentMethod || (isBakong ? 'BAKONG' : 'ABA') }}</span>
						</div>

					</div>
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
