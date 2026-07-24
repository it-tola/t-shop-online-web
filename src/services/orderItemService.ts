import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { CreateOrderRequest, OrderResponse, ReportOrderProduct } from "../types/orderProduct";
import { json } from "stream/consumers";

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

export async function updateStatusOrder(id:string,orderResponse:OrderResponse):Promise<SingleResponse<OrderResponse[]>>{
	return await api<SingleResponse<OrderResponse[]>>(`/orderupdate-order-status/${id}`,{
		method:"PUT",
		body:JSON.stringify(orderResponse)
	})
}