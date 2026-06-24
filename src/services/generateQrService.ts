import { api } from "./api";
import type { RequestQrPaymentRequest, RequestQrPaymentResponse } from "../types/generateQrRequest";

export const generateQrPayment = async (
	request: RequestQrPaymentRequest
): Promise<RequestQrPaymentResponse> =>
{
	const response = await api<RequestQrPaymentResponse>(
		"/krqr/generateQrcode",
		{
			method: "POST",
			body: JSON.stringify( request ),
		}
	);

	return response;
};