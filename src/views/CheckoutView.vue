<template>
    <div class="checkout-container">
        <h2>SkinCare Store - ABA PayWay Checkout</h2>

        <div v-if="abaStore.errorMessage" class="error-banner">
            {{ abaStore.errorMessage }}
        </div>

        <div class="form-group">
            <label>Order ID (UUID):</label>
            <input type="text" v-model="abaStore.form.orderId" placeholder="e.g. c3b33..." />
        </div>

        <div class="form-group">
            <label>Amount ($):</label>
            <input type="number" step="0.01" v-model.number="abaStore.form.amount" />
        </div>

        <div class="button-group">
            <!-- Option A: Standard Checkout Flow (Web modal / SDK) -->
            <button @click="handleStandardCheckout" :disabled="abaStore.loading" class="btn primary">
                {{ abaStore.loading ? 'Processing...' : 'Pay via Web Checkout' }}
            </button>

            <!-- Option B: Direct App Switch Flow (Calls /purchase/qr to open ABA App) -->
            <button @click="handleAppSwitchPayment" :disabled="abaStore.loading" class="btn aba-app">
                {{ abaStore.loading ? 'Opening ABA App...' : 'Pay Directly in ABA Mobile App' }}
            </button>
        </div>

        <!-- Hidden form for PayWay JS SDK script execution -->
        <form id="aba_merchant_request" method="POST" target="aba_ePay_iframe" action="">
            <input type="hidden" name="hash" :value="abaStore.purchaseData?.hash" />
            <input type="hidden" name="tran_id" :value="abaStore.purchaseData?.tran_id" />
            <input type="hidden" name="amount" :value="abaStore.purchaseData?.amount" />
        </form>

        <!-- Modal for Web View Checkout -->
        <div class="aba-modal" v-if="showModal">
            <div class="aba-modal-content">
                <span class="close" @click="showModal = false">&times;</span>
                <iframe name="aba_ePay_iframe" id="aba_ePay_iframe" width="100%" height="450px"></iframe>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAbaStore } from '../stores/useAbaStore';

const abaStore = useAbaStore();
const showModal = ref(false);

onMounted(() => {
    if (!abaStore.form.orderId) {
        abaStore.form.orderId = crypto.randomUUID ? crypto.randomUUID() : '123e4567-e89b-12d3-a456-426614174000';
    }
});

const handleStandardCheckout = async () => {
    try {
        await abaStore.payStandard();
        showModal.value = true;

        const win = window as Window & { KhmerPayway?: { checkout: () => void } };
        if (win.KhmerPayway && typeof win.KhmerPayway.checkout === 'function') {
            win.KhmerPayway.checkout();
        } else {
            const formEl = document.getElementById('aba_merchant_request') as HTMLFormElement;
            if (formEl) formEl.submit();
        }
    } catch (err) {
        console.error('Standard checkout failed', err);
    }
};

const handleAppSwitchPayment = async () => {
    try {
        const res = await abaStore.payWithAppSwitch();

        // Depending on what your backend returns (abapay_url or deeplink)
        const deepLinkUrl = res?.abapay_url || res?.qr_string;

        if (deepLinkUrl && (deepLinkUrl.startsWith('http') || deepLinkUrl.startsWith('abapay://'))) {
            // Switches the context directly to open the ABA Mobile App
            window.location.href = deepLinkUrl;
        } else {
            console.error('Invalid deep link URL received:', res);
            alert('Could not find a valid ABA mobile app deep link.');
        }
    } catch (err) {
        console.error('App switch payment failed', err);
    }
};
</script>

<style scoped>
.checkout-container {
    max-width: 450px;
    margin: 30px auto;
    padding: 24px;
    background: #f9f9f9;
    border-radius: 8px;
    font-family: sans-serif;
}

.form-group {
    margin-bottom: 15px;
    display: flex;
    flex-direction: column;
}

.form-group input {
    padding: 8px;
    margin-top: 5px;
    border: 1px solid #ccc;
    border-radius: 4px;
}

.button-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 20px;
}

.btn {
    padding: 12px;
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 16px;
    cursor: pointer;
}

.btn.primary {
    background-color: #007aff;
}

.btn.aba-app {
    background-color: #00a651;
}

.btn:disabled {
    background-color: #ccc;
}

.error-banner {
    color: #d90429;
    background-color: #ffe3e6;
    padding: 10px;
    border-radius: 4px;
    margin-bottom: 15px;
}

.aba-modal {
    position: fixed;
    z-index: 9999;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.5);
}

.aba-modal-content {
    background-color: #fff;
    margin: 15% auto;
    padding: 20px;
    width: 90%;
    max-width: 500px;
    border-radius: 8px;
}

.close {
    color: #aaa;
    float: right;
    font-size: 28px;
    font-weight: bold;
    cursor: pointer;
}
</style>