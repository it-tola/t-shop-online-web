import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { ProductRequest, ProductReponse, PageResponse } from "@/types/Product";

export async function retrievedProduct ( page: number, size: number )
{
	return api<PageResponse<ProductReponse>>(
		`/product?page=${ page }&size=${ size }&status=true`,
		{
			method: "GET",
		}
	);
}
export async function createProduct ( productRequest: ProductRequest )
{
	const data = await api<SingleResponse<ProductReponse>>( "/product", {
		method: "POST",
		body: JSON.stringify( productRequest )
	} )
	return data;
}

export async function updateProduct ( id: string, productRequest: ProductRequest )
{
	const data = await api<SingleResponse<ProductReponse>>( `/product/${ id }`, {
		method: "PUT",
		body: JSON.stringify( productRequest )
	} )
	return data;
}