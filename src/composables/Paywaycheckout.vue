<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { usePaymentStore } from '../stores/Paymentstore'
const props = withDefaults(
    defineProps<{
        orderId: string
        /** '' = customer chooses; or 'abapay_khqr', 'cards', ... */
        paymentOption?: string
    }>(),
    { paymentOption: 'abapay_khqr' },
)

const emit = defineEmits<{
    paid: [tranId: string]
}>()

const store = usePaymentStore()
const { status, error, action, fields, tranId } = storeToRefs(store)

watch(status, (s) => {
    if (s === 'paid') emit('paid', tranId.value)
})

// Leaving the page while waiting: stop polling (a finished payment stays in the store).
onBeforeUnmount(() => {
    if (status.value === 'waiting') store.cancel()
})
</script>

<template>
    <div class="payway">
        <!-- The PayWay plugin looks for THIS form: keep the id and target exactly as they are.
         Render it always (not v-if) so it exists when the plugin script initialises. -->
        <form id="aba_merchant_request" method="POST" target="aba_webservice" :action="action">
            <input v-for="(value, name) in fields" :key="name" type="hidden" :name="name" :value="value" />
        </form>

        <button v-if="status === 'idle' || status === 'error' || status === 'timeout'" class="btn"
            @click="store.pay(props.orderId, props.paymentOption)">
            Pay with ABA PayWay
        </button>

        <p v-if="status === 'creating'">Preparing your payment…</p>

        <div v-if="status === 'waiting'">
            <p>Complete the payment in the PayWay window. We'll confirm it automatically.</p>
            <button class="btn secondary" @click="store.cancel()">Cancel</button>
        </div>

        <p v-if="status === 'paid'" class="ok">✅ Payment received. Thank you!</p>

        <p v-if="status === 'timeout'" class="warn">
            We haven't received a confirmation yet. If you already paid, check your order in a moment.
        </p>

        <p v-if="status === 'error'" class="err">{{ error }}</p>
    </div>
</template>

<style scoped>
.payway {
    display: grid;
    gap: 12px;
    max-width: 360px;
}

.btn {
    padding: 12px 16px;
    border: 0;
    border-radius: 8px;
    background: #005e7b;
    color: #fff;
    font-size: 16px;
    cursor: pointer;
}

.btn.secondary {
    background: #e5e7eb;
    color: #111;
}

.ok {
    color: #15803d;
}

.warn {
    color: #b45309;
}

.err {
    color: #b91c1c;
}
</style>