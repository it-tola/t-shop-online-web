<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ShieldCheck, Gift, QrCode, Wallet, ArrowUpRight, ArrowDownLeft, ChevronRight, Lock } from 'lucide-vue-next'
import Swal from 'sweetalert2'
import TopUpSuccessModal from '../utils/TopUpSucessModal.vue'
import ImagegenerateQrCode from '../utils/ImagegenerateQrCode.vue'
import { useWalletStore } from '../stores/wallet.store'
import { useAuthStore } from '../stores/auth.store'
import { useQrPaymentStore } from '../stores/requestQrPayment'
import { payWayService } from '../services/abaService'
import type { RequestQrPaymentRequest } from '../types/generateQrRequest'
import type { PayWayPurchaseRequest } from '../types/aba'

interface TopUpMethod {
	id: 'bakong' | 'aba' | 'in_app'
	name: string
	detail: string
	badgeText: string
	badgeBg: string
	recommended?: boolean
}

const router = useRouter()
const walletStore = useWalletStore()
const authStore = useAuthStore()
const qrPaymentStore = useQrPaymentStore()

const presetAmounts = [5, 10, 20, 50, 100]
const bonusThreshold = 100
const bonusAmount = 5

const amount = ref<number>(50)
const amountDisplay = computed({
	get: () => (amount.value > 0 ? String(amount.value) : ''),
	set: (val: string) => {
		const cleaned = val.replace(/[^0-9.]/g, '')
		const n = parseFloat(cleaned)
		amount.value = Number.isFinite(n) ? Math.min(n, 10000) : 0
	},
})

const paymentMethods: TopUpMethod[] = [
	{
		id: 'bakong',
		name: 'Bakong KHQR',
		detail: 'Scan with Bakong, ABA, ACLEDA, Wing, or any KHQR app',
		badgeText: 'KHQR',
		badgeBg: 'bg-[#e1251b] text-white',
		recommended: true,
	},
	{
		id: 'aba',
		name: 'ABA Pay',
		detail: 'Instant transfer from ABA Mobile app',
		badgeText: 'ABA',
		badgeBg: 'bg-[#0a3d5c] text-white',
	},
	{
		id: 'in_app',
		name: 'In-App Instant Card',
		detail: 'Visa / Mastercard top up directly into App Wallet',
		badgeText: 'APP',
		badgeBg: 'bg-green-600 text-white',
	},
]

const selectedPayment = ref<'bakong' | 'aba' | 'in_app'>('bakong')
const isProcessing = ref(false)
const successModal = ref<InstanceType<typeof TopUpSuccessModal> | null>(null)
const qrModalRef = ref<InstanceType<typeof ImagegenerateQrCode> | null>(null)
const activitySectionRef = ref<HTMLElement | null>(null)

const qrData = ref<{
	qr: string
	qrImage?: string
	md5?: string
	transactionId: string
	deeplink?: string
	paymentMethod: string
	label: string
	isPreviewFallback?: boolean
} | null>(null)

const lastSuccess = ref({
	addedAmount: 50,
	newBalance: walletStore.balance,
	transactionId: 'TXN-99284-BK',
	dateTime: '',
	paymentMethod: 'Bakong KHQR',
})

const transactionFee = 0
const bonusReward = computed(() => (amount.value >= bonusThreshold ? bonusAmount : 0))
const totalReceived = computed(() => Number((amount.value + transactionFee + bonusReward.value).toFixed(2)))

function selectPreset(value: number) {
	amount.value = value
}

function money(n: number) {
	return Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function buildLocalKhqrPayload(txId: string, amt: number): string {
	const cleanAmt = amt.toFixed(2)
	return `00020101021229300012khqr@tola0109${walletStore.walletId}520459995303840540${cleanAmt.length}${cleanAmt}5802KH5911Tola Retail6010Phnom Penh62140110${txId.slice(0, 10)}6304ABCD`
}

function finalizeTopUp(method: 'BAKONG' | 'ABA' | 'IN_APP', txId?: string, showSeparateModal: boolean = true) {
	const methodNameMap: Record<'BAKONG' | 'ABA' | 'IN_APP', string> = {
		BAKONG: 'Bakong KHQR',
		ABA: 'ABA Pay',
		IN_APP: 'In-App Instant Card',
	}
	const txn = walletStore.topUp(amount.value, method, bonusReward.value, txId)
	lastSuccess.value = {
		addedAmount: txn.amount,
		newBalance: walletStore.balance,
		transactionId: txn.id,
		dateTime: txn.dateTime,
		paymentMethod: methodNameMap[method],
	}
	if (showSeparateModal) {
		successModal.value?.open()
	}
}

async function handleTopUp() {
	if (isProcessing.value) return
	if (!amount.value || amount.value < 1) {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: 'Please enter at least $1.00 to top up',
			timer: 2500,
			showConfirmButton: false,
		})
		return
	}

	if (walletStore.requirePinForPayment) {
		const confirmRes = await Swal.fire({
			icon: 'question',
			title: 'Confirm Wallet Top Up',
			text: `Add $${money(totalReceived.value)} to your In-App Wallet (${walletStore.walletId}) via ${
				paymentMethods.find((m) => m.id === selectedPayment.value)?.name
			}?`,
			showCancelButton: true,
			confirmButtonColor: '#16a34a',
			cancelButtonColor: '#64748b',
			confirmButtonText: 'Continue',
			cancelButtonText: 'Cancel',
		})
		if (!confirmRes.isConfirmed) return
	}

	const txId = `TOPUP-${Date.now().toString().slice(-6)}`
	isProcessing.value = true

	try {
		if (selectedPayment.value === 'bakong') {
			const khqrPayload: RequestQrPaymentRequest = {
				amount: Number(amount.value.toFixed(2)),
				transactionId: txId,
				payMethod: 'BAKONG',
				currency: 'USD',
				orderId: txId,
				email: authStore.user?.email || 'customer@tolaretail.com',
				userName: authStore.user?.firstName || 'Tola Customer',
			}

			try {
				const res = await qrPaymentStore.generateQrPaymentRequest(khqrPayload)
				if (res?.qr) {
					qrData.value = {
						qr: res.qr,
						md5: res.md5,
						transactionId: res.transactionId || txId,
						deeplink: '',
						paymentMethod: 'BAKONG',
						label: 'Top Up Wallet · Bakong KHQR',
						isPreviewFallback: false,
					}
					await nextTick()
					qrModalRef.value?.openModal()
					return
				}
			} catch {
				// Graceful local KHQR preview fallback when external Bakong API is offline
			}

			qrData.value = {
				qr: buildLocalKhqrPayload(txId, amount.value),
				transactionId: txId,
				deeplink: '',
				paymentMethod: 'BAKONG',
				label: 'Top Up Wallet · Bakong KHQR',
				isPreviewFallback: true,
			}
			await nextTick()
			qrModalRef.value?.openModal()
			return
		}

		if (selectedPayment.value === 'aba') {
			const abaPayload: PayWayPurchaseRequest = {
				orderId: txId,
				amount: Number(amount.value.toFixed(2)),
				currency: 'USD',
				firstName: authStore.user?.firstName || 'Tola',
				lastName: authStore.user?.lastName || 'Customer',
				paymentMethod: 'ABA',
				email: authStore.user?.email || 'customer@tolaretail.com',
				phone: authStore.user?.phoneNumber || walletStore.walletId,
			}
			try {
				const abaRes = await payWayService.purchaseQr(abaPayload)
				const qrString = abaRes?.qrString || abaRes?.qr_string || abaRes?.data?.qrString || ''
				const qrImg = abaRes?.qrImage || abaRes?.qr_image || abaRes?.data?.qrImage || ''
				const deeplink = abaRes?.abapay_deeplink || abaRes?.data?.abapay_deeplink || ''
				if (qrString || qrImg || deeplink) {
					qrData.value = {
						qr: qrString,
						qrImage: qrImg,
						transactionId: abaRes?.tranId || txId,
						deeplink,
						paymentMethod: 'ABA',
						label: 'Top Up Wallet · ABA Pay',
						isPreviewFallback: false,
					}
					await nextTick()
					qrModalRef.value?.openModal()
					return
				}
			} catch {
				// Graceful fallback QR modal when backend PayWay API is offline
			}

			qrData.value = {
				qr: buildLocalKhqrPayload(txId, amount.value),
				transactionId: txId,
				deeplink: '',
				paymentMethod: 'ABA',
				label: 'Top Up Wallet · ABA KHQR',
				isPreviewFallback: true,
			}
			await nextTick()
			qrModalRef.value?.openModal()
			return
		}

		// In-App Instant Card top-up
		finalizeTopUp('IN_APP', txId)
	} finally {
		isProcessing.value = false
	}
}

const pendingApprovedScroll = ref(false)

function handleQrPaymentSuccess(payload: any) {
	const method = selectedPayment.value === 'aba' ? 'ABA' : 'BAKONG'
	const txId = payload?.transactionId || qrData.value?.transactionId || `TOPUP-${Date.now().toString().slice(-6)}`
	finalizeTopUp(method, txId, false)
	pendingApprovedScroll.value = true
}

function handleQrModalClose() {
	if (pendingApprovedScroll.value) {
		pendingApprovedScroll.value = false
		scrollToActivity()
	}
}

function scrollToActivity() {
	activitySectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
	<div class="w-full h-full overflow-y-auto bg-slate-50/70 flex justify-center pb-16 font-['Inter','Kantumruy_Pro',sans-serif] text-base">
		<div class="w-full max-w-md lg:max-w-5xl px-3 py-5 lg:px-8 lg:py-8 flex flex-col min-h-full">
			<!-- Header -->
			<header class="flex items-center justify-between gap-3 mb-6 shrink-0">
				<div class="flex items-center gap-3">
					<button
						type="button"
						@click="router.back()"
						class="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center text-green-600 hover:bg-green-50 transition cursor-pointer shadow-xs"
						aria-label="Go back"
					>
						<ArrowLeft class="h-5 w-5" />
					</button>
					<div>
						<h1 class="text-2xl font-bold text-slate-900">App Wallet &amp; Top Up</h1>
						<p class="text-base text-slate-600">Top up with Bakong KHQR or pay directly in app</p>
					</div>
				</div>

				<button
					type="button"
					@click="router.push('/account-security')"
					class="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-green-600/30 text-green-600 hover:bg-green-50 text-base font-semibold transition cursor-pointer"
				>
					<ShieldCheck class="w-5 h-5" />
					<span>Wallet Security</span>
				</button>
			</header>

			<!-- Responsive Main Grid -->
			<div class="lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start flex-1">
				<!-- Left Column: Wallet Card, Amount, Bonus -->
				<div class="lg:col-span-6 space-y-5">
					<!-- In-App Wallet Balance Card -->
					<div class="rounded-3xl bg-green-600 p-6 text-white shadow-xl shadow-green-600/20 relative overflow-hidden">
						<div class="flex flex-wrap justify-between items-start gap-3">
							<div>
								<p class="text-green-100 text-base font-medium">In-App Wallet Balance</p>
								<p class="text-4xl font-extrabold mt-1 tracking-tight">${{ walletStore.formattedBalance }}</p>
							</div>
							<div
								class="rounded-full bg-white text-green-600 font-bold py-2 px-4 text-base whitespace-nowrap shadow-sm">
								{{ walletStore.loyaltyPoints.toLocaleString() }} pts
							</div>
						</div>

						<div class="flex flex-wrap justify-between items-end gap-4 mt-7 pt-5 border-t border-white/20">
							<div>
								<p class="text-green-100 text-base">Wallet ID</p>
								<p class="tracking-widest text-lg mt-0.5 font-mono font-bold text-white">{{ walletStore.walletId }}</p>
							</div>
							<div class="flex items-center gap-2 bg-white/15 backdrop-blur-md rounded-xl px-3.5 py-2 border border-white/20">
								<Lock v-if="walletStore.requirePinForPayment" class="w-4 h-4 text-white" />
								<Wallet v-else class="w-4 h-4 text-white" />
								<span class="text-base font-semibold text-white">
									{{ walletStore.requirePinForPayment ? 'Security Lock On' : 'Instant Pay' }}
								</span>
							</div>
						</div>
					</div>

					<!-- Amount Input -->
					<div>
						<label for="amount" class="block text-base font-bold text-slate-900 mb-2">Enter Top Up Amount (USD)</label>
						<div
							class="flex items-center bg-white border-2 border-slate-200 shadow-xs rounded-2xl px-5 py-4 focus-within:ring-2 focus-within:ring-green-600/20 focus-within:border-green-600 transition-all">
							<span class="text-3xl font-bold text-green-600 mr-2">$</span>
							<input
								id="amount"
								aria-label="Top up amount"
								v-model="amountDisplay"
								type="text"
								inputmode="decimal"
								placeholder="0.00"
								class="bg-transparent outline-none text-3xl font-bold text-slate-900 w-full"
							/>
						</div>
					</div>

					<!-- Preset Amount Chips -->
					<div class="flex flex-wrap gap-2.5">
						<button
							v-for="preset in presetAmounts"
							:key="preset"
							type="button"
							@click="selectPreset(preset)"
							class="px-5 py-2.5 rounded-full text-base font-bold transition-all shadow-xs cursor-pointer"
							:class="amount === preset
								? 'bg-green-600 text-white shadow-green-600/20'
								: 'bg-white border border-slate-200 text-slate-800 hover:border-green-600 hover:text-green-600'"
						>
							${{ preset }}
						</button>
					</div>

					<!-- Rewards Banner -->
					<button
						type="button"
						@click="selectPreset(bonusThreshold)"
						class="w-full flex items-center gap-3.5 rounded-2xl px-4 py-4 text-left bg-green-50 border border-green-200 hover:bg-green-100/70 transition-colors shadow-xs cursor-pointer"
					>
						<div class="bg-green-600 text-white rounded-xl p-2.5 shrink-0">
							<Gift class="h-6 w-6" />
						</div>
						<div class="flex-1">
							<p class="text-base font-bold text-slate-900">Bonus Reward</p>
							<p class="text-base text-green-700">Top Up ${{ bonusThreshold }} to get +${{ bonusAmount }} bonus</p>
						</div>
						<ChevronRight class="h-5 w-5 text-green-600 shrink-0" />
					</button>
				</div>

				<!-- Right Column: Payment Methods + Summary + CTA -->
				<div class="lg:col-span-6 space-y-5 mt-6 lg:mt-0 flex flex-col justify-between">
					<div class="space-y-5">
						<!-- Payment methods -->
						<div>
							<h2 class="text-xl font-bold text-slate-900 mb-3">Choose Top Up Method</h2>
							<div class="space-y-3">
								<label
									v-for="method in paymentMethods"
									:key="method.id"
									class="flex items-center gap-3.5 rounded-2xl border bg-white px-4 py-4 cursor-pointer transition-all shadow-xs"
									:class="selectedPayment === method.id
										? 'border-green-600 ring-2 ring-green-600/20 bg-green-50/30'
										: 'border-slate-200 hover:border-green-600/50'"
								>
									<div
										:class="method.badgeBg"
										class="h-11 w-14 rounded-xl flex items-center justify-center text-base font-bold shrink-0"
									>
										{{ method.badgeText }}
									</div>
									<div class="flex-1 min-w-0">
										<div class="flex flex-wrap items-center gap-2">
											<p class="text-base font-bold text-slate-900">{{ method.name }}</p>
											<span
												v-if="method.recommended"
												class="px-2.5 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-200 text-base font-semibold"
											>
												Recommended
											</span>
										</div>
										<p class="text-base text-slate-600 leading-snug mt-0.5">{{ method.detail }}</p>
									</div>
									<input
										aria-label="Top up payment method"
										type="radio"
										name="payment"
										class="radio checked:bg-green-600 border-green-600"
										:value="method.id"
										v-model="selectedPayment"
									/>
								</label>
							</div>
						</div>

						<!-- Summary -->
						<div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs">
							<div class="flex justify-between text-base text-slate-600">
								<span>Top Up Amount</span>
								<span class="text-slate-900 font-semibold">${{ money(amount) }}</span>
							</div>
							<div class="flex justify-between text-base text-slate-600">
								<span>Transaction Fee</span>
								<span class="text-green-600 font-semibold">${{ money(transactionFee) }}</span>
							</div>
							<div class="flex justify-between text-base text-slate-600">
								<span>Bonus Reward</span>
								<span class="text-green-600 font-bold">+${{ money(bonusReward) }}</span>
							</div>
							<div class="border-t border-slate-100 pt-3 flex justify-between items-center">
								<span class="text-lg font-bold text-slate-900">Total Added to Wallet</span>
								<span class="text-2xl font-extrabold text-green-600">${{ money(totalReceived) }}</span>
							</div>
						</div>

						<!-- Action Buttons -->
						<div class="space-y-3">
							<button
								type="button"
								@click="handleTopUp"
								:disabled="isProcessing"
								class="w-full rounded-2xl py-4 px-5 text-lg font-bold text-white bg-green-600 hover:bg-green-700 shadow-lg shadow-green-600/20 transition-all active:scale-[0.99] flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
							>
								<QrCode v-if="selectedPayment === 'bakong'" class="w-6 h-6" />
								<Wallet v-else class="w-6 h-6" />
								<span>
									{{
										isProcessing
											? 'Preparing Payment...'
											: selectedPayment === 'bakong'
												? `Top Up $${money(amount)} with Bakong KHQR`
												: selectedPayment === 'aba'
													? `Top Up $${money(amount)} with ABA Pay`
													: `Add $${money(amount)} to App Wallet`
									}}
								</span>
							</button>

							<button
								type="button"
								@click="router.push('/add-to-cart')"
								class="w-full rounded-2xl py-3.5 px-5 text-base font-semibold text-green-600 bg-white border border-green-600/30 hover:bg-green-50 transition cursor-pointer"
							>
								Pay Orders with In-App Wallet
							</button>
						</div>
					</div>
				</div>
			</div>

			<!-- Recent Wallet Activity -->
			<section ref="activitySectionRef" class="mt-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
				<div class="flex items-center justify-between gap-2 mb-4">
					<h2 class="text-xl font-bold text-slate-900">Recent Wallet &amp; Bakong Activity</h2>
					<span class="text-base font-semibold text-green-600">{{ walletStore.transactions.length }} records</span>
				</div>

				<div v-if="walletStore.transactions.length === 0" class="py-6 text-center text-base text-slate-500">
					No wallet transactions yet. Top up with Bakong KHQR to get started.
				</div>

				<div v-else class="divide-y divide-slate-100">
					<div
						v-for="txn in walletStore.transactions.slice(0, 6)"
						:key="txn.id"
						class="py-3.5 flex items-center justify-between gap-3"
					>
						<div class="flex items-center gap-3.5 min-w-0">
							<div
								class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
								:class="txn.amount >= 0 ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-slate-700'"
							>
								<ArrowDownLeft v-if="txn.amount >= 0" class="w-5 h-5" />
								<ArrowUpRight v-else class="w-5 h-5" />
							</div>
							<div class="min-w-0">
								<p class="text-base font-bold text-slate-900 truncate">{{ txn.title }}</p>
								<p class="text-base text-slate-500 truncate">{{ txn.dateTime }} · {{ txn.id }}</p>
							</div>
						</div>

						<div class="text-right shrink-0">
							<p
								class="text-lg font-bold"
								:class="txn.amount >= 0 ? 'text-green-600' : 'text-slate-900'"
							>
								{{ txn.amount >= 0 ? '+' : '-' }}${{ money(txn.amount) }}
							</p>
							<span class="text-base font-medium text-green-600">{{ txn.status }}</span>
						</div>
					</div>
				</div>
			</section>
		</div>
	</div>

	<ImagegenerateQrCode
		ref="qrModalRef"
		:label="qrData?.label || 'Tola Retail · App Wallet'"
		:amount="amount"
		:qr-string="qrData?.qr || ''"
		:qr-image="qrData?.qrImage || ''"
		:md5="qrData?.md5 || ''"
		:transaction-id="qrData?.transactionId || ''"
		:deeplink="qrData?.deeplink || ''"
		:payment-method="qrData?.paymentMethod || 'BAKONG'"
		:is-preview-fallback="Boolean(qrData?.isPreviewFallback)"
		@payment-success="handleQrPaymentSuccess"
		@close="handleQrModalClose"
	/>

	<TopUpSuccessModal
		ref="successModal"
		:added-amount="lastSuccess.addedAmount"
		:new-balance="lastSuccess.newBalance"
		:transaction-id="lastSuccess.transactionId"
		:date-time="lastSuccess.dateTime"
		:payment-method="lastSuccess.paymentMethod"
		@continue-shopping="router.push('/add-to-cart')"
		@view-transaction="scrollToActivity"
	/>
</template>