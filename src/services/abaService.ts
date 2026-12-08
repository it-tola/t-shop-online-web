import { api } from "./api";
import type {
    PayWayPurchaseRequest,
    PayWayPurchaseResponse,
    PayWayQrPurchaseResponse,
    PayWayCheckPaymentResponse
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

    // 3. Check Payment Status by tranId -> GET / POST /payments/payway/check-payment/{tranId}
    async checkPayment(tranId: string): Promise<PayWayCheckPaymentResponse> {
        try {
            const response = await api<any>(`/payments/payway/check-payment/${encodeURIComponent(tranId)}`, {
                method: "GET",
            });
            return response?.data ?? response;
        } catch {
            // Fallback to POST if server prefers POST for verification
            const response = await api<any>(`/payments/payway/check-payment/${encodeURIComponent(tranId)}`, {
                method: "POST",
            });
            return response?.data ?? response;
        }
    },

    // 4. Check Payment Status by orderId -> GET / POST /payments/payway/check-payment-by-order/{orderId}
    async checkPaymentByOrder(orderId: string): Promise<PayWayCheckPaymentResponse> {
        try {
            const response = await api<any>(`/payments/payway/check-payment-by-order/${encodeURIComponent(orderId)}`, {
                method: "GET",
            });
            return response?.data ?? response;
        } catch {
            // Fallback to POST if server prefers POST for verification
            const response = await api<any>(`/payments/payway/check-payment-by-order/${encodeURIComponent(orderId)}`, {
                method: "POST",
            });
            return response?.data ?? response;
        }
    },

    // 5. IPN Webhook callback simulator / trigger -> POST /payments/payway/callback
    async sendCallback(payload: any): Promise<any> {
        const response = await api<any>("/payments/payway/callback", {
            method: "POST",
            body: JSON.stringify(payload),
        });
        return response?.data ?? response;
    },

    // 6. Cancel Payment -> POST /payments/payway/cancel/{orderId}
    async cancelPayment(orderId: string): Promise<void> {
        await api<void>(`/payments/payway/cancel/${encodeURIComponent(orderId)}`, {
            method: "POST",
        });
    }
};
