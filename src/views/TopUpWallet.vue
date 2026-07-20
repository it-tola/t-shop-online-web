<script setup lang="ts">
import { ref, computed } from 'vue'
import TopUpSuccessModal from "../utils/TopUpSucessModal.vue"
interface PaymentMethod
{
	id: string
	name: string
	detail: string
	iconBg: string
	iconText: string
}

const currentBalance = 250.75
const loyaltyPoints = 1240
const walletId = '0887991349'

const presetAmounts = [ 5, 10, 20, 50 ]
const bonusThreshold = 100
const bonusAmount = 5

const amount = ref<number>( 100 )
const amountDisplay = computed( {
	get: () => amount.value.toFixed( 2 ),
	set: ( val: string ) =>
	{
		const n = parseFloat( val.replace( /[^0-9.]/g, '' ) )
		amount.value = Number.isFinite( n ) ? n : 0
	},
} )

const paymentMethods: PaymentMethod[] = [
	{ id: 'visa', name: 'Visa Classic', detail: '**** 4421', iconBg: 'bg-emerald-100 text-emerald-800', iconText: 'VISA' },
	{ id: 'mastercard', name: 'Mastercard Gold', detail: '**** 9012', iconBg: 'bg-amber-100 text-amber-800', iconText: 'MC' },
	{ id: 'apple', name: 'Apple Pay', detail: 'Instant Payment', iconBg: 'bg-slate-900 text-white', iconText: '' },
]
const successModal = ref<InstanceType<typeof TopUpSuccessModal> | null>( null )
function handleTopUp ()
{
	// In a real app, submit the top-up here, then open the modal on success.
	successModal.value?.open()
}
const selectedPayment = ref<string>( 'visa' )

const transactionFee = 0
const bonusReward = computed( () => ( amount.value >= bonusThreshold ? bonusAmount : 0 ) )
const totalReceived = computed( () => amount.value + transactionFee + bonusReward.value )

function selectPreset ( value: number )
{
	amount.value = value
}

function money ( n: number )
{
	return n.toLocaleString( 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 } )
}
</script>

<template>
	<!-- Changed min-h-screen to h-full w-full overflow-y-auto -->
	<div class="w-full h-full overflow-y-auto bg-emerald-50/50 flex justify-center pb-0">
		<div class="w-full max-w-md lg:max-w-4xl px-1 py-5 lg:px-8 lg:py-8 flex flex-col min-h-full">
			<!-- Top bar -->
			<header class="flex items-center justify-between mb-5 shrink-0">
				<button class="btn btn-ghost btn-circle text-emerald-800 hover:bg-emerald-100" aria-label="Go back">
					<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24"
						stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
					</svg>
				</button>
				<h1 class="text-xl font-bold text-emerald-900">Top Up Wallet</h1>
				<!-- <button class="btn btn-ghost btn-circle text-emerald-800 hover:bg-emerald-100"
					aria-label="Notifications">
					<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24"
						stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round"
							d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 11-6 0m6 0H9" />
					</svg>
				</button> -->
			</header>

			<!-- Responsive layout -->
			<div class="lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start flex-1">
				<!-- Left column -->
				<div class="space-y-5">
					<!-- Wallet card -->
					<div
						class="rounded-3xl bg-linear-to-br from-emerald-600 via-emerald-700 to-teal-800 p-6 text-white shadow-xl shadow-emerald-900/10 relative overflow-hidden">
						<div class="flex justify-between items-start">
							<div>
								<p class="text-emerald-100 text-sm">Current Balance</p>
								<p class="text-3xl font-bold mt-1">${{ money( currentBalance ) }}</p>
							</div>
							<div
								class="badge bg-emerald-300 border-none text-emerald-950 font-semibold gap-1 py-3 px-3 whitespace-nowrap shadow-sm">
								Loyalty Points: {{ loyaltyPoints.toLocaleString() }}
							</div>
						</div>
						<div class="flex justify-between items-end mt-8">
							<div>
								<p class="text-emerald-200 text-xs">Wallet ID</p>
								<p class="tracking-widest text-sm mt-1 font-mono text-emerald-50">{{ walletId }}</p>
							</div>
							<div class="bg-white/15 backdrop-blur-md rounded-lg p-2 border border-white/10">
								<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-emerald-100" fill="none"
									viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
									<rect x="3" y="6" width="18" height="12" rx="2" />
									<path d="M3 10h18" />
								</svg>
							</div>
						</div>
					</div>

					<!-- Amount entry -->
					<div>
						<label for="amount" class="block text-sm font-medium text-emerald-950 mb-2">Enter Amount</label>
						<div
							class="flex items-center bg-white border border-emerald-100 shadow-sm rounded-2xl px-5 py-5 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500 transition-all">
							<span class="text-2xl font-bold text-emerald-600 mr-2">$</span>
							<input id="amount" v-model=" amountDisplay " type="text" inputmode="decimal"
								class="bg-transparent outline-none text-3xl font-bold text-emerald-950 w-full" />
						</div>
					</div>

					<!-- Preset chips -->
					<div class="flex flex-wrap gap-3">
						<button v-for=" preset in presetAmounts " :key=" preset " @click="selectPreset( preset )"
							class="px-5 py-2 rounded-full text-sm font-medium transition-all shadow-sm" :class=" amount === preset
								? 'bg-emerald-600 text-white shadow-emerald-600/20'
								: 'bg-white border border-emerald-100 text-emerald-800 hover:bg-emerald-100/60' ">
							${{ preset }}
						</button>
					</div>

					<!-- Rewards banner -->
					<button
						class="w-full flex items-center gap-3 rounded-2xl px-4 py-4 text-left bg-gradient-to-r from-emerald-100 to-teal-100 border border-emerald-200/60 hover:from-emerald-200 hover:to-teal-200 transition-colors shadow-sm">
						<div class="bg-emerald-700 text-white rounded-full p-2 shrink-0">
							<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24"
								stroke="currentColor" stroke-width="2">
								<rect x="3" y="8" width="18" height="13" rx="1" />
								<path d="M12 8v13M3 8l3-5h12l3 5M3 8h18" />
							</svg>
						</div>
						<div class="flex-1">
							<p class="font-semibold text-emerald-950">Rewards Unlock</p>
							<p class="text-sm text-emerald-800">Top Up ${{ bonusThreshold }} &rarr; Receive ${{
								bonusAmount }} Bonus</p>
						</div>
						<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-emerald-600 shrink-0" fill="none"
							viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
							<path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
						</svg>
					</button>
				</div>

				<!-- Right column -->
				<div class="space-y-5 mt-5 lg:mt-0 flex flex-col justify-between">
					<div class="space-y-5">
						<!-- Payment methods -->
						<div>
							<h2 class="text-lg font-bold text-emerald-950 mb-3">Payment Method</h2>
							<div class="space-y-3">
								<label v-for=" method in paymentMethods " :key=" method.id "
									class="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3 cursor-pointer transition-all shadow-sm"
									:class=" { 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/30': selectedPayment === method.id } ">
									<div :class=" method.iconBg "
										class="h-9 w-12 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0">
										{{ method.iconText }}
									</div>
									<div class="flex-1">
										<p class="font-medium text-emerald-950">{{ method.name }}</p>
										<p class="text-sm text-emerald-600/80">{{ method.detail }}</p>
									</div>
									<input type="radio" name="payment" class="radio radio-success" :value=" method.id "
										v-model=" selectedPayment " />
								</label>
							</div>
						</div>

						<!-- Summary -->
						<div class="rounded-2xl bg-white border border-emerald-100 p-5 space-y-3 shadow-sm">
							<div class="flex justify-between text-emerald-800">
								<span>Top Up Amount</span>
								<span class="text-emerald-950 font-medium">${{ money( amount ) }}</span>
							</div>
							<div class="flex justify-between text-emerald-800">
								<span>Transaction Fee</span>
								<span class="text-teal-700 font-medium">${{ money( transactionFee ) }}</span>
							</div>
							<div class="flex justify-between text-emerald-800">
								<span>Bonus Reward</span>
								<span class="text-emerald-700 font-semibold">+${{ money( bonusReward ) }}</span>
							</div>
							<div class="border-t border-emerald-100 pt-3 flex justify-between items-center">
								<span class="font-bold text-emerald-950">Total Received</span>
								<span class="font-bold text-emerald-700 text-xl">${{ money( totalReceived ) }}</span>
							</div>
						</div>
					</div>

					<!-- CTA Button pinned safely to bottom of available container space -->
					<div
						class="sticky bottom-0 lg:static z-10 pt-4 bg-emerald-50/80 backdrop-blur-sm lg:bg-transparent">
						<button @click=" handleTopUp "
							class="w-full rounded-2xl py-4 font-semibold text-white bg-linear-to-r from-green-600 to-emerald-600 shadow-xl hover:from-emerald-500 hover:to-teal-500 transition-all transform active:scale-[0.99]">
							Top Up Now
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>
	<TopUpSuccessModal ref="successModal" :added-amount=" totalReceived "
		:new-balance=" currentBalance + totalReceived " transaction-id="TXN-99284-WALLET"
		date-time="Oct 24, 2023 • 14:20 PM" @continue-shopping=" () => { } " @view-transaction=" () => { } " />
</template>