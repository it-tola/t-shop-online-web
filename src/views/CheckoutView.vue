<template>
  <div class="min-h-screen bg-slate-50 flex flex-col justify-between text-base">
    <!-- Top Nav bar -->
    <header class="bg-white border-b border-slate-200 px-6 py-4 shadow-xs flex items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-green-600 flex items-center justify-center text-white font-black text-lg">
          T
        </div>
        <div>
          <h1 class="text-lg font-bold text-slate-900 leading-tight">Tola Retail · Bakong KHQR</h1>
          <p class="text-base text-slate-600">Official Bakong KHQR &amp; ABA PayWay Checkout</p>
        </div>
      </div>

      <button
        type="button" aria-label="modal barkong"
        @click="showFigmaModal = true"
        class="px-4 py-2.5 rounded-xl bg-green-500 hover:bg-green-600 text-white text-base font-bold transition cursor-pointer"
      >
        Open Bakong Modal
      </button>
    </header>

    <!-- Main Container -->
    <main class="flex-1 flex items-center justify-center p-4 sm:p-6">
      <!-- Official Bakong KHQR & PayWay Modal -->
      <AbaPaywayModal
        v-if="showFigmaModal"
        v-model="showFigmaModal"
        :order-id="orderId"
        :amount="amount"
        store-name="Tola Retail"
        currency="USD"
        @close="handleModalClose"
        @success="handlePaymentSuccess"
      />

      <!-- Direct Checkout Card -->
      <div class="max-w-lg w-full bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200">
        <div class="flex items-center gap-3.5 mb-6 pb-4 border-b border-slate-100">
          <div class="w-12 h-12 rounded-2xl bg-[#E1251B] text-white flex items-center justify-center font-black text-base shrink-0">
            KHQR
          </div>
          <div>
            <h2 class="text-xl font-bold text-slate-900">Bakong Official Checkout</h2>
            <p class="text-base text-slate-600">Scan KHQR or open hosted PayWay checkout</p>
          </div>
        </div>

        <dl class="bg-slate-50 rounded-2xl p-4 text-base space-y-3 mb-6 border border-slate-200/80">
          <div class="flex justify-between items-center gap-3">
            <dt class="text-slate-600">Merchant</dt>
            <dd class="font-semibold text-slate-900">Tola Retail</dd>
          </div>
          <div class="flex justify-between items-center gap-3">
            <dt class="text-slate-600">Order Reference</dt>
            <dd class="font-mono font-medium text-slate-900">{{ orderId.substring(0, 14) }}...</dd>
          </div>
          <div class="flex justify-between items-center gap-3">
            <dt class="text-slate-600">Total Amount</dt>
            <dd class="font-extrabold text-green-600 text-lg tabular-nums">${{ amount.toFixed(2) }} USD</dd>
          </div>
          <div class="flex justify-between items-center gap-3">
            <dt class="text-slate-600">Method</dt>
            <dd class="font-semibold text-green-600">Bakong KHQR · ABA PayWay</dd>
          </div>
        </dl>

        <!-- Hidden form for hosted PayWay plugin -->
        <div id="aba_main_modal" class="aba-modal">
          <div class="aba-modal-content">
            <form id="aba_merchant_request" method="POST" target="aba_webservice" :action="pluginActionUrl">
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

        <button aria-label="ckeckout"
          type="button"
          id="checkout_button"
          @click="handleAbaPluginCheckout"
          class="w-full py-4 px-5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-base shadow-lg shadow-green-600/20 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <CreditCard class="w-5 h-5" aria-hidden="true" />
          <span>Pay with Bakong KHQR</span>
        </button>

        <div
          v-if="pollingActive"
          class="mt-4 p-3.5 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between text-base text-green-700"
        >
          <span>Waiting for Bakong payment confirmation...</span>
          <button type="button" aria-label="check now" @click="verifyPaymentNow" class="font-bold underline text-green-500 cursor-pointer">
            Check Now
          </button>
        </div>
      </div>
    </main>

    <footer class="py-4 text-center text-base text-slate-500">
      Tola Retail · National Bank of Cambodia KHQR Standard
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick } from 'vue';
import { CreditCard } from 'lucide-vue-next';
import AbaPaywayModal from '../components/AbaPaywayModal.vue';
import { useAbaStore } from '../stores/useAbaStore';
import { payWayService } from '../services/abaService';
import Swal from 'sweetalert2';

const abaStore = useAbaStore();
const showFigmaModal = ref(false);
const pollingActive = ref(false);

const orderId = ref<string>('');
const amount = ref<number>(12.5);

const pluginActionUrl = ref('https://checkout-sandbox.payway.com.kh/checkout-popup.html');

const pluginFields = reactive({
  hash: '',
  tran_id: '',
  amount: '12.50',
  firstname: 'Makara',
  lastname: 'Prom',
  phone: '093630466',
  email: 'prom.makara@ababank.com',
  return_params: 'Tola Retail Order',
  merchant_id: 'ec000262',
  req_time: '',
  payment_option: 'abapay_khqr',
});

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

const verifyPaymentNow = async () => {
  const tranId = pluginFields.tran_id || abaStore.qrData?.tranId;
  if (!tranId) return;
  try {
    const res = await payWayService.checkPayment(tranId);
    const pStatus = (res?.paymentStatus || res?.data?.paymentStatus || '').toUpperCase();
    if (pStatus === 'PAID' || pStatus === 'APPROVED') {
      Swal.fire({
        icon: 'success',
        title: 'Bakong Payment Approved',
        text: 'Your transaction has been verified and approved.',
        confirmButtonColor: '#16a34a',
      });
      pollingActive.value = false;
    } else {
      Swal.fire({
        icon: 'info',
        title: 'Payment Pending',
        text: `Current status is ${pStatus || 'PENDING'}. Please complete payment in your Bakong app.`,
        confirmButtonColor: '#16a34a',
      });
    }
  } catch (e: any) {
    Swal.fire({
      icon: 'error',
      title: 'Verification Failed',
      text: e.message || 'Error checking payment status.',
      confirmButtonColor: '#16a34a',
    });
  }
};

const handleModalClose = () => {
  showFigmaModal.value = false;
};

const handlePaymentSuccess = (data: any) => {
  Swal.fire({
    icon: 'success',
    title: 'Bakong Payment Approved',
    text: `Transaction ${data?.tranId || ''} approved successfully!`,
    confirmButtonColor: '#16a34a',
  });
};
</script>
