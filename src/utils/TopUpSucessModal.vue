<script setup lang="ts">
import { ref } from 'vue'

interface Props
{
	addedAmount: number
	newBalance: number
	transactionId: string
	dateTime: string
}

withDefaults( defineProps<Props>(), {
	addedAmount: 105,
	newBalance: 355.75,
	transactionId: 'TXN-99284-WALLET',
	dateTime: 'Oct 24, 2023 • 14:20 PM',
} )

const emit = defineEmits<{
	continueShopping: []
	viewTransaction: []
}>()

const dialogRef = ref<HTMLDialogElement | null>( null )

function open ()
{
	dialogRef.value?.showModal()
}
function close ()
{
	dialogRef.value?.close()
}

function onContinueShopping ()
{
	emit( 'continueShopping' )
	close()
}
function onViewTransaction ()
{
	emit( 'viewTransaction' )
}

defineExpose( { open, close } )

function money ( n: number )
{
	return n.toLocaleString( 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 } )
}
</script>

<template>
	<dialog ref="dialogRef" class="modal">
		<div
			class="modal-box relative max-w-sm rounded-3xl bg-gradient-to-b from-emerald-50 via-white to-white p-0 overflow-hidden shadow-2xl border border-emerald-100/60">
			<!-- decorative scattered dots in green/teal tints -->
			<span class="absolute left-4 bottom-24 h-2 w-2 rounded-full bg-teal-300/60"></span>
			<span class="absolute left-10 bottom-10 h-3 w-3 rounded-full bg-emerald-300/50"></span>
			<span class="absolute left-2 bottom-2 h-4 w-4 rounded-full bg-teal-200/50"></span>
			<span class="absolute right-8 bottom-16 h-2 w-2 rotate-45 bg-emerald-300/50"></span>
			<span class="absolute right-3 bottom-4 h-3 w-3 rotate-45 bg-teal-300/60"></span>
			<span class="absolute right-16 bottom-28 h-2 w-2 rounded-full bg-emerald-200/60"></span>

			<div class="relative px-6 pt-10 pb-8 text-center">
				<!-- success icon -->
				<div
					class="mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-white shadow-lg shadow-emerald-900/5">
					<div
						class="flex h-20 w-20 items-center justify-center rounded-full border border-emerald-100 bg-emerald-50/50">
						<svg xmlns="http://www.w3.org/2000/svg" class="h-9 w-9 text-emerald-600" fill="none"
							viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
							<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
						</svg>
					</div>
				</div>

				<h2 class="text-2xl font-bold text-emerald-950">Payment Successful</h2>
				<p class="mt-2 text-emerald-800/80 leading-relaxed text-sm">
					Your wallet balance has been<br />updated.
				</p>

				<!-- summary card -->
				<div class="mt-8 rounded-2xl bg-white shadow-sm ring-1 ring-emerald-100 p-5 text-left">
					<div class="flex justify-between items-center pb-4 border-b border-emerald-50">
						<span class="text-emerald-900 font-medium">Added Amount</span>
						<span class="text-2xl font-bold text-emerald-700">${{ money( addedAmount ) }}</span>
					</div>
					<dl class="pt-4 space-y-2 text-sm">
						<div class="flex justify-between">
							<dt class="tracking-wide text-emerald-600/70 text-xs font-medium uppercase">New Balance</dt>
							<dd class="font-semibold text-emerald-950">${{ money( newBalance ) }}</dd>
						</div>
						<div class="flex justify-between">
							<dt class="tracking-wide text-emerald-600/70 text-xs font-medium uppercase">Transaction ID
							</dt>
							<dd class="font-mono text-emerald-800 text-xs">{{ transactionId }}</dd>
						</div>
						<div class="flex justify-between">
							<dt class="tracking-wide text-emerald-600/70 text-xs font-medium uppercase">Date &amp; Time
							</dt>
							<dd class="text-emerald-800 text-xs">{{ dateTime }}</dd>
						</div>
					</dl>
				</div>

				<!-- actions -->
				<div class="mt-8 space-y-3">
					<button @click=" onContinueShopping "
						class="btn w-full border-none rounded-2xl text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-600/20 active:scale-[0.99] transition-all">
						Continue Shopping
					</button>
					<button @click=" onViewTransaction "
						class="btn btn-outline w-full rounded-2xl border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:border-emerald-300 active:scale-[0.99] transition-all">
						View Transaction
					</button>
				</div>
			</div>
		</div>

		<!-- click outside to close -->
		<form method="dialog" class="modal-backdrop">
			<button>close</button>
		</form>
	</dialog>
</template>