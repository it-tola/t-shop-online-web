import { api } from "./api";
import type {
    PayWayPurchaseRequest,
    PayWayPurchaseResponse,
    PayWayQrPurchaseResponse
} from "../types/aba";

export const payWayService = {
    // 1. Standard Web Checkout -> POST /payments/payway/purchase
    async purchase(request: PayWayPurchaseRequest): Promise<PayWayPurchaseResponse> {
        const response = await api<any>("/payments/payway/purchase", {
            method: "POST",
            body: JSON.stringify(request),
        });
        return response?.data ?? response;
    },

    // 2. QR / Mobile Deep Link Purchase -> POST /payments/payway/purchase/qr
    async purchaseQr(request: PayWayPurchaseRequest): Promise<PayWayQrPurchaseResponse> {
        const response = await api<any>("/payments/payway/purchase/qr", {
            method: "POST",
            body: JSON.stringify(request),
        });
        return response?.data ?? response;
    },

    // 3. Cancel Payment -> POST /payments/payway/cancel/{orderId}
    async cancelPayment(orderId: string): Promise<void> {
        await api<void>(`/payments/payway/cancel/${orderId}`, {
            method: "POST",
        });
    }
};