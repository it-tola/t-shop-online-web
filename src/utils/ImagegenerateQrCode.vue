<template>
	<dialog ref="paymentModal" @close=" clearTimer " id="my_modal_3" class="modal p-10">
		<div class="modal-box">
			<form method="dialog">
				<button class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
			</form>
			<div class="flex items-center justify-between">
				<h3 class="font-bold text-lg">Payment QR</h3>
				<span class="text-lg font-bold">
					{{ formattedTime }}
				</span>
			</div>
			<div class="modal-box w-full max-w-[280px] p-0 overflow-hidden font-sans">
				<!-- Header -->
				<div class="relative">
					<div class="bg-[#ec2f35] h-15 flex items-center justify-center px-6">
						<img :src=" khqr " alt="KHQR Logo" class="h-5 w-auto object-contain logo-white" />
					</div>
					<!-- Header extension -->
					<div class="header-extension"></div>
				</div>
				<!-- Body -->
				<div class="px-6 pt-4 pb-6 shadow-sm">
					<!-- Merchant -->
					<div class="mb-2">
						<p class="text-xs uppercase text-gray-400 font-medium">
							Merchant
						</p>
						<p class="text-base font-semibold text-gray-800">
							{{ label }}
						</p>
					</div>
					<!-- Amount -->
					<div class="mb-0">
						<p class="text-xs uppercase text-gray-400 font-medium">
							Amount
						</p>
						<div class="flex items-end gap-1">
							<span class="text-xl text-gray-700">
								{{ currencySymbol }}
							</span>
							<span class="text-xl font-bold text-gray-900">
								{{ formattedAmount }}
							</span>
						</div>
					</div>
					<!-- QR Code -->
					<div class="flex justify-center pt-10">
						<!-- QR container (make this relative) -->
						<div class="relative w-[220px] h-[220px] p-2 border-2 border-gray-200 rounded-xl bg-white">
							<!-- QR -->
							<img v-if=" qrImage " :src=" qrImage " alt="QR Code" class="w-full h-full object-contain" />
							<!-- Loading -->
							<div v-else class="w-full h-full flex items-center justify-center">
								<div
									class="animate-spin rounded-full h-8 w-8 border-4 border-red-500 border-t-transparent">
								</div>
							</div>
							<!-- Center logo (NOW correctly centered in QR) -->
							<div v-if=" qrImage " class="absolute inset-0 flex items-center justify-center">
								<div
									class="w-12 h-12 rounded-full bg-[#160e0e] border-4 border-white shadow-lg flex items-center justify-center">
									<span class="text-white font-bold text-base">
										៛
									</span>
								</div>
							</div>
						</div>
					</div>
					<!-- Footer -->
					<div class="mt-6 pt-4 border-t border-gray-100 flex justify-between text-xs text-gray-400">
						<span>Payment ID: TXN123456</span>
						<span>KHQR</span>
					</div>
				</div>
			</div>
		</div>
	</dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted } from 'vue'
import QRCode from 'qrcode'
import khqr from '../assets/KHQR_Logo.svg.png'

interface Props
{
	label?: string
	amount?: number
	currencySymbol?: string
	qrString?: string
}

interface WalletOption
{
	id: string
	name: string
	description: string
	logoText: string
	logoBg: string
	logoTextColor: string
}
const props = withDefaults( defineProps<Props>(), {
	label: 'TOLA NAM',
	amount: 10,
	currencySymbol: '៛',
	qrString:
		'00020101021229180014nam_tola1@bkrt5204599953031165405100005802KH5908Nam Tola6010Phnom Penh62800109TXN1234560214+855 9632793600314SkinCare Store0707POS-0010816Purchase Product64180002KM0108Nam Tola993400131782200143925011317822002039256304B2DB'
} )

const qrImage = ref( '' )
const isLoading = ref( true )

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

const timeLeft = ref( 60 ) // 60 seconds
let timer: any = null
const paymentModal = ref<HTMLDialogElement | null>( null )

const startTimer = () =>
{
	clearTimer()
	timeLeft.value = 60
	timer = setInterval( () =>
	{
		if ( timeLeft.value > 0 )
		{
			timeLeft.value--
		} else
		{
			clearTimer()
			paymentModal.value?.close()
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
	const minutes = Math.floor( timeLeft.value / 60 )
	const seconds = timeLeft.value % 60
	return `${ minutes }:${ seconds.toString().padStart( 2, '0' ) }`
} )

onUnmounted( () =>
{
	clearTimer()
} )

onMounted( async () =>
{
	try
	{
		qrImage.value = await QRCode.toDataURL( props.qrString, {
			width: 300,
			margin: 1,
			errorCorrectionLevel: 'H',
			color: {
				dark: '#0a1a3a',
				light: '#ffffff'
			}
		} )
	} finally
	{
		isLoading.value = false
	}
} )

const formattedAmount = computed( () =>
	props.amount.toLocaleString( 'en-US' )
)

defineExpose( { openModal } )
</script>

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
