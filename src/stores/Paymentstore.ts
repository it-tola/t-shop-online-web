import { defineStore } from 'pinia'
import { nextTick, ref } from 'vue'
import { paywayService } from '../services/Paywayservice' 
import type { CheckoutFields, PayStatus } from '../types/Payway'

const POLL_MS = 4000 // how often to ask your backend for the status
const TIMEOUT_MS = 5 * 60 * 1000 // stop waiting after 5 minutes

export const usePaymentStore = defineStore('payment', () => {
    // ---- state ----
    const status = ref<PayStatus>('idle')
    const error = ref('')
    const orderId = ref('')
    const tranId = ref('')
    const action = ref('') // PayWay purchase URL (from your backend)
    const fields = ref<CheckoutFields>({}) // signed hidden fields (from your backend)

    let pollToken = 0 // incrementing this cancels any running poll loop

    // ---- actions ----
    function stopPolling(): void {
        pollToken++
    }

    /** NOTE: <PaywayCheckout /> must be mounted when this runs (it renders the hidden form). */
    async function pay(id: string, paymentOption = ''): Promise<void> {
        stopPolling()
        error.value = ''
        orderId.value = id
        status.value = 'creating'

        try {
            // 1) Signed fields from YOUR backend
            const data = await paywayService.createCheckout({ orderId: id, paymentOption })
            action.value = data.action
            fields.value = data.fields
            tranId.value = data.fields.tran_id

            // 2) Let Vue render the hidden inputs into <form id="aba_merchant_request">
            await nextTick()
            if (!window.AbaPayway) {
                throw new Error('PayWay plugin is not loaded (check the script tag in index.html)')
            }

            // 3) Open the PayWay popup / bottom sheet
            window.AbaPayway.checkout()

            // 4) Wait for the backend to confirm payment
            status.value = 'waiting'
            void poll(tranId.value, Date.now(), ++pollToken)
        } catch (e) {
            error.value = e instanceof Error ? e.message : 'Payment failed to start'
            status.value = 'error'
        }
    }

    async function poll(id: string, startedAt: number, token: number): Promise<void> {
        if (token !== pollToken) return // cancelled or replaced

        if (Date.now() - startedAt > TIMEOUT_MS) {
            status.value = 'timeout'
            return
        }

        try {
            const s = await paywayService.getStatus(id)
            if (token !== pollToken) return
            if (s.orderStatus === 'PAID') {
                status.value = 'paid'
                return
            }
        } catch {
            // network blip: try again on the next tick
        }

        setTimeout(() => void poll(id, startedAt, token), POLL_MS)
    }

    /** Stop waiting (user pressed Cancel or left the page). */
    function cancel(): void {
        stopPolling()
        status.value = 'idle'
    }

    /** Clear everything, e.g. after showing the success page. */
    function reset(): void {
        stopPolling()
        status.value = 'idle'
        error.value = ''
        orderId.value = ''
        tranId.value = ''
        action.value = ''
        fields.value = {}
    }

    return { status, error, orderId, tranId, action, fields, pay, cancel, reset }
})