export interface NotifyOrderOptions {
  title: string;
  body: string;
  orderId?: string;
  seconds?: number;
}

export interface NotifyChatOptions {
  title: string;
  body: string;
  conversationId?: string;
  senderId?: string;
  messageId?: string;
  seconds?: number;
}

export interface OrderStatusNotificationPayload {
  orderId: string;
  orderNumber?: string;
  productName?: string;
  status: string;
  orderStatus?: string;
  userId: string;
  updatedAt?: string;
}
