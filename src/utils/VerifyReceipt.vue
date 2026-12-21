<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { CheckCircle2, AlertCircle, Receipt } from 'lucide-vue-next'

const route = useRoute()

const invoice = computed(() => String(route.params.invoice || ''))
const amount = computed(() => Number(route.query.amt))
const paidAt = computed(() => {
    const d = new Date(String(route.query.ts || ''))
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString()
})

// The link is generated from this app's current origin, so it works in local
// development and production. These values are receipt details, not proof of
// settlement; a backend receipt lookup endpoint is needed for that.
const isValid = computed(
    () => !!invoice.value && Number.isFinite(amount.value) && amount.value >= 0 && !!paidAt.value
)

const KHR_RATE = 4100

</script>

<template>
    <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div class="w-full max-w-sm bg-white border border-slate-200 rounded-md p-6 space-y-4">
            <div class="flex items-center gap-2 text-slate-700 font-bold">
                <Receipt aria-hidden="true" class="w-5 h-5 text-green-500" />
                <span>TSTORE KH receipt</span>
            </div>

            <div v-if="isValid" class="space-y-4">
                <div class="flex items-center gap-2 text-green-600 font-semibold">
                    <CheckCircle2 aria-hidden="true" class="w-5 h-5" />
                    <span>Receipt details</span>
                </div>

                <dl class="text-sm space-y-2">
                    <div class="flex justify-between gap-4">
                        <dt class="text-slate-500">Invoice</dt>
                        <dd class="font-mono font-bold text-right break-all">{{ invoice }}</dd>
                    </div>
                    <div class="flex justify-between gap-4">
                        <dt class="text-slate-500">Date</dt>
                        <dd class="text-right">{{ paidAt }}</dd>
                    </div>
                    <div class="flex justify-between gap-4 border-t border-slate-200 pt-2">
                        <dt class="text-slate-500">Total paid</dt>
                        <dd class="text-right font-bold">
                            ${{ amount.toFixed(2) }} USD
                            <div class="text-xs font-normal text-green-600">
                                ≈ {{ Math.round(amount * KHR_RATE).toLocaleString() }} ៛
                            </div>
                        </dd>
                    </div>
                </dl>
            </div>

            <div v-else class="flex items-start gap-2 text-red-600 text-sm">
                <AlertCircle aria-hidden="true" class="w-5 h-5 shrink-0" />
                <span>This receipt link is not valid. Please check the QR code on the printed receipt.</span>
            </div>
        </div>
    </div>
</template>
