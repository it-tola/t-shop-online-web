import { defineStore } from "pinia";
import { ref } from "vue";
import { generateQrPayment, checkBakongPayment } from "../services/generateQrService";
import type { RequestQrPaymentRequest, RequestQrPaymentResponse } from "../types/generateQrRequest";
import type { BakongCheckPaymentResponse } from "../types/payment";

export const useQrPaymentStore = defineStore("order", () => {
	const qrCode = ref<RequestQrPaymentResponse | null>(null);

	const generateQrPaymentRequest = async (request: RequestQrPaymentRequest): Promise<RequestQrPaymentResponse | null> => {
		const response = await generateQrPayment(request);

		if (!response?.qr) {
			console.error("QR API returned empty response");
			return null;
		}

		qrCode.value = response;

		return response;
	};

	const checkPaymentStatus = async (md5: string): Promise<BakongCheckPaymentResponse> => {
		return await checkBakongPayment(md5);
	};

	return {
		qrCode,
		generateQrPaymentRequest,
		checkPaymentStatus,
	};
});


