import { api } from "./api";
import type { SingleResponse, MultipleResponse } from "../types/auth";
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
export async function getAllProduct (): Promise<SingleResponse<ProductReponse[]>>
{
	const response = await api<SingleResponse<ProductReponse[]>>( "/product/getAll", {
		method: "GET"
	} )
	return response;
}
export async function createProduct ( productRequest: ProductRequest )
{
	const formData = new FormData();

	formData.append( "name", productRequest.name );
	formData.append( "brandId", productRequest.brandId );
	formData.append( "categoryId", productRequest.categoryId );
	formData.append( "description", productRequest.description );

	productRequest.colourIds.forEach( ( id ) =>
	{
		formData.append( "colourIds", id );
	} );

	if ( productRequest.image )
	{
		formData.append( "image", productRequest.image );
	}

	const data = await api<SingleResponse<ProductReponse[]>>( "/product", {
		method: "POST",
		body: formData
	} );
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

export async function searchProduct ( productName: string )
{
	return api<MultipleResponse<ProductReponse[]>>( `/product/search?name=${ productName }&status=true`, {
		method: "GET",
	} )
}

export async function updateProductStatus ( id: string )
{
	const data = await api<SingleResponse<ProductReponse>>( `/product/${ id }`, {
		method: "PATCH",
	} )
	return data;
}