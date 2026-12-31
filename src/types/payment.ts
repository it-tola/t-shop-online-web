export type PaymentMethod = "BAKONG" | "ABA";
export type PaymentStatus =
  | "PENDING"
  | "PROCESSING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export interface BakongQrRequest {
  orderId: string;
  amount: number;
  transactionId: string;
  currency: "USD" | "KHR";
  email?: string;
  userName?: string;
  payMethod: "BAKONG";
}

export interface BakongQrResponse {
  qr: string;
  md5: string;
  amount: number;
  transactionId: string;
  paymentMethod: "BAKONG";
  error?: string;
}

export interface BakongCheckPaymentRequest {
  md5: string;
}

export interface BakongCheckPaymentResponse {
  responseCode?: number | string;
  responseMessage?: string;
  error?: string;
  data?: {
    hash: string;
    amount: number;
    currency: string;
  } | null;
}

export interface CashPaymentResult {
  paymentId: string;
  orderId: string;
  orderNumber: string;
  total: number;
  cashReceived: number;
  changeReturned: number;
  status: "PAID";
  paidDate: string;
  paymentMethod: "CASH";
}

export interface PayWayQrRequest {
  orderId: string;
  amount: number;
  currency: "USD" | "KHR";
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  paymentMethod: "ABA";
}

export interface PayWayQrResponse {
  orderId: string;
  tranId: string;
  qrString: string;
  abapayDeeplink?: string;
  checkoutQrUrl?: string;
  status: number;
}

export interface PayWayCheckResponse {
  tranId: string;
  paymentStatus: PaymentStatus;
  amount: number;
  currency: string;
  message: string;
}
