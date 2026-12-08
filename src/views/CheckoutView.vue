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
          <p class="text-xs text-slate-500">Official Merchant Integration & PayWay Plugin v2.0</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="showFigmaModal = true"
          class="px-3.5 py-2 rounded-xl bg-[#005477] hover:bg-[#003d57] text-white text-xs font-bold transition shadow-sm"
        >
          Open Figma Guideline Modal
        </button>
      </div>
    </header>

    <!-- Main Container -->
    <main class="flex-1 flex items-center justify-center p-4 sm:p-6">
      
      <!-- Option A: Figma v2.11 Component Modal -->
      <AbaPaywayModal
        v-if="showFigmaModal"
        v-model="showFigmaModal"
        :order-id="orderId"
        :amount="amount"
        store-name="Shopping Store"
        currency="USD"
        @close="handleModalClose"
        @success="handlePaymentSuccess"
      />

      <!-- Option B: Direct Plugin & Checkout View -->
      <div class="max-w-lg w-full bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div class="w-12 h-12 rounded-2xl bg-sky-50 text-[#005477] flex items-center justify-center font-black text-lg">
            ABA
          </div>
          <div>
            <h2 class="text-lg font-black text-slate-900">ABA PayWay Checkout</h2>
            <p class="text-xs text-slate-500">Official Hosted Modal & KHQR DeepLink</p>
          </div>
        </div>

        <div class="bg-slate-50 rounded-2xl p-4 text-xs space-y-2.5 mb-6 border border-slate-200/80">
          <div class="flex justify-between items-center">
            <span class="text-slate-500">Merchant Name:</span>
            <span class="font-semibold text-slate-800">SkinCare Store (ec000262)</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-500">Order Reference:</span>
            <span class="font-mono font-medium text-slate-800">{{ orderId.substring(0, 18) }}...</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-500">Total Amount:</span>
            <span class="font-black text-emerald-600 text-sm">${{ amount.toFixed(2) }} USD</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-500">Gateway Target:</span>
            <span class="font-mono text-slate-600 text-[11px] truncate max-w-[260px]">{{ pluginActionUrl }}</span>
          </div>
        </div>

        <!-- Hidden form for official ABA PayWay checkout2-0.js plugin -->
        <div id="aba_main_modal" class="aba-modal">
          <div class="aba-modal-content">
            <form
              id="aba_merchant_request"
              method="POST"
              target="aba_webservice"
              :action="pluginActionUrl"
            >
              <input type="hidden" name="hash" :value="pluginFields.hash" id="hash" />
              <input type="hidden" name="tran_id" :value="pluginFields.tran_id" id="tran_id" />
              <input type="hidden" name="amount" :value="pluginFields.amount" id="amount" />
              <input type="hidden" name="firstname" :value="pluginFields.firstname" />
              <input type="hidden" name="lastname" :value="pluginFields.lastname" />
              <input type="hidden" name="phone" :value="pluginFields.phone" />
              <input type="hidden" name="email" :value="pluginFields.email" />
              <input type="hidden" name="return_params" :value="pluginFields.return_params" />
              <input type="hidden" name="merchant_id" :value="pluginFields.merchant_id" />
              <input type="hidden" name="req_time" :value="pluginFields.req_time" />
              <input type="hidden" name="payment_option" :value="pluginFields.payment_option" />
            </form>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="space-y-3">
          <!-- Button 1: Launch Official ABA PayWay Plugin as specified in ABA docs -->
          <button
            type="button"
            id="checkout_button"
            @click="handleAbaPluginCheckout"
            class="w-full py-4 px-4 rounded-xl bg-[#005477] hover:bg-[#003d57] text-white font-bold text-base shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
          >
            <CreditCard class="w-5 h-5 text-sky-300" />
            <span>Checkout Now (ABA PayWay)</span>
          </button>
        </div>

        <!-- Polling Status -->
        <div v-if="pollingActive" class="mt-4 p-3 bg-sky-50 border border-sky-200 rounded-xl flex items-center justify-between text-xs text-sky-800">
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Polling payment status from ABA...</span>
          </div>
          <button @click="verifyPaymentNow" class="font-bold underline text-[#005477]">Check Now</button>
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="py-4 text-center text-xs text-slate-400">
      SkinCare Store &bull; Powered by ABA Bank PayWay Merchant Integration Guideline v2.11
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick } from 'vue';
import { CreditCard, ExternalLink } from 'lucide-vue-next';
import AbaPaywayModal from '../components/AbaPaywayModal.vue';
import { useAbaStore } from '../stores/useAbaStore';
import { payWayService } from '../services/abaService';
import Swal from 'sweetalert2';

const abaStore = useAbaStore();
const showFigmaModal = ref(false);
const isPluginLoading = ref(false);
const pollingActive = ref(false);

const orderId = ref<string>('');
const amount = ref<number>(0.01);

// IMPORTANT: For hosted web popup, the action must be checkout-popup.html!
// Posting to /api/.../purchase returns raw JSON (which causes Firefox to show "Pretty-print" and spins forever).
const pluginActionUrl = ref('https://checkout-sandbox.payway.com.kh/checkout-popup.html');

const pluginFields = reactive({
  hash: '',
  tran_id: '',
  amount: '0.01',
  firstname: 'Makara',
  lastname: 'Prom',
  phone: '093630466',
  email: 'prom.makara@ababank.com',
  return_params: 'Hello World!',
  merchant_id: 'ec000262',
  req_time: '',
  payment_option: '',
});

// Browser HMAC-SHA512 computation matching PayWayApiCheckout::getHash
async function generateAbaHash(str: string, apiKey: string = '308f1c5f450ff6d971bf8a805b4d18a6ef142464'): Promise<string> {
  const enc = new TextEncoder();
  const key = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(apiKey),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign']
  );
  const signature = await window.crypto.subtle.sign('HMAC', key, enc.encode(str));
  const bytes = new Uint8Array(signature);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

onMounted(() => {
  orderId.value = crypto.randomUUID ? crypto.randomUUID() : 'c3b33e21-507c-4735-9f5b-11c750b7194f';
  abaStore.initOrder(orderId.value, amount.value);
});

// Official ABA Guideline Checkout matching PayWay checkout2-0.js sample
const handleAbaPluginCheckout = async () => {
  const reqTime = Math.floor(Date.now() / 1000).toString();
  const tranId = 'TLK-' + Date.now().toString().slice(-8);
  pluginFields.req_time = reqTime;
  pluginFields.tran_id = tranId;
  pluginFields.amount = amount.value.toFixed(2);

  const hashString = `${reqTime}${pluginFields.merchant_id}${tranId}${pluginFields.amount}${pluginFields.firstname}${pluginFields.lastname}${pluginFields.email}${pluginFields.phone}${pluginFields.return_params}`;
  pluginFields.hash = await generateAbaHash(hashString);

  await nextTick();
  if ((window as any).AbaPayway && typeof (window as any).AbaPayway.checkout === 'function') {
    (window as any).AbaPayway.checkout();
  } else {
    showFigmaModal.value = true;
  }
};

const handleOfficialPluginCheckout = async () => {
  showFigmaModal.value = true;
};

const verifyPaymentNow = async () => {
  const tranId = pluginFields.tran_id || abaStore.qrData?.tranId;
  if (!tranId) return;
  try {
    const res = await payWayService.checkPayment(tranId);
    const pStatus = (res?.paymentStatus || res?.data?.paymentStatus || '').toUpperCase();
    if (pStatus === 'PAID') {
      Swal.fire({
        icon: 'success',
        title: 'Payment Confirmed!',
        text: 'Your transaction has been updated to PAID in our database.',
      });
      pollingActive.value = false;
    } else {
      Swal.fire({
        icon: 'info',
        title: 'Payment Pending',
        text: `Current status is ${pStatus || 'PENDING'}. Please complete payment in your ABA app.`,
      });
    }
  } catch (e: any) {
    Swal.fire({
      icon: 'error',
      title: 'Verification Failed',
      text: e.message || 'Error checking payment status.',
    });
  }
};

const handleModalClose = () => {
  showFigmaModal.value = false;
};

const handlePaymentSuccess = (data: any) => {
  Swal.fire({
    icon: 'success',
    title: 'Payment Completed',
    text: `Transaction ${data?.tranId || ''} completed successfully!`,
  });
};
</script>
