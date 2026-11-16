export type AbaPaymentMethod = 'abapay' | 'khqr' | 'cards' | 'alipay' | 'wechat';

export type PaymentStatusEnum = 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
export type OrderStatusEnum = 'PENDING' | 'PROCESSING' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';

export interface PayWayPurchaseRequest {
    orderId: string; // UUID
    amount: number;
    currency: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    paymentMethod?: 'ABA' | 'BAKONG' | string;
    paymentMethodId?: string;
    paymentOption?: string;
}

export interface SingleResponse<T> {
    success: boolean;
    message: string;
    status: number;
    data: T;
    timeStamp?: string;
}

export interface PayWayPurchaseResponse {
    tran_id?: string;
    tranId?: string;
    hash?: string;
    amount?: string | number;
    currency?: string;
    checkout_url?: string;
    qr_string?: string;
    abapay_deeplink?: string;
    [key: string]: any;
}

export interface PayWayQrPurchaseResponse {
    orderId?: string;
    tranId?: string;
    tran_id?: string;
    qr_string?: string;
    qrString?: string;
    qrImage?: string;
    qr_image?: string;
    abapay_deeplink?: string;
    checkout_qr_url?: string | null;
    status?: {
        code: string | number;
        message: string;
    };
    [key: string]: any;
}

export interface PayWayCheckPaymentResponse {
    orderId?: string;
    orderNumber?: string;
    tranId?: string;
    paymentStatus?: PaymentStatusEnum | string;
    orderStatus?: OrderStatusEnum | string;
    amount?: number;
    currency?: string;
    apv?: string;
    paidAt?: string;
    message?: string;
    status?: {
        code?: string | number;
        message?: string;
    } | number | string;
    data?: PayWayCheckPaymentResponse;
    [key: string]: any;
}

export interface CardPaymentForm {
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    cardHolder: string;
}
