import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { AddToCartResponse, AddToCartRequest } from "../types/addToCart";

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