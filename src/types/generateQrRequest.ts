export interface RequestQrPaymentResponse {
  qr: string;
  amount: number;
  md5: string;
  transactionId: string;
  paymentMethod?: "BAKONG" | string;
  error?: string;
}
export interface RequestQrPaymentRequest {
  amount: number;
  transactionId: string;
  email?: string;
  userName?: string;
  currency: "USD" | "KHR" | string;
  payMethod: "BAKONG" | "KHQR" | string;
  orderId: string;
}
