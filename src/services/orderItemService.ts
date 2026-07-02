import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { CreateOrderRequest, OderResponse } from "../types/orderProduct.";

export async function createOrder ( createOrderRequest: CreateOrderRequest ): Promise<SingleResponse<OderResponse[]>>
{
	const response = await api<SingleResponse<OderResponse[]>>( "/order", {
		method: "POST",
		body: JSON.stringify( createOrderRequest ),
	} );
	return response;
}