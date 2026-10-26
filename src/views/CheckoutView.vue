<template>
  <div class="min-h-screen bg-slate-100 flex flex-col justify-between">
    <!-- Top Nav bar -->
    <header class="bg-white border-b border-slate-200 px-6 py-4 shadow-sm flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-black">
          S
        </div>
        <div>
          <h1 class="text-base font-bold text-slate-900 leading-tight">SkinCare Store - ABA PayWay</h1>
          <p class="text-xs text-slate-500">Official Merchant Integration Guideline v2.11</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="showPaywayModal = true"
          class="px-4 py-2 rounded-xl bg-[#005477] hover:bg-[#003d57] text-white text-xs font-bold transition shadow-sm"
        >
          Open PayWay Modal
        </button>
      </div>
    </header>

    <!-- Main Container -->
    <main class="flex-1 flex items-center justify-center p-4 sm:p-6">
      <AbaPaywayModal
        v-if="showPaywayModal"
        v-model="showPaywayModal"
        :order-id="orderId"
        :amount="amount"
        store-name="Shopping Store"
        currency="USD"
        @close="handleModalClose"
        @success="handlePaymentSuccess"
      />

      <!-- Fallback placeholder when modal is closed -->
      <div v-else class="max-w-md w-full bg-white rounded-3xl p-6 shadow-xl border border-slate-200 text-center">
        <div class="w-16 h-16 rounded-2xl bg-sky-50 text-[#005477] flex items-center justify-center mx-auto mb-4">
          <CreditCard class="w-8 h-8" />
        </div>
        <h2 class="text-xl font-black text-slate-900">ABA PayWay Checkout Ready</h2>
        <p class="text-sm text-slate-500 mt-1 mb-6">
          Compliant with the official ABA Merchant Integration Guidelines v2.11 featuring ABA PAY, ABA KHQR, Cards, Alipay, and WeChat Pay.
        </p>

        <div class="bg-slate-50 rounded-2xl p-4 text-left text-xs space-y-2 mb-6 border border-slate-200">
          <div class="flex justify-between">
            <span class="text-slate-500">Order ID:</span>
            <span class="font-mono font-medium text-slate-800">{{ orderId.substring(0, 18) }}...</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Sample Amount:</span>
            <span class="font-bold text-slate-900">${{ amount.toFixed(2) }} USD</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Channels:</span>
            <span class="text-slate-700 font-semibold">ABA PAY, KHQR, Cards, Alipay, WeChat</span>
          </div>
        </div>

        <button
          @click="showPaywayModal = true"
          class="w-full py-3.5 px-4 rounded-xl bg-[#005477] hover:bg-[#003d57] text-white font-bold text-sm shadow-lg transition active:scale-98"
        >
          Launch ABA PayWay Checkout
        </button>
      </div>
    </main>

    <!-- Footer -->
    <footer class="py-4 text-center text-xs text-slate-400">
      SkinCare Store &bull; Powered by ABA Bank PayWay Merchant Integration
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { CreditCard } from 'lucide-vue-next';
import AbaPaywayModal from '../components/AbaPaywayModal.vue';
import { useAbaStore } from '../stores/useAbaStore';

const abaStore = useAbaStore();
const showPaywayModal = ref(true);

const orderId = ref<string>('');
const amount = ref<number>(25.0);

onMounted(() => {
  orderId.value = crypto.randomUUID ? crypto.randomUUID() : 'c3b33e21-507c-4735-9f5b-11c750b7194f';
  abaStore.initOrder(orderId.value, amount.value);
});

const handleModalClose = () => {
  showPaywayModal.value = false;
};

const handlePaymentSuccess = (data: any) => {
  console.log('Payment completed successfully:', data);
};
</script>
