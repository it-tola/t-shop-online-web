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
  Share2,
  Lock,
  CheckCircle2,
  ShoppingBag,
  ExternalLink,
  Smartphone,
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
    storeName: 'Shopping Store',
    currency: 'USD',
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'success', data: any): void;
  (e: 'close'): void;
}>();

const router = useRouter();
const abaStore = useAbaStore();

const qrImage = ref<string>('');
const isDownloading = ref<boolean>(false);
const pinInput = ref<string>('');
const selectedAccount = ref<string>('001 234 567 (USD)');

// Card brand detection helper
const cardBrand = computed(() => {
  const num = abaStore.cardForm.cardNumber.replace(/\s+/g, '');
  if (/^4/.test(num)) return 'visa';
  if (/^5[1-5]/.test(num)) return 'mastercard';
  if (/^35/.test(num)) return 'jcb';
  return 'card';
});

// Format card number with spaces every 4 digits
const formatCardNumber = (e: Event) => {
  const input = e.target as HTMLInputElement;
  let value = input.value.replace(/\D/g, '').substring(0, 16);
  const parts = value.match(/[\s\S]{1,4}/g) || [];
  abaStore.cardForm.cardNumber = parts.join(' ');
};

// Format MM/YY
const formatExpiry = (e: Event) => {
  const input = e.target as HTMLInputElement;
  let value = input.value.replace(/\D/g, '').substring(0, 4);
  if (value.length >= 3) {
    abaStore.cardForm.expiryDate = `${value.substring(0, 2)}/${value.substring(2)}`;
  } else {
    abaStore.cardForm.expiryDate = value;
  }
};

// Format CVV
const formatCvv = (e: Event) => {
  const input = e.target as HTMLInputElement;
  abaStore.cardForm.cvv = input.value.replace(/\D/g, '').substring(0, 4);
};

// Generate QR code image
const generateQr = async (val: string) => {
  if (!val) {
    // Generate fallback mock QR for preview/testing
    const mockString = `KHQR:${abaStore.form.orderId}:${abaStore.form.amount}:${Date.now()}`;
    qrImage.value = await QRCode.toDataURL(mockString, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#00253A', light: '#FFFFFF' },
    });
    return;
  }
  try {
    qrImage.value = await QRCode.toDataURL(val, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#00253A', light: '#FFFFFF' },
    });
  } catch (err) {
    console.error('Failed to generate QR code:', err);
  }
};

// Watch for QR string change
watch(
  () => abaStore.qrData?.qr_string,
  (newVal) => {
    generateQr(newVal || '');
  },
  { immediate: true }
);

// Watch for payment completion
watch(
  () => abaStore.step,
  (newStep) => {
    if (newStep === 'success') {
      emit('success', abaStore.verifiedData);
    }
  }
);

// Method selection
const handleSelectMethod = async (method: AbaPaymentMethod) => {
  abaStore.selectPaymentMethod(method);
  try {
    await abaStore.proceedToPayment();
    if (!abaStore.qrData?.qr_string) {
      await generateQr('');
    }
  } catch (err) {
    console.warn('Proceed to payment generated fallback for display:', err);
    // If backend returns error in dev mode, we still allow viewing Figma preview
    if (!qrImage.value) {
      await generateQr('');
    }
  }
};

// Back action
const handleBack = () => {
  if (abaStore.step === 'payment') {
    abaStore.step = 'select';
  } else if (abaStore.step === 'success') {
    handleContinueShopping();
  } else {
    handleClose();
  }
};

// Close modal & cancel payment
const handleClose = async () => {
  if (abaStore.step === 'payment') {
    await abaStore.cancelCurrentPayment();
  }
  emit('update:modelValue', false);
  emit('close');
};

// Add PIN digit (ABA flow simulation)
const enterPin = (digit: string) => {
  if (pinInput.value.length < 4) {
    pinInput.value += digit;
    if (pinInput.value.length === 4) {
      setTimeout(() => {
        abaStore.verifyNow();
      }, 500);
    }
  }
};

const backspacePin = () => {
  pinInput.value = pinInput.value.slice(0, -1);
};

// Download QR Image
const downloadQr = () => {
  if (!qrImage.value) return;
  const link = document.createElement('a');
  link.href = qrImage.value;
  link.download = `KHQR-${abaStore.form.orderId || 'payment'}.png`;
  link.click();
};

// Download Customer Receipt
const downloadReceipt = () => {
  isDownloading.value = true;
  const content = `
========================================
             ${props.storeName}
        PAYMENT RECEIPT (ABA PayWay)
========================================
Transaction ID : ${abaStore.verifiedData?.data?.tran_id || abaStore.qrData?.tranId || 'TLK-' + Date.now()}
Order ID       : ${abaStore.form.orderId || props.orderId}
Date & Time    : ${new Date().toLocaleString()}
Payment Method : ${abaStore.selectedMethod.toUpperCase()}
Total Amount   : $${Number(abaStore.form.amount).toFixed(2)} ${props.currency}
Status         : COMPLETED / PAID
========================================
    Thank you for your purchase!
`;
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Receipt-${abaStore.form.orderId || 'store'}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  setTimeout(() => {
    isDownloading.value = false;
  }, 1000);
};

// Continue shopping navigation
const handleContinueShopping = () => {
  abaStore.reset();
  emit('update:modelValue', false);
  emit('close');
  router.push('/dashboard/defaultpageuser');
};

// Initialize order details
onMounted(() => {
  const effectiveOrderId = props.orderId || (crypto.randomUUID ? crypto.randomUUID() : 'c3b33e21-507c-4735-9f5b-11c750b7194f');
  abaStore.initOrder(effectiveOrderId, props.amount || 25.0);
});

onUnmounted(() => {
  abaStore.stopPolling();
});
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-sm transition-all overflow-y-auto">
    <!-- Card Frame (Strictly matching Figma 2.11 Guidelines) -->
    <div class="relative w-full max-w-[420px] bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 flex flex-col min-h-[580px] my-auto">
      
      <!-- TOP APP BAR -->
      <header class="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white sticky top-0 z-20">
        <button
          type="button"
          @click="handleBack"
          class="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-700 transition active:scale-95"
          aria-label="Back"
        >
          <ChevronLeft class="w-5 h-5" />
        </button>

        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600">
            <ShoppingBag class="w-4 h-4" />
          </div>
          <span class="font-semibold text-slate-900 text-base tracking-tight">{{ storeName }}</span>
        </div>

        <button
          type="button"
          @click="handleClose"
          class="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 transition active:scale-95"
          aria-label="Close"
        >
          <X class="w-5 h-5" />
        </button>
      </header>

      <!-- ERROR MESSAGE BANNER -->
      <div v-if="abaStore.errorMessage" class="mx-4 mt-3 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
        <span class="font-bold">Error:</span> {{ abaStore.errorMessage }}
      </div>

      <!-- ======================================================== -->
      <!-- SCREEN 1: CHOOSE PAYMENT METHOD (Figma Home Screen)       -->
      <!-- ======================================================== -->
      <div v-if="abaStore.step === 'select'" class="p-5 flex-1 flex flex-col justify-between">
        <div>
          <!-- Order Summary Header -->
          <div class="bg-gradient-to-br from-slate-50 to-slate-100/80 rounded-2xl p-4 border border-slate-200/60 mb-5">
            <p class="text-xs uppercase font-medium text-slate-500 tracking-wider">Total Amount</p>
            <div class="flex items-baseline justify-between mt-1">
              <span class="text-2xl font-black text-slate-900">${{ Number(abaStore.form.amount).toFixed(2) }} <span class="text-sm font-semibold text-slate-500">{{ currency }}</span></span>
              <span class="text-xs font-mono px-2 py-0.5 bg-slate-200 text-slate-700 rounded-md">Order #{{ (abaStore.form.orderId || '').substring(0, 8) }}</span>
            </div>
          </div>

          <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3 px-1">Choose payment method</h2>

          <!-- Payment Options List -->
          <div class="space-y-3">
            
            <!-- OPTION 1: ABA PAY -->
            <button
              type="button"
              @click="handleSelectMethod('abapay')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 hover:border-[#005477] hover:bg-sky-50/40 bg-white shadow-sm transition-all duration-200 group active:scale-[0.99] text-left"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-11 h-11 rounded-xl bg-[#005477] flex items-center justify-center text-white font-black text-sm tracking-tighter shadow-sm flex-shrink-0">
                  ABA
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 text-sm group-hover:text-[#005477] transition-colors">ABA PAY</h3>
                  <p class="text-xs text-slate-500">Instant payment via ABA Mobile</p>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-[#005477] transition-transform group-hover:translate-x-0.5" />
            </button>

            <!-- OPTION 2: ABA KHQR -->
            <button
              type="button"
              @click="handleSelectMethod('khqr')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 hover:border-[#E1251B] hover:bg-red-50/40 bg-white shadow-sm transition-all duration-200 group active:scale-[0.99] text-left"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-11 h-11 rounded-xl bg-[#E1251B] flex items-center justify-center p-2 shadow-sm flex-shrink-0">
                  <img :src="khqrLogo" alt="KHQR" class="w-full h-full object-contain filter brightness-0 invert" />
                </div>
                <div>
                  <div class="flex items-center gap-1.5">
                    <h3 class="font-bold text-slate-900 text-sm group-hover:text-[#E1251B] transition-colors">ABA KHQR</h3>
                    <span class="px-1.5 py-0.2 bg-red-100 text-red-700 text-[10px] font-bold rounded">Universal</span>
                  </div>
                  <p class="text-xs text-slate-500">Scan to pay with any banking app</p>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-[#E1251B] transition-transform group-hover:translate-x-0.5" />
            </button>

            <!-- OPTION 3: Credit / Debit Card -->
            <button
              type="button"
              @click="handleSelectMethod('cards')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 hover:border-indigo-600 hover:bg-indigo-50/40 bg-white shadow-sm transition-all duration-200 group active:scale-[0.99] text-left"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-sm flex-shrink-0">
                  <CardIcon class="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <h3 class="font-bold text-slate-900 text-sm group-hover:text-indigo-600 transition-colors">Credit / Debit Card</h3>
                  </div>
                  <div class="flex items-center gap-1.5 mt-0.5">
                    <span class="text-[10px] font-bold text-blue-600 bg-blue-50 px-1 rounded">VISA</span>
                    <span class="text-[10px] font-bold text-red-500 bg-red-50 px-1 rounded">MC</span>
                    <span class="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1 rounded">JCB</span>
                    <span class="text-[10px] text-slate-400">• Instant Pay</span>
                  </div>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-indigo-600 transition-transform group-hover:translate-x-0.5" />
            </button>

            <!-- OPTION 4: Alipay -->
            <button
              type="button"
              @click="handleSelectMethod('alipay')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 hover:border-[#1677FF] hover:bg-blue-50/40 bg-white shadow-sm transition-all duration-200 group active:scale-[0.99] text-left"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-11 h-11 rounded-xl bg-[#1677FF] flex items-center justify-center text-white font-bold text-base shadow-sm flex-shrink-0">
                  支
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 text-sm group-hover:text-[#1677FF] transition-colors">Alipay</h3>
                  <p class="text-xs text-slate-500">Scan to pay with Alipay app</p>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-[#1677FF] transition-transform group-hover:translate-x-0.5" />
            </button>

            <!-- OPTION 5: WeChat Pay -->
            <button
              type="button"
              @click="handleSelectMethod('wechat')"
              :disabled="abaStore.loading"
              class="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 hover:border-[#07C160] hover:bg-emerald-50/40 bg-white shadow-sm transition-all duration-200 group active:scale-[0.99] text-left"
            >
              <div class="flex items-center gap-3.5">
                <div class="w-11 h-11 rounded-xl bg-[#07C160] flex items-center justify-center text-white shadow-sm flex-shrink-0">
                  <svg class="w-6 h-6 fill-current" viewBox="0 0 24 24">
                    <path d="M8.5 4.5C4.91 4.5 2 7.03 2 10.15c0 1.76.94 3.32 2.42 4.35l-.62 1.86 2.19-1.1c.78.23 1.62.36 2.51.36.21 0 .42 0 .62-.02-.2-.51-.32-1.06-.32-1.64 0-2.84 2.68-5.15 6-5.15.17 0 .34.01.51.02C14.7 6.07 11.83 4.5 8.5 4.5zm-2 3.82c.46 0 .83.37.83.83s-.37.83-.83.83-.83-.37-.83-.83.37-.83.83-.83zm4 0c.46 0 .83.37.83.83s-.37.83-.83.83-.83-.37-.83-.83.37-.83.83-.83zm4.75 3.33c-3.17 0-5.75 2.17-5.75 4.85 0 2.68 2.58 4.85 5.75 4.85.74 0 1.45-.12 2.1-.33l1.83.92-.52-1.55c1.23-.86 2.01-2.16 2.01-3.61 0-2.68-2.58-4.85-5.75-4.85zm-1.83 3.34c.38 0 .69.31.69.69s-.31.69-.69.69-.69-.31-.69-.69.31-.69.69-.69zm3.67 0c.38 0 .69.31.69.69s-.31.69-.69.69-.69-.31-.69-.69.31-.69.69-.69z"/>
                  </svg>
                </div>
                <div>
                  <h3 class="font-bold text-slate-900 text-sm group-hover:text-[#07C160] transition-colors">WeChat Pay</h3>
                  <p class="text-xs text-slate-500">Scan to pay with WeChat app</p>
                </div>
              </div>
              <ChevronRight class="w-5 h-5 text-slate-400 group-hover:text-[#07C160] transition-transform group-hover:translate-x-0.5" />
            </button>

          </div>
        </div>

        <!-- Trust Badges Footer -->
        <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-slate-400 text-xs">
          <ShieldCheck class="w-4 h-4 text-emerald-600" />
          <span>Secured by ABA PayWay & National Bank of Cambodia</span>
        </div>
      </div>

      <!-- ======================================================== -->
      <!-- SCREEN 2A: PAY VIA ABA PAY (Figma Flow 1)               -->
      <!-- ======================================================== -->
      <div v-else-if="abaStore.step === 'payment' && abaStore.selectedMethod === 'abapay'" class="flex-1 flex flex-col justify-between bg-gradient-to-b from-[#003147] to-[#001f2e] text-white p-5">
        <div>
          <!-- Header -->
          <div class="flex items-center justify-between mb-6">
            <div class="w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center text-white font-black text-sm">
              ABA
            </div>
            <div class="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs">
              <Clock class="w-3.5 h-3.5 text-amber-400" />
              <span>{{ abaStore.formattedCountdown }}</span>
            </div>
          </div>

          <div class="text-center my-4">
            <p class="text-xs uppercase tracking-widest text-sky-200/70 font-semibold">{{ storeName }}</p>
            <h2 class="text-3xl font-black mt-1 text-white tracking-tight">${{ Number(abaStore.form.amount).toFixed(2) }} <span class="text-sm font-medium text-sky-300">USD</span></h2>
          </div>

          <!-- Account Selector / PIN pad -->
          <div class="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/10 mt-6">
            <p class="text-xs uppercase text-sky-200/80 mb-2 font-medium">Select ABA Account</p>
            <select v-model="selectedAccount" class="w-full bg-[#00253A] border border-white/20 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400">
              <option value="001 234 567 (USD)">001 234 567 | Savings (USD) - $2,450.00</option>
              <option value="002 987 654 (USD)">002 987 654 | Current (USD) - $1,120.00</option>
            </select>

            <!-- PIN Code Simulation Box -->
            <div class="mt-4 pt-3 border-t border-white/10">
              <p class="text-xs text-sky-200/80 mb-2 font-medium text-center">Enter 4-Digit ABA PIN</p>
              <div class="flex justify-center gap-3 my-2">
                <div v-for="i in 4" :key="i" class="w-4 h-4 rounded-full border-2 border-sky-400 flex items-center justify-center">
                  <div v-if="pinInput.length >= i" class="w-2.5 h-2.5 rounded-full bg-white"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Keypad Simulation -->
          <div class="grid grid-cols-3 gap-2 mt-4 max-w-[280px] mx-auto">
            <button
              v-for="digit in ['1','2','3','4','5','6','7','8','9']"
              :key="digit"
              @click="enterPin(digit)"
              type="button"
              class="h-11 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 font-bold text-base transition flex items-center justify-center"
            >
              {{ digit }}
            </button>
            <button
              @click="abaStore.cancelCurrentPayment"
              type="button"
              class="h-11 rounded-xl bg-white/5 text-xs text-slate-300 hover:bg-white/10 active:scale-95 transition flex items-center justify-center font-medium"
            >
              Cancel
            </button>
            <button
              @click="enterPin('0')"
              type="button"
              class="h-11 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 font-bold text-base transition flex items-center justify-center"
            >
              0
            </button>
            <button
              @click="backspacePin"
              type="button"
              class="h-11 rounded-xl bg-white/5 hover:bg-white/10 active:scale-95 transition flex items-center justify-center"
            >
              ⌫
            </button>
          </div>
        </div>

        <!-- Deeplink Action Button -->
        <div class="mt-4 space-y-2">
          <a
            v-if="abaStore.qrData?.abapay_deeplink"
            :href="abaStore.qrData.abapay_deeplink"
            target="_blank"
            class="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-98"
          >
            <Smartphone class="w-4 h-4" />
            <span>Open in ABA Mobile App</span>
          </a>

          <button
            type="button"
            @click="abaStore.verifyNow"
            :disabled="abaStore.verifying"
            class="w-full py-3 px-4 rounded-xl bg-[#007399] hover:bg-[#0088b3] text-white font-bold text-sm flex items-center justify-center gap-2 transition active:scale-98"
          >
            <RefreshCw :class="['w-4 h-4', abaStore.verifying ? 'animate-spin' : '']" />
            <span>{{ abaStore.verifying ? 'Verifying payment...' : 'Confirm & Pay Now' }}</span>
          </button>
        </div>
      </div>

      <!-- ======================================================== -->
      <!-- SCREEN 2B: PAY VIA ABA KHQR (Figma Flow 2)              -->
      <!-- ======================================================== -->
      <div v-else-if="abaStore.step === 'payment' && abaStore.selectedMethod === 'khqr'" class="flex-1 flex flex-col justify-between p-0 bg-white">
        <div>
          <!-- RED KHQR TOP BANNER -->
          <div class="bg-[#E1251B] text-white px-5 py-3 flex items-center justify-between shadow-sm">
            <div class="flex items-center gap-2">
              <img :src="khqrLogo" alt="KHQR" class="h-6 w-auto object-contain filter brightness-0 invert" />
              <span class="font-bold text-sm tracking-wide">KHQR</span>
            </div>
            <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-xs font-semibold">
              <Clock class="w-3.5 h-3.5" />
              <span>{{ abaStore.formattedCountdown }}</span>
            </div>
          </div>

          <div class="p-5">
            <!-- Merchant Details -->
            <div class="text-center mb-4">
              <p class="text-xs uppercase font-bold text-slate-400 tracking-wider">Merchant</p>
              <h3 class="text-base font-bold text-slate-800">{{ storeName }}</h3>
              <div class="mt-1 text-2xl font-black text-slate-900">${{ Number(abaStore.form.amount).toFixed(2) }} <span class="text-sm font-semibold text-slate-500">USD</span></div>
            </div>

            <!-- QR Code Canvas with Centered KHQR Emblem -->
            <div class="relative w-[240px] h-[240px] mx-auto p-3 bg-white rounded-2xl border-2 border-slate-100 shadow-lg flex items-center justify-center">
              <img v-if="qrImage" :src="qrImage" alt="KHQR Code" class="w-full h-full object-contain" />
              <div v-else class="flex flex-col items-center justify-center gap-2">
                <RefreshCw class="w-8 h-8 text-red-500 animate-spin" />
                <span class="text-xs text-slate-400">Generating KHQR...</span>
              </div>

              <!-- Center USD badge -->
              <div v-if="qrImage" class="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div class="w-10 h-10 rounded-full bg-red-600 border-2 border-white shadow-md flex items-center justify-center text-white font-black text-xs">
                  $
                </div>
              </div>
            </div>

            <p class="text-center text-xs text-slate-500 mt-3 font-medium">
              Scan with any mobile banking app (ABA, Wing, ACLEDA, Bakong)
            </p>

            <!-- Status Indicator -->
            <div class="mt-3 flex items-center justify-center gap-2 py-1.5 px-3 rounded-full bg-slate-50 border border-slate-200/60 max-w-fit mx-auto text-xs text-slate-600">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Waiting for payment...</span>
            </div>
          </div>
        </div>

        <!-- Footer Actions -->
        <div class="p-5 pt-0 border-t border-slate-100 bg-slate-50/50">
          <div class="flex items-center justify-between text-xs text-slate-400 py-2.5">
            <span>Powered by <strong class="text-slate-600">ABA PayWay</strong></span>
            <span>Order #{{ (abaStore.form.orderId || '').substring(0, 8) }}</span>
          </div>

          <div class="grid grid-cols-2 gap-2 mt-1">
            <button
              type="button"
              @click="downloadQr"
              class="py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
            >
              <Download class="w-3.5 h-3.5 text-slate-500" />
              <span>Download QR</span>
            </button>

            <button
              type="button"
              @click="abaStore.verifyNow"
              :disabled="abaStore.verifying"
              class="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
            >
              <RefreshCw :class="['w-3.5 h-3.5', abaStore.verifying ? 'animate-spin' : '']" />
              <span>{{ abaStore.verifying ? 'Checking...' : 'Check Status' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ======================================================== -->
      <!-- SCREEN 2C: PAY VIA CREDIT / DEBIT CARD (Figma Flow 3)    -->
      <!-- ======================================================== -->
      <div v-else-if="abaStore.step === 'payment' && abaStore.selectedMethod === 'cards'" class="flex-1 flex flex-col justify-between p-5 bg-white">
        <div>
          <!-- Virtual Card Preview -->
          <div class="relative w-full h-44 rounded-2xl bg-gradient-to-tr from-slate-900 via-slate-800 to-indigo-950 p-5 text-white shadow-xl overflow-hidden mb-5 border border-slate-700">
            <!-- Decorative Card Wave -->
            <div class="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/5 blur-xl pointer-events-none"></div>

            <div class="flex items-center justify-between">
              <span class="text-xs uppercase tracking-widest text-slate-400 font-semibold">Credit / Debit Card</span>
              <div class="flex items-center gap-1.5">
                <span v-if="cardBrand === 'visa'" class="font-black text-sm italic tracking-tighter text-blue-400">VISA</span>
                <span v-else-if="cardBrand === 'mastercard'" class="font-black text-sm text-red-400">Mastercard</span>
                <span v-else-if="cardBrand === 'jcb'" class="font-black text-sm text-emerald-400">JCB</span>
                <CardIcon v-else class="w-5 h-5 text-amber-400" />
              </div>
            </div>

            <div class="mt-5 font-mono text-lg tracking-wider text-slate-100">
              {{ abaStore.cardForm.cardNumber || '•••• •••• •••• ••••' }}
            </div>

            <div class="mt-4 flex items-center justify-between text-xs">
              <div>
                <p class="text-[10px] text-slate-400 uppercase font-medium">Cardholder Name</p>
                <p class="font-semibold tracking-wide uppercase">{{ abaStore.cardForm.cardHolder || 'FULL NAME' }}</p>
              </div>
              <div>
                <p class="text-[10px] text-slate-400 uppercase font-medium">Expires</p>
                <p class="font-semibold font-mono">{{ abaStore.cardForm.expiryDate || 'MM/YY' }}</p>
              </div>
            </div>
          </div>

          <!-- Card Form Inputs -->
          <form @submit.prevent="abaStore.submitCardPayment" class="space-y-3.5">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Card Number</label>
              <div class="relative">
                <input
                  type="text"
                  :value="abaStore.cardForm.cardNumber"
                  @input="formatCardNumber"
                  placeholder="0000 0000 0000 0000"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 text-sm font-mono text-slate-800 transition"
                  maxlength="19"
                  required
                />
                <CardIcon class="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Expiration</label>
                <input
                  type="text"
                  :value="abaStore.cardForm.expiryDate"
                  @input="formatExpiry"
                  placeholder="MM/YY"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 text-sm font-mono text-slate-800 transition"
                  maxlength="5"
                  required
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">CVV / CVC</label>
                <div class="relative">
                  <input
                    type="password"
                    :value="abaStore.cardForm.cvv"
                    @input="formatCvv"
                    placeholder="•••"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 text-sm font-mono text-slate-800 transition"
                    maxlength="4"
                    required
                  />
                  <Lock class="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3.5" />
                </div>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Cardholder Name</label>
              <input
                type="text"
                v-model="abaStore.cardForm.cardHolder"
                placeholder="e.g. DARA SOK"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 text-sm uppercase text-slate-800 transition"
                required
              />
            </div>
          </form>
        </div>

        <!-- Submit Button -->
        <div class="mt-6 pt-3 border-t border-slate-100">
          <button
            type="button"
            @click="abaStore.submitCardPayment"
            :disabled="abaStore.loading"
            class="w-full py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-98"
          >
            <Lock class="w-4 h-4" />
            <span>Pay ${{ Number(abaStore.form.amount).toFixed(2) }} USD</span>
          </button>
        </div>
      </div>

      <!-- ======================================================== -->
      <!-- SCREEN 2D: PAY VIA ALIPAY (Figma Flow 4)                 -->
      <!-- ======================================================== -->
      <div v-else-if="abaStore.step === 'payment' && abaStore.selectedMethod === 'alipay'" class="flex-1 flex flex-col justify-between p-0 bg-white">
        <div>
          <!-- ALIPAY BLUE TOP BANNER -->
          <div class="bg-[#1677FF] text-white px-5 py-3 flex items-center justify-between shadow-sm">
            <div class="flex items-center gap-2">
              <span class="font-black text-lg">支</span>
              <span class="font-bold text-sm tracking-wide">Alipay</span>
            </div>
            <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-xs font-semibold">
              <Clock class="w-3.5 h-3.5" />
              <span>{{ abaStore.formattedCountdown }}</span>
            </div>
          </div>

          <div class="p-5">
            <div class="text-center mb-4">
              <p class="text-xs uppercase font-bold text-slate-400 tracking-wider">Merchant</p>
              <h3 class="text-base font-bold text-slate-800">{{ storeName }}</h3>
              <div class="mt-1 text-2xl font-black text-slate-900">${{ Number(abaStore.form.amount).toFixed(2) }} <span class="text-sm font-semibold text-slate-500">USD</span></div>
            </div>

            <!-- QR Box -->
            <div class="relative w-[230px] h-[230px] mx-auto p-3 bg-white rounded-2xl border-2 border-blue-100 shadow-md flex items-center justify-center">
              <img v-if="qrImage" :src="qrImage" alt="Alipay QR Code" class="w-full h-full object-contain" />
              <div v-else class="flex flex-col items-center justify-center gap-2">
                <RefreshCw class="w-8 h-8 text-blue-500 animate-spin" />
                <span class="text-xs text-slate-400">Loading Alipay QR...</span>
              </div>
            </div>

            <p class="text-center text-xs text-slate-500 mt-3 font-medium">
              Open your Alipay app to scan and pay
            </p>
          </div>
        </div>

        <div class="p-5 pt-0 border-t border-slate-100 bg-slate-50/50">
          <div class="flex items-center justify-between text-xs text-slate-400 py-2.5">
            <span>Powered by <strong class="text-slate-600">ABA PayWay</strong></span>
            <span>Alipay Global</span>
          </div>

          <button
            type="button"
            @click="abaStore.verifyNow"
            :disabled="abaStore.verifying"
            class="w-full py-2.5 px-3 rounded-xl bg-[#1677FF] hover:bg-blue-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
          >
            <RefreshCw :class="['w-3.5 h-3.5', abaStore.verifying ? 'animate-spin' : '']" />
            <span>{{ abaStore.verifying ? 'Checking...' : 'Check Payment Status' }}</span>
          </button>
        </div>
      </div>

      <!-- ======================================================== -->
      <!-- SCREEN 2E: PAY VIA WECHAT (Figma Flow 5)                 -->
      <!-- ======================================================== -->
      <div v-else-if="abaStore.step === 'payment' && abaStore.selectedMethod === 'wechat'" class="flex-1 flex flex-col justify-between p-0 bg-white">
        <div>
          <!-- WECHAT GREEN TOP BANNER -->
          <div class="bg-[#07C160] text-white px-5 py-3 flex items-center justify-between shadow-sm">
            <div class="flex items-center gap-2">
              <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M8.5 4.5C4.91 4.5 2 7.03 2 10.15c0 1.76.94 3.32 2.42 4.35l-.62 1.86 2.19-1.1c.78.23 1.62.36 2.51.36.21 0 .42 0 .62-.02-.2-.51-.32-1.06-.32-1.64 0-2.84 2.68-5.15 6-5.15.17 0 .34.01.51.02C14.7 6.07 11.83 4.5 8.5 4.5zm-2 3.82c.46 0 .83.37.83.83s-.37.83-.83.83-.83-.37-.83-.83.37-.83.83-.83zm4 0c.46 0 .83.37.83.83s-.37.83-.83.83-.83-.37-.83-.83.37-.83.83-.83zm4.75 3.33c-3.17 0-5.75 2.17-5.75 4.85 0 2.68 2.58 4.85 5.75 4.85.74 0 1.45-.12 2.1-.33l1.83.92-.52-1.55c1.23-.86 2.01-2.16 2.01-3.61 0-2.68-2.58-4.85-5.75-4.85zm-1.83 3.34c.38 0 .69.31.69.69s-.31.69-.69.69-.69-.31-.69-.69.31-.69.69-.69zm3.67 0c.38 0 .69.31.69.69s-.31.69-.69.69-.69-.31-.69-.69.31-.69.69-.69z"/>
              </svg>
              <span class="font-bold text-sm tracking-wide">WeChat Pay</span>
            </div>
            <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-xs font-semibold">
              <Clock class="w-3.5 h-3.5" />
              <span>{{ abaStore.formattedCountdown }}</span>
            </div>
          </div>

          <div class="p-5">
            <div class="text-center mb-4">
              <p class="text-xs uppercase font-bold text-slate-400 tracking-wider">Merchant</p>
              <h3 class="text-base font-bold text-slate-800">{{ storeName }}</h3>
              <div class="mt-1 text-2xl font-black text-slate-900">${{ Number(abaStore.form.amount).toFixed(2) }} <span class="text-sm font-semibold text-slate-500">USD</span></div>
            </div>

            <!-- QR Box -->
            <div class="relative w-[230px] h-[230px] mx-auto p-3 bg-white rounded-2xl border-2 border-emerald-100 shadow-md flex items-center justify-center">
              <img v-if="qrImage" :src="qrImage" alt="WeChat QR Code" class="w-full h-full object-contain" />
              <div v-else class="flex flex-col items-center justify-center gap-2">
                <RefreshCw class="w-8 h-8 text-emerald-500 animate-spin" />
                <span class="text-xs text-slate-400">Loading WeChat QR...</span>
              </div>
            </div>

            <p class="text-center text-xs text-slate-500 mt-3 font-medium">
              Open your WeChat app to scan and pay
            </p>
          </div>
        </div>

        <div class="p-5 pt-0 border-t border-slate-100 bg-slate-50/50">
          <div class="flex items-center justify-between text-xs text-slate-400 py-2.5">
            <span>Powered by <strong class="text-slate-600">ABA PayWay</strong></span>
            <span>WeChat Pay</span>
          </div>

          <button
            type="button"
            @click="abaStore.verifyNow"
            :disabled="abaStore.verifying"
            class="w-full py-2.5 px-3 rounded-xl bg-[#07C160] hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
          >
            <RefreshCw :class="['w-3.5 h-3.5', abaStore.verifying ? 'animate-spin' : '']" />
            <span>{{ abaStore.verifying ? 'Checking...' : 'Check Payment Status' }}</span>
          </button>
        </div>
      </div>

      <!-- ======================================================== -->
      <!-- SCREEN 3: PAYMENT SUCCESS (Figma 2.11 Success View)     -->
      <!-- ======================================================== -->
      <div v-else-if="abaStore.step === 'success'" class="flex-1 flex flex-col justify-between p-6 bg-white">
        <div class="text-center pt-2">
          <!-- Figma Success Illustration Emblem -->
          <div class="relative w-24 h-24 mx-auto mb-4 flex items-center justify-center">
            <!-- Animated Green Ripple Ring -->
            <div class="absolute inset-0 rounded-full bg-emerald-100 animate-ping opacity-30"></div>
            <!-- Green Circle Badge -->
            <div class="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <CheckCircle2 class="w-10 h-10 stroke-[2.5]" />
            </div>
          </div>

          <h2 class="text-2xl font-black text-slate-900 tracking-tight">Success</h2>
          <p class="text-xs text-slate-500 mt-1 max-w-[280px] mx-auto">
            Your customer receipt which you order will be sent to your email.
          </p>

          <!-- Payment Breakdown Card -->
          <div class="mt-6 bg-slate-50 rounded-2xl p-4 border border-slate-200/60 text-left text-xs space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-slate-500">Transaction ID</span>
              <span class="font-mono font-semibold text-slate-800">
                {{ abaStore.verifiedData?.data?.tranId || abaStore.verifiedData?.tranId || abaStore.verifiedData?.data?.tran_id || abaStore.qrData?.tranId || 'TLK-' + Date.now().toString().slice(-6) }}
              </span>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-slate-500">Order ID</span>
              <span class="font-mono text-slate-700">
                {{ (abaStore.form.orderId || props.orderId || '').substring(0, 16) }}...
              </span>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-slate-500">Payment Method</span>
              <span class="font-bold text-slate-800 uppercase">
                {{ abaStore.selectedMethod === 'khqr' ? 'ABA KHQR' : abaStore.selectedMethod === 'abapay' ? 'ABA PAY' : abaStore.selectedMethod }}
              </span>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-slate-500">Payment Status</span>
              <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                COMPLETED
              </span>
            </div>

            <div class="pt-2 border-t border-slate-200 flex items-center justify-between font-bold text-sm text-slate-900">
              <span>Amount Paid</span>
              <span class="text-emerald-600 font-black">${{ Number(abaStore.form.amount).toFixed(2) }} USD</span>
            </div>
          </div>
        </div>

        <!-- Figma Success Buttons -->
        <div class="mt-6 space-y-2.5">
          <button
            type="button"
            @click="downloadReceipt"
            :disabled="isDownloading"
            class="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-98"
          >
            <Download class="w-4 h-4 text-slate-500" />
            <span>{{ isDownloading ? 'Generating...' : 'Download Receipt' }}</span>
          </button>

          <button
            type="button"
            @click="handleContinueShopping"
            class="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition active:scale-98"
          >
            <span>Continue Shopping</span>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

