import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { AddToCartResponse, AddToCartRequest } from "../types/addToCart";
import type { CreateOrderRequest, OrderResponse } from "../types/orderProduct";
import type { promises } from "dns";

export async function retrievedData ( userId: string ): Promise<SingleResponse<AddToCartResponse[]>>
{
	const response = await api<SingleResponse<AddToCartResponse[]>>( `/addToCart/${ userId }`, {
		method: "GET"
	} )
	return response;
}

export async function AddToCart ( addToCartRequest: AddToCartRequest )
{
	const request = await api<SingleResponse<AddToCartResponse[]>>( "/addToCart", {
		method: "POST",
		body: JSON.stringify( addToCartRequest )
	} )
	return request;
}


export async function checkOutProduct ( createOrderRequest: CreateOrderRequest ): Promise<SingleResponse<OrderResponse[]>>
{
	const request = await api<SingleResponse<OrderResponse[]>>( "/order", {
		method: "POST",
		body: JSON.stringify( createOrderRequest )
	} )
	return request;
}