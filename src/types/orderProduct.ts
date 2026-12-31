export interface OrderIteamsRequest {
  productId: string;
  quantity: number;
}

export interface CreateOrderRequest {
  userId: string;
  orderItems: OrderIteamsRequest[];
}

export interface OrderIteamResponse {
  oderId: string;
  productId: string;
  totalPrice: number;
}

export interface OrderResponse {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  orderNumber: string;
  totalAmount: number;
  orderStatus:
    | "PENDING"
    | "PROCESSING"
    | "SHIPPING"
    | "DELIVERED"
    | "CANCELLED"
    | "REFUNDED";
  userId: string;
  orderIteams: OrderIteamResponse[];
}

export interface ApiResponse<T> {
  success: boolean;
  status: number;
  message: string;
  data: T;
  timeStamp: string;
}
export interface ReportOrderProduct {
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  imageUrl: string;
  quantity: number;
  totalPrice: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus | string;
  paymentMethod?: "BAKONG" | "ABA" | string;
  paymentMethodId?: string;
  paymentMethodName: string;
  userId: string;
  username: string;
  orderDate: string;
  address?: string | null;
  recipientName?: string | null;
  recipientPhone?: string | null;
  trackingNumber?: string | null;
  estimatedArrival?: string | null;
  courierName?: string | null;
  courierPhone?: string | null;
  categoryId?: string;
  categoryName?: string;
  category?: any;
  brandId?: string;
  brandName?: string;
  brand?: any;
  product?: any;
}

export type PaymentStatus =
  | "PENDING"
  | "PROCESSING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPING"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export interface UpdateOrderStatusRequest {
  orderStatus: OrderStatus;
  status?: OrderStatus;
}

export interface TimelineStep {
  label: string;
  description: string;
  timestamp?: string;
  done: boolean;
  active?: boolean;
}

export interface DetailCard {
  label: string;
  value: string;
  icon: unknown;
}

export interface OrderViewItem {
  productId: string;
  productName: string;
  imageUrl: string;
  totalPrice: number;
  quantity: number;
  initials: string;
  categoryName?: string;
  brandName?: string;
}

export interface OrderView {
  id: string;
  statusTitle: string;
  statusDescription: string;
  timeline: TimelineStep[];
  items: OrderViewItem[];
  details: DetailCard[];
}

export interface ProductStatusInfo {
  productId: string;
  productName: string;
  imageUrl: string;
  quantity: number;
  totalPrice: number;
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentStatus: string | null;
  paymentMethodName: string | null;
  orderDate: string;
  username: string;
  categoryName?: string;
  brandName?: string;
}
