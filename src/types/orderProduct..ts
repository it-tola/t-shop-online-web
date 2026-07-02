export interface OrderIteamsRequest
{
	productId: string;
	quantity: number;

}

export interface CreateOrderRequest
{
	userId: string;
	orderIteams: OrderIteamsRequest[];
}


export interface OrderIteamResponse
{
	oderId: string;
	productId: string;
	totalPrice: number;
}

export interface OderResponse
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