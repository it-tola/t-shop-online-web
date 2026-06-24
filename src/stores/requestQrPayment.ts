import { defineStore } from "pinia";
import { ref } from "vue";
import { generateQrPayment } from "../services/generateQrService";
import type {
	RequestQrPaymentRequest,
	RequestQrPaymentResponse,
} from "../types/generateQrRequest";
export const useQrPaymentStore = defineStore( "order", () =>
{
	const qrCode = ref<RequestQrPaymentResponse | null>( null );

	const generateQrPaymentRequest = async (
		request: RequestQrPaymentRequest
	): Promise<RequestQrPaymentResponse | null> =>
	{
		const response = await generateQrPayment( request );

		if ( !response?.qr )
		{
			console.error( "QR API returned empty response" );
			return null;
		}

		qrCode.value = response;

		return response;
	};

	return {
		qrCode,
		generateQrPaymentRequest,
	};
} );

