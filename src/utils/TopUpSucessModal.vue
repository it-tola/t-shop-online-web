<script setup lang="ts">
import { ref } from 'vue'
import { CheckCircle2 } from 'lucide-vue-next'

interface Props {
	addedAmount: number
	newBalance: number
	transactionId: string
	dateTime: string
	paymentMethod?: string
}

withDefaults(defineProps<Props>(), {
	addedAmount: 105,
	newBalance: 355.75,
	transactionId: 'TXN-99284-WALLET',
	dateTime: 'Today',
	paymentMethod: 'Bakong KHQR',
})

const emit = defineEmits<{
	continueShopping: []
	viewTransaction: []
}>()

const dialogRef = ref<HTMLDialogElement | null>(null)

function open() {
	dialogRef.value?.showModal()
}
function close() {
	dialogRef.value?.close()
}

function onContinueShopping() {
	emit('continueShopping')
	close()
}
function onViewTransaction() {
	emit('viewTransaction')
	close()
}

defineExpose({ open, close })

function money(n: number) {
	return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
</script>

<template>
	<dialog ref="dialogRef" class="modal">
		<div
			class="modal-box relative max-w-md rounded-2xl bg-white p-0 overflow-hidden shadow-lg border border-slate-200">
			<div class="relative px-6 pt-8 pb-7 text-center">
				<!-- success icon -->
				<div
					class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-color-light border border-color-soft">
					<CheckCircle2 aria-hidden="true" class="h-9 w-9 text-color" />
				</div>

				<h2 class="text-2xl font-bold text-slate-900">Top Up Successful</h2>
				<p class="mt-2 text-base text-slate-600 leading-relaxed">
					Your In-App Wallet balance has been updated.
				</p>

				<!-- summary card -->
				<div class="mt-6 rounded-2xl bg-white shadow-sm ring-1 ring-green-200 p-5 text-left">
					<div class="flex justify-between items-center pb-4 border-b border-green-100">
						<span class="text-base text-slate-700 font-semibold">Added Amount</span>
						<span class="text-2xl font-bold text-green-600">+${{ money(addedAmount) }}</span>
					</div>
					<dl class="pt-4 space-y-2.5 text-base">
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500 font-medium">New Balance</dt>
							<dd class="font-bold text-slate-900">${{ money(newBalance) }}</dd>
						</div>
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500 font-medium">Method</dt>
							<dd class="font-semibold text-green-600">{{ paymentMethod }}</dd>
						</div>
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500 font-medium">Transaction ID</dt>
							<dd class="font-mono text-slate-800 text-base">{{ transactionId }}</dd>
						</div>
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500 font-medium">Date &amp; Time</dt>
							<dd class="text-slate-800 text-base text-right">{{ dateTime }}</dd>
						</div>
					</dl>
				</div>

				<div class="mt-7 space-y-3">
					<button type="button" @click="onContinueShopping"
						class="w-full py-3.5 px-5 rounded-xl text-base font-semibold text-white bg-color hover-bg-color active:scale-[0.99] transition-colors cursor-pointer">
						Use Balance &amp; Shop
					</button>
					<button type="button" @click="onViewTransaction"
						class="w-full py-3.5 px-5 rounded-xl text-base font-semibold border border-color-soft text-color bg-white hover:bg-color-light active:scale-[0.99] transition-colors cursor-pointer">
						View Wallet Activity
					</button>
				</div>
			</div>
		</div>

		<form method="dialog" class="modal-backdrop">
			<button>close</button>
		</form>
	</dialog>
</template>