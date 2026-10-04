export interface PayWayPurchaseRequest {
    orderId: string; // UUID
    amount: number;
    currency: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    paymentMethodId?: string;
}

export interface SingleResponse<T> {
    success: boolean;
    message: string;
    status: number;
    data: T;
}

export interface PayWayPurchaseResponse {
    tran_id?: string;
    hash?: string;
    amount?: string;
    checkout_url?: string;
    [key: string]: any;
}

export interface PayWayQrPurchaseResponse {
    orderId?: string;
    tranId?: string;
    qr_string?: string;
    abapay_deeplink?: string;
    checkout_qr_url?: string | null;
    status?: {
        code: string;
        message: string;
    };
    [key: string]: any;
}