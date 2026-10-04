import { defineStore } from 'pinia';
import { ref, reactive } from 'vue';
import { payWayService } from '../services/abaService';
import type { 
  PayWayPurchaseRequest, 
  PayWayPurchaseResponse, 
  PayWayQrPurchaseResponse 
} from '@/types/aba';

export const useAbaStore = defineStore('aba', () => {
  const loading = ref<boolean>(false);
  const errorMessage = ref<string | null>(null);
  const purchaseData = ref<PayWayPurchaseResponse | null>(null);
  const qrData = ref<PayWayQrPurchaseResponse | null>(null);

  const form = reactive<PayWayPurchaseRequest>({
    orderId: '',
    amount: 10.00,
    currency: 'USD',
    firstName: 'Tola',
    lastName: 'Rupp',
    email: 'tola@rupp.kh',
    phone: '012345678',
    paymentMethodId: ''
  });

  const payStandard = async (customPayload?: Partial<PayWayPurchaseRequest>) => {
    loading.value = true;
    errorMessage.value = null;
    try {
      const payload = { ...form, ...customPayload };
      const data = await payWayService.purchase(payload);
      purchaseData.value = data;
      return data;
    } catch (err: any) {
      errorMessage.value = err.message || 'Failed to initialize standard purchase';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const payWithAppSwitch = async (customPayload?: Partial<PayWayPurchaseRequest>) => {
    loading.value = true;
    errorMessage.value = null;
    try {
      const payload = { ...form, ...customPayload };
      const data = await payWayService.purchaseQr(payload);
      qrData.value = data;
      return data;
    } catch (err: any) {
      errorMessage.value = err.message || 'Failed to generate app switch deep link';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return {
    form,
    loading,
    errorMessage,
    purchaseData,
    qrData,
    payStandard,
    payWithAppSwitch
  };
});