<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import QRCode from 'qrcode';
import khqrLogo from '../assets/KHQR_Logo.svg.png';
import {
  ChevronLeft,
  X,
  ChevronRight,
  ShieldCheck,
  Clock,
  Download,
  Lock,
  CheckCircle2,
  ShoppingBag,
  RefreshCw,
  CreditCard as CardIcon,
} from 'lucide-vue-next';
import { useAbaStore } from '../stores/useAbaStore';
import type { AbaPaymentMethod } from '../types/aba';

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    orderId?: string;
    amount?: number;
    storeName?: string;
    currency?: string;
  }>(),
  {
    modelValue: true,
    orderId: '',
    amount: 25.0,
    storeName: 'Tola Retail',
    currency: 'USD',
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'success', data: any): void;
  (e: 'payment-success', data: any): void;
  (e: 'close'): void;
}>();

const router = useRouter();
const abaStore = useAbaStore();

const qrImage = ref<string>('');
const isDownloading = ref<boolean>(false);

const khrEquivalent = computed(() =>
  Math.round(Number(abaStore.form.amount || 0) * 4100).toLocaleString('en-US')
);

const approvedTxId = computed(() =>
  abaStore.verifiedData?.data?.tranId ||
  abaStore.verifiedData?.tranId ||
  abaStore.verifiedData?.data?.tran_id ||
  abaStore.qrData?.tranId ||
  `BK-${Date.now().toString().slice(-6)}`
);

const approvedTimestamp = computed(() =>
  new Date().toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
);

// Card brand detection helper
const cardBrand = computed(() => {
  const num = abaStore.cardForm.cardNumber.replace(/\s+/g, '');
  if (/^4/.test(num)) return 'visa';
  if (/^5[1-5]/.test(num)) return 'mastercard';
  if (/^35/.test(num)) return 'jcb';
  return 'card';
});

const formatCardNumber = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const value = input.value.replace(/\D/g, '').substring(0, 16);
  const parts = value.match(/[\s\S]{1,4}/g) || [];
  abaStore.cardForm.cardNumber = parts.join(' ');
};

const formatExpiry = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const value = input.value.replace(/\D/g, '').substring(0, 4);
  if (value.length >= 3) {
    abaStore.cardForm.expiryDate = `${value.substring(0, 2)}/${value.substring(2)}`;
  } else {
    abaStore.cardForm.expiryDate = value;
  }
};

const formatCvv = (e: Event) => {
  const input = e.target as HTMLInputElement;
  abaStore.cardForm.cvv = input.value.replace(/\D/g, '').substring(0, 4);
};

// Generate QR code image
const generateQr = async (val: string) => {
  const payload =
    val ||
    `00020101021229300012khqr@tola010908879913495204599953038405404${Number(abaStore.form.amount || 0).toFixed(2)}5802KH5911Tola Retail6010Phnom Penh6304ABCD`;
  try {
    qrImage.value = await QRCode.toDataURL(payload, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#0f172a', light: '#FFFFFF' },
    });
  } catch (err) {
    console.error('Failed to generate QR code:', err);
  }
};

watch(
  () => [
    abaStore.qrData?.qr_string,
    abaStore.qrData?.qrString,
    abaStore.qrData?.qrImage,
    abaStore.qrData?.qr_image,
    (abaStore.qrData as any)?.data?.qr_string,
    (abaStore.qrData as any)?.data?.qrString,
    (abaStore.qrData as any)?.data?.qrImage,
    (abaStore.qrData as any)?.data?.qr_image,
  ],
  ([qrStr, qrStrCamel, directImg, directImgSnake, dqs, dqsCamel, dqi, dqiSnake]) => {
    const img = (directImg || directImgSnake || dqi || dqiSnake) as string | undefined;
    if (img && typeof img === 'string' && (img.startsWith('data:image') || img.startsWith('http'))) {
      qrImage.value = img;
      return;
    }
    const val = (qrStr || qrStrCamel || dqs || dqsCamel) as string | undefined;
    if (val) {
      generateQr(val);
    }
  },
  { immediate: true, deep: true }
);

watch(
  () => abaStore.step,
  (newStep) => {
    if (newStep === 'success') {
      emit('success', abaStore.verifiedData);
      emit('payment-success', abaStore.verifiedData);
    }
  }
);

const handleSelectMethod = async (method: AbaPaymentMethod) => {
  abaStore.selectPaymentMethod(method);
  const res = await abaStore.proceedToPayment();
  const directImg = res?.qrImage || res?.qr_image || res?.data?.qrImage || res?.data?.qr_image;
  const directStr = res?.qrString || res?.qr_string || res?.data?.qrString || res?.data?.qr_string;
  if (directImg && typeof directImg === 'string' && (directImg.startsWith('data:image') || directImg.startsWith('http'))) {
    qrImage.value = directImg;
  } else if (directStr) {
    await generateQr(directStr);
  } else if (!qrImage.value) {
    await generateQr('');
  }
};

const handleBack = () => {
  if (abaStore.step === 'payment') {
    abaStore.step = 'select';
  } else if (abaStore.step === 'success') {
    handleContinueShopping();
  } else {
    handleClose();
  }
};

const handleClose = async () => {
  if (abaStore.step === 'payment') {
    await abaStore.cancelCurrentPayment();
  }
  emit('update:modelValue', false);
  emit('close');
};

const downloadQr = () => {
  if (!qrImage.value) return;
  const link = document.createElement('a');
  link.href = qrImage.value;
  link.download = `Bakong-KHQR-${abaStore.form.orderId || 'payment'}.png`;
  link.click();
};

const downloadReceipt = () => {
  isDownloading.value = true;
  const content = [
    '========================================',
    `             ${props.storeName}`,
    '      OFFICIAL BAKONG KHQR RECEIPT',
    '========================================',
    `Status         : APPROVED`,
    `Transaction ID : ${approvedTxId.value}`,
    `Order ID       : ${abaStore.form.orderId || props.orderId}`,
    `Date & Time    : ${approvedTimestamp.value}`,
    `Payment Method : ${abaStore.selectedMethod === 'khqr' ? 'Bakong KHQR' : abaStore.selectedMethod.toUpperCase()}`,
    `Total Amount   : $${Number(abaStore.form.amount).toFixed(2)} ${props.currency} (${khrEquivalent.value} KHR)`,
    '========================================',
  ].join('\n');
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bakong-Approved-${approvedTxId.value}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  setTimeout(() => {
    isDownloading.value = false;
  }, 600);
};

const handleContinueShopping = () => {
  abaStore.reset();
  emit('update:modelValue', false);
  emit('close');
  router.push('/inventory');
};

onMounted(() => {
  const effectiveOrderId = props.orderId || (crypto.randomUUID ? crypto.randomUUID() : 'c3b33e21-507c-4735-9f5b-11c750b7194f');
  abaStore.initOrder(effectiveOrderId, props.amount || 25.0);
});

onUnmounted(() => {
  abaStore.stopPolling();
});
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-sm transition-all overflow-y-auto font-['Inter','Kantumruy_Pro',sans-serif] text-base">
    <div
      class="relative w-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col my-auto transition-all"
      :class="abaStore.step === 'payment' && (abaStore.selectedMethod === 'khqr' || abaStore.selectedMethod === 'abapay') ? 'max-w-[760px]' : 'max-w-[460px] min-h-[580px]'"
    >

      <!-- TOP OFFICIAL BAKONG CHECKOUT BAR (hidden on Screen 2 where red KHQR header takes over) -->
      <div
        v-if="!(abaStore.step === 'payment' && (abaStore.selectedMethod === 'khqr' || abaStore.selectedMethod === 'abapay'))"
        class="py-3 px-5 bg-green-600 flex items-center justify-between text-white border-b border-green-700"
      >
        <div class="flex items-center gap-2">
          <ShieldCheck class="w-5 h-5" />
          <span class="text-base font-bold tracking-wide">Official Bakong Checkout</span>
        </div>
        <span class="text-base font-bold text-green-100">KHQR</span>
      </div>

      <!-- MERCHANT HEADER -->
      <header class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-white sticky top-0 z-20">
        <button
          type="button"
          @click="handleBack"
          class="w-10 h-10 flex items-center justify-center rounded-full hover:bg-green-50 text-slate-700 transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft class="w-5 h-5" />
        </button>

        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600">
            <ShoppingBag class="w-4 h-4" />
          </div>
          <span class="font-bold text-slate-900 text-base">{{ storeName }}</span>
        </div>

        <button
          type="button"
          @click="handleClose"
          class="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 transition cursor-pointer"
          aria-label="Close"
        >
          <X class="w-5 h-5" />
        </button>
      </header>

      <!-- ERROR MESSAGE BANNER -->
      <div v-if="abaStore.errorMessage" class="mx-4 mt-3 p-3 bg-red-50 border border-red-200 text-red-700 text-base rounded-xl flex items-center gap-2">
        <span class="font-bold">Error:</span> {{ abaStore.errorMessage }}
      </div>

      <!-- SCREEN 1: CHOOSE PAYMENT METHOD -->
      <div v-if="abaStore.step === 'select'" class="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div class="bg-green-50/70 rounded-2xl p-4 border border-green-200 mb-5">
            <p class="text-base font-semibold text-slate-600">Total Amount</p>
            <div class="flex items-baseline justify-between mt-1 gap-2">
              <span class="text-3xl font-extrabold text-green-600 tabular-nums">
                ${{ Number(abaStore.form.amount).toFixed(2) }}
                <span class="text-base font-semibold text-slate-600">{{ currency }}</span>
              </span>
              <span class="text-base font-mono text-slate-600">#{{ (abaStore.form.orderId || '').substring(0, 8) }}</span>
            </div>
          </div>

          <h2 class="text-base font-bold text-slate-700 mb-3 px-1">Select Payment Method</h2>

          <div class="space-y-3">
            <!-- OPTION 1: BAKONG KHQR -->
            <button
              type="button"
              @click="handleSelectMethod('khqr')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-green-600 hover:bg-green-50/40 bg-white shadow-xs transition-all group text-left cursor-pointer"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-12 h-12 rounded-xl bg-[#E1251B] flex items-center justify-center p-2 shadow-xs shrink-0">
                  <img :src="khqrLogo" alt="KHQR" class="w-full h-full object-contain filter brightness-0 invert" />
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 text-base group-hover:text-green-600 transition-colors">Bakong KHQR</h3>
                  <p class="text-base text-slate-600">Scan with Bakong or any member bank app</p>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-green-600" />
            </button>

            <!-- OPTION 2: ABA PAY -->
            <button
              type="button"
              @click="handleSelectMethod('abapay')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-green-600 hover:bg-green-50/40 bg-white shadow-xs transition-all group text-left cursor-pointer"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-12 h-12 rounded-xl bg-green-600 flex items-center justify-center text-white font-black text-base shrink-0">
                  ABA
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 text-base group-hover:text-green-600 transition-colors">ABA PAY</h3>
                  <p class="text-base text-slate-600">Instant payment via ABA Mobile</p>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-green-600" />
            </button>

            <!-- OPTION 3: Credit / Debit Card -->
            <button
              type="button"
              @click="handleSelectMethod('cards')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-green-600 hover:bg-green-50/40 bg-white shadow-xs transition-all group text-left cursor-pointer"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-white shrink-0">
                  <CardIcon class="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 text-base group-hover:text-green-600 transition-colors">Credit / Debit Card</h3>
                  <p class="text-base text-slate-600">VISA · Mastercard · JCB</p>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-green-600" />
            </button>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-slate-600 text-base">
          <ShieldCheck class="w-5 h-5 text-green-600 shrink-0" />
          <span>National Bank of Cambodia · KHQR Standard</span>
        </div>
      </div>

      <!-- SCREEN 2: OFFICIAL BANK-STYLE 2-COLUMN BAKONG PAYMENT -->
      <div v-else-if="abaStore.step === 'payment' && (abaStore.selectedMethod === 'khqr' || abaStore.selectedMethod === 'abapay')" class="flex-1 flex flex-col bg-white">
        <!-- RED OFFICIAL KHQR HEADER -->
        <div class="bg-[#DC2626] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div class="min-w-0">
            <h2 class="text-lg font-bold tracking-tight">
              {{ abaStore.selectedMethod === 'khqr' ? 'KHQR · Bakong Payment' : 'KHQR · ABA PayWay' }}
            </h2>
            <p class="text-base font-mono text-red-100 truncate mt-0.5">
              {{ (abaStore.form.orderId || 'ORD-STORE').slice(0, 14).toUpperCase() }} · {{ (abaStore.qrData?.tranId || 'PAY-KHQR').toUpperCase() }}
            </p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-base text-red-100 leading-tight">Amount Due</p>
            <p class="text-xl font-extrabold font-mono tabular-nums leading-tight mt-0.5">
              ${{ Number(abaStore.form.amount).toFixed(2) }} · {{ khrEquivalent }} ៛
            </p>
          </div>
        </div>

        <!-- TWO-COLUMN BODY -->
        <div class="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-[290px_1fr] gap-7 items-center">
          <!-- LEFT FRAMED QR CARD -->
          <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col items-center text-center">
            <p class="text-lg font-bold text-slate-900 mb-3 truncate max-w-full">{{ storeName }}</p>

            <div class="w-[216px] h-[216px] rounded-xl border border-slate-200 p-2.5 bg-white shadow-2xs flex items-center justify-center">
              <img v-if="qrImage" :src="qrImage" alt="Official Bakong KHQR Code" class="w-full h-full object-contain" />
              <div v-else class="flex flex-col items-center justify-center gap-2">
                <RefreshCw class="w-8 h-8 text-green-600 animate-spin" />
                <span class="text-base text-slate-500">Generating KHQR...</span>
              </div>
            </div>

            <p class="mt-4 font-mono text-base text-slate-600 leading-snug break-all">
              nam_tola1@bkrt · MD5: {{ (abaStore.qrData?.tranId || 'a08437d56051').toLowerCase().slice(0, 12) }}...
            </p>

            <div class="mt-3 flex items-center justify-center gap-1.5 text-base font-semibold text-red-600 tabular-nums">
              <Clock class="w-4 h-4 shrink-0" />
              <span>Expires in {{ abaStore.formattedCountdown }}</span>
            </div>
          </div>

          <!-- RIGHT INSTRUCTIONS & VERIFICATION -->
          <div class="flex flex-col">
            <h3 class="text-lg font-bold text-slate-900 mb-3">
              How to Pay with Bakong KHQR
            </h3>

            <ol class="space-y-2.5 text-base text-slate-700 leading-relaxed list-decimal list-inside">
              <li>Open your Cambodian banking app (Bakong, ABA, ACLEDA, Wing, Sathapana, or Canadia).</li>
              <li>Select KHQR Scan and scan the generated QR code.</li>
              <li>Confirm merchant <strong class="text-slate-900">{{ storeName }}</strong> and exact amount, then authorize payment.</li>
              <li>Click "Verify Payment Status" below to run server-side NBC Bakong API settlement verification.</li>
            </ol>

            <button
              type="button"
              @click="abaStore.verifyNow"
              :disabled="abaStore.verifying"
              class="mt-5 w-full py-3.5 px-5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-base font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw :class="['w-5 h-5', abaStore.verifying ? 'animate-spin' : '']" />
              <span>{{ abaStore.verifying ? 'Verifying Payment...' : 'Verify Payment Status' }}</span>
            </button>

            <div class="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-base">
              <button
                type="button"
                @click="handleClose"
                class="text-red-600 hover:text-red-700 font-semibold transition cursor-pointer"
              >
                Cancel Payment
              </button>

              <div class="flex items-center gap-4">
                <button
                  type="button"
                  @click="downloadQr"
                  class="underline text-slate-700 hover:text-green-600 font-medium transition cursor-pointer"
                >
                  Save QR
                </button>
                <button
                  type="button"
                  @click="router.push('/orders'); handleClose()"
                  class="underline text-slate-700 hover:text-green-600 font-medium transition cursor-pointer"
                >
                  Order Tracking Timeline
                </button>
              </div>
            </div>

            <div class="mt-4 pt-4 border-t border-slate-200 flex items-start gap-2.5 text-base text-slate-600 leading-snug">
              <ShieldCheck class="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
              <span>Zero client-side trust: payment status updates strictly via server-side NBC Bakong API verification.</span>
            </div>
          </div>
        </div>
      </div>

      <!-- SCREEN 2C: PAY VIA CREDIT / DEBIT CARD -->
      <div v-else-if="abaStore.step === 'payment' && abaStore.selectedMethod === 'cards'" class="flex-1 flex flex-col justify-between p-5 bg-white">
        <div>
          <div class="relative w-full h-44 rounded-2xl bg-gradient-to-tr from-slate-900 via-slate-800 to-green-950 p-5 text-white shadow-xl overflow-hidden mb-5 border border-slate-700">
            <div class="flex items-center justify-between">
              <span class="text-base font-semibold text-slate-300">Credit / Debit Card</span>
              <span v-if="cardBrand === 'visa'" class="font-black text-base italic text-blue-300">VISA</span>
              <span v-else-if="cardBrand === 'mastercard'" class="font-black text-base text-red-300">Mastercard</span>
              <span v-else-if="cardBrand === 'jcb'" class="font-black text-base text-green-300">JCB</span>
              <CardIcon v-else class="w-5 h-5 text-green-400" />
            </div>

            <div class="mt-5 font-mono text-xl tracking-wider text-slate-100">
              {{ abaStore.cardForm.cardNumber || '•••• •••• •••• ••••' }}
            </div>

            <div class="mt-4 flex items-center justify-between text-base">
              <div>
                <p class="text-base text-slate-400">Cardholder</p>
                <p class="font-semibold uppercase">{{ abaStore.cardForm.cardHolder || 'FULL NAME' }}</p>
              </div>
              <div>
                <p class="text-base text-slate-400">Expires</p>
                <p class="font-semibold font-mono">{{ abaStore.cardForm.expiryDate || 'MM/YY' }}</p>
              </div>
            </div>
          </div>

          <form @submit.prevent="abaStore.submitCardPayment" class="space-y-4">
            <div>
              <label class="block text-base font-bold text-slate-700 mb-1.5">Card Number</label>
              <input
                type="text"
                :value="abaStore.cardForm.cardNumber"
                @input="formatCardNumber"
                placeholder="0000 0000 0000 0000"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-base font-mono text-slate-900 transition"
                maxlength="19"
                required
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-base font-bold text-slate-700 mb-1.5">Expiration</label>
                <input
                  type="text"
                  :value="abaStore.cardForm.expiryDate"
                  @input="formatExpiry"
                  placeholder="MM/YY"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-base font-mono text-slate-900 transition"
                  maxlength="5"
                  required
                />
              </div>
              <div>
                <label class="block text-base font-bold text-slate-700 mb-1.5">CVV / CVC</label>
                <input
                  type="password"
                  :value="abaStore.cardForm.cvv"
                  @input="formatCvv"
                  placeholder="•••"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-base font-mono text-slate-900 transition"
                  maxlength="4"
                  required
                />
              </div>
            </div>

            <div>
              <label class="block text-base font-bold text-slate-700 mb-1.5">Cardholder Name</label>
              <input
                type="text"
                v-model="abaStore.cardForm.cardHolder"
                placeholder="e.g. DARA SOK"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-base uppercase text-slate-900 transition"
                required
              />
            </div>
          </form>
        </div>

        <div class="mt-6 pt-3 border-t border-slate-100">
          <button
            type="button"
            @click="abaStore.submitCardPayment"
            :disabled="abaStore.loading"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-green-600/20 transition cursor-pointer"
          >
            <Lock class="w-5 h-5" />
            <span>Pay ${{ Number(abaStore.form.amount).toFixed(2) }} {{ currency }}</span>
          </button>
        </div>
      </div>

      <!-- SCREEN 3: OFFICIAL BAKONG PAYMENT APPROVED -->
      <div v-else-if="abaStore.step === 'success'" class="flex-1 flex flex-col justify-between p-6 bg-white">
        <div class="text-center pt-2">
          <div class="w-20 h-20 mx-auto mb-4 rounded-full bg-green-600 text-white flex items-center justify-center shadow-lg shadow-green-600/25">
            <CheckCircle2 class="w-11 h-11" />
          </div>

          <h2 class="text-2xl font-bold text-slate-900">Bakong Payment Approved</h2>
          <p class="text-base text-slate-600 mt-1">
            Verified via {{ abaStore.selectedMethod === 'khqr' ? 'Bakong KHQR' : 'ABA KHQR' }}
          </p>

          <p class="mt-4 text-3xl font-extrabold text-green-600 tabular-nums">
            ${{ Number(abaStore.form.amount).toFixed(2) }}
            <span class="text-lg font-semibold text-slate-500">{{ currency }}</span>
          </p>
          <p class="text-base text-slate-500 tabular-nums">≈ {{ khrEquivalent }} ៛</p>

          <!-- Official Receipt Details -->
          <dl class="mt-6 bg-slate-50 rounded-2xl border border-slate-200 divide-y divide-slate-200 text-left text-base">
            <div class="px-4 py-3 flex items-center justify-between gap-2">
              <dt class="text-slate-600">Status</dt>
              <dd class="font-bold text-green-600 flex items-center gap-1.5">
                <CheckCircle2 class="w-5 h-5" />
                <span>Approved</span>
              </dd>
            </div>
            <div class="px-4 py-3 flex items-center justify-between gap-2">
              <dt class="text-slate-600">Payment Method</dt>
              <dd class="font-bold text-slate-900">
                {{ abaStore.selectedMethod === 'khqr' ? 'Bakong KHQR' : abaStore.selectedMethod === 'abapay' ? 'ABA PAY' : abaStore.selectedMethod }}
              </dd>
            </div>
            <div class="px-4 py-3 flex items-center justify-between gap-2">
              <dt class="text-slate-600">Merchant</dt>
              <dd class="font-semibold text-slate-900">{{ storeName }}</dd>
            </div>
            <div class="px-4 py-3 flex items-center justify-between gap-2">
              <dt class="text-slate-600">Reference ID</dt>
              <dd class="font-mono font-semibold text-slate-900">{{ approvedTxId }}</dd>
            </div>
            <div class="px-4 py-3 flex items-center justify-between gap-2">
              <dt class="text-slate-600">Date &amp; Time</dt>
              <dd class="text-slate-800 text-right">{{ approvedTimestamp }}</dd>
            </div>
          </dl>
        </div>

        <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            @click="downloadReceipt"
            :disabled="isDownloading"
            class="w-full py-3.5 px-4 rounded-xl border border-green-600/30 bg-white hover:bg-green-50 text-green-600 font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Download class="w-5 h-5" />
            <span>{{ isDownloading ? 'Saving...' : 'Save Receipt' }}</span>
          </button>

          <button
            type="button"
            @click="handleContinueShopping"
            class="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md shadow-green-600/20 transition cursor-pointer"
          >
            <span>Done</span>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.khqr-corner-notch {
  position: absolute;
  right: 0;
  bottom: -20px;
  width: 40px;
  height: 20px;
  background: #E1251B;
  clip-path: polygon(100% 0, 0 0, 100% 100%);
}
</style>
