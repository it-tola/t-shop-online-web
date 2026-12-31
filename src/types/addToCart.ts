type UUID = string;

export interface AddToCartResponse {
  id: UUID;
  cartItemId?: UUID;
  cartId?: UUID;
  quantity: number;
  isActive?: boolean;
  productId: UUID;
  productName: string;
  availableStock?: number;
  salePrice: number;
  subtotal?: number;
  thumbnail: string;
  productDescription?: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  orderNumber?: string | null;
  orderStatus?: string | null;
  totalAmount?: number | null;
}

export interface AddToCartRequest {
  userId: UUID;
  productId: UUID;
  quantity: number;
}
