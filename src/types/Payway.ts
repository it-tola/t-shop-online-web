/** Sent to YOUR backend. No amount: the server reads it from the order. */
export interface CheckoutRequest {
  orderId: string;
  paymentOption?: string;
}

/** Signed hidden fields for PayWay's purchase form. */
export type CheckoutFields = Record<string, string>;

/** Response of POST /api/payway/checkout (mirrors the Java CheckoutResponse record). */
export interface CheckoutResponse {
  action: string;
  fields: CheckoutFields & { tran_id: string };
}

/** Response of GET /api/payway/status/{tranId} (mirrors PaymentStatusResponse). */
export interface PaymentStatusResponse {
  tranId: string;
  orderId: string | null;
  orderStatus: "PENDING" | "PAID" | "UNKNOWN";
}

export type PayStatus =
  | "idle"
  | "creating"
  | "waiting"
  | "paid"
  | "timeout"
  | "error";

/** The global added by PayWay's checkout2-0.js plugin. */
declare global {
  interface Window {
    AbaPayway?: { checkout: () => void };
  }
}
