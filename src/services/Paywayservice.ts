import { api } from "./api";
import type {
  CheckoutRequest,
  CheckoutResponse,
  PaymentStatusResponse,
} from "../types/Payway";

const BASE = "/krqr/payway";

export const paywayService = {
  /** Ask YOUR backend for the signed form fields (the API key never reaches the browser). */
  createCheckout(body: CheckoutRequest): Promise<CheckoutResponse> {
    return api<CheckoutResponse>(`${BASE}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  },

  getStatus(tranId: string): Promise<PaymentStatusResponse> {
    return api<PaymentStatusResponse>(
      `${BASE}/status/${encodeURIComponent(tranId)}`,
    );
  },
};
