import { api } from "./api";
import type {
  RequestQrPaymentRequest,
  RequestQrPaymentResponse,
} from "../types/generateQrRequest";
import type { BakongCheckPaymentResponse } from "../types/payment";
import type { CashPaymentResult } from "../types/payment";

export type SingleResponse<T> = { message?: string; data: T };

export const payByCash = async (
  orderId: string,
  cashReceived: number,
): Promise<CashPaymentResult> => {
  const response = await api<SingleResponse<CashPaymentResult>>("/krqr/cash", {
    method: "POST",
    body: JSON.stringify({ orderId, cashReceived }),
  });
  return response.data;
};

export const generateQrPayment = async (
  request: RequestQrPaymentRequest,
): Promise<RequestQrPaymentResponse> => {
  const response = await api<RequestQrPaymentResponse>("/krqr/generateQrcode", {
    method: "POST",
    body: JSON.stringify(request),
  });

  return response;
};

export const checkBakongPayment = async (
  md5: string,
): Promise<BakongCheckPaymentResponse> => {
  const response = await api<BakongCheckPaymentResponse>("/krqr/checkPayment", {
    method: "POST",
    body: JSON.stringify({ md5 }),
  });

  return response;
};
