<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import QRCode from 'qrcode'
import khqr from '../assets/KHQR_Logo.svg.png'
import { DollarSign } from 'lucide-vue-next'
interface Props
{
	label?: string
	amount?: number
	currencySymbol?: string
	qrString?: string
	transactionId?: string
}

const props = withDefaults( defineProps<Props>(), {
	label: 'TOLA NAM',
	amount: 10,
	currencySymbol: '',
	transactionId: '',
	qrString: ''
} )

const qrImage = ref<string>( '' )
const timeLeft = ref( 60 )
let timer: ReturnType<typeof setInterval> | null = null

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
	() => props.qrString,
	( val ) =>
	{
		generateQr( val )
	},
	{ immediate: true }
)

const startTimer = () =>
{
	clearTimer()
	timeLeft.value = 60

	timer = setInterval( () =>
	{
		if ( timeLeft.value <= 1 )
		{
			clearTimer()
			paymentModal.value?.close()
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

const openModal = () =>
{
	paymentModal.value?.showModal()
	startTimer()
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
} )

defineExpose( { openModal } )
</script>
<template>
	<dialog ref="paymentModal" class="modal">
		<div class="modal-box w-full max-w-[380px] p-0 overflow-hidden font-sans bg-white ">
			<div class="flex items-center justify-between px-4 pt-4">
				<h3 class="font-bold text-lg">Please scan the QR Code</h3>
				<span class="text-lg font-bold">
					{{ formattedTime }}
				</span>

				<form method="dialog">
					<button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">
						✕
					</button>
				</form>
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

				<!-- QR -->
				<div class="flex justify-center">
					<div class="relative w-[220px] h-[220px] p-2 border rounded-xl bg-white">

						<img loading="lazy" v-if=" qrImage " :src=" qrImage " class="w-full h-full object-contain" alt="QR Code" />

						<div v-else class="flex items-center justify-center h-full">
							<div class="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full">
							</div>
						</div>

						<!-- center icon -->
						<div v-if=" qrImage " class="absolute inset-0 flex items-center justify-center">
							<div
								class="w-12 h-12 rounded-full bg-black border-4 border-white flex items-center justify-center">
								<DollarSign v-if=" currencySymbol !== '៛' " class="text-white" />
								<span v-else class="text-white text-sm font-bold">
									{{ currencySymbol }}
								</span>
							</div>
						</div>

					</div>
				</div>

				<!-- FOOTER -->
				<div class="mt-6 pt-4 border-t text-xs text-gray-400 flex justify-between">
					<span>Payment ID: {{ transactionId }}</span>
					<span>KHQR</span>
				</div>

			</div>
		</div>
	</dialog>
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
