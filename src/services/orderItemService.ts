import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { CreateOrderRequest, OrderResponse, ReportOrderProduct } from "../types/orderProduct";

export async function createOrder ( createOrderRequest: CreateOrderRequest ): Promise<SingleResponse<OrderResponse>>
{
	const response = await api<SingleResponse<OrderResponse>>( "/order", {
		method: "POST",
		body: JSON.stringify( createOrderRequest ),
	} );
	return response;
}

export async function reportOrderProduct (): Promise<SingleResponse<ReportOrderProduct[]>>
{
	return await api<SingleResponse<ReportOrderProduct[]>>( "/order/report", {
		method: "GET"
	} )
}