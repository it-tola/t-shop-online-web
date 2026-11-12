export interface OrderIteamsRequest
{
	productId: string;
	quantity: number;

}

export interface CreateOrderRequest
{
	userId: string;
	orderItems: OrderIteamsRequest[];
}

export interface OrderIteamResponse
{
	oderId: string;
	productId: string;
	totalPrice: number;
}

export interface OrderResponse
{
	id: string;
	createdAt: Date;
	updatedAt: Date;
	isActive: boolean;
	orderNumber: string;
	totalAmount: number;
	orderStatus: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
	userId: string;
	orderIteams: OrderIteamResponse[];
}

export interface ApiResponse<T>
{
	success: boolean;
	status: number;
	message: string;
	data: T;
	timeStamp: string;
}

export interface ReportOrderProduct
{
	orderId: string;
	orderNumber: string;
	productId: string;
	productName: string;
	imageUrl: string;
	quantity: number;
	totalPrice: number;
	orderStatus: string;
	paymentStatus: string;
	paymentMethodId: string;
	paymentMethodName: string;
	userId: string;
	username: string;
	orderDate: Date | string;
	categoryId?: string;
	categoryName?: string;
	category?: any;
	brandId?: string;
	brandName?: string;
	brand?: any;
	product?: any;
}

export type OrderStatus =
	|"PENDING"|
	"PAID"|
	"PROCESSING"|
	"SHIPPING"|
	"DELIVERED"|
	"CANCELLED"|
	"REFUNDED";


export interface UpdateOrderStatusRequest {
	orderStatus: OrderStatus;
	status?: OrderStatus;
}