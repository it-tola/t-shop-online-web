import { api } from "./api";
import type { SingleResponse } from "@/types/auth";
import type { ImportProductRequest, ImportProductResponse ,PagedResponse, IuploadImageProductResponse,IuploadImageProductImageRequest} from "@/types/importProduct";
type UUID = string;
export async function create ( importProductRequest: ImportProductRequest )
{
	const request = await api<SingleResponse<ImportProductResponse[]>>( "/product/importProduct", {
		method: "POST",
		body: JSON.stringify( importProductRequest )
	} )

	return request;
}

export async function getImportProduct(page: number = 0,size: number = 10): Promise<PagedResponse<ImportProductResponse>> {
	const response = await api<PagedResponse<ImportProductResponse>>(`/product/importProduct?page=${page}&size=${size}`,
		{ method: "GET" }
	)
	return response;
}
export async function updateImportProduct ( id: UUID, importProductRequest: ImportProductRequest )
{
	const request = await api<SingleResponse<ImportProductResponse[]>>( `/product/importProduct/${ id }`, {
		method: "PUT",
		body: JSON.stringify( importProductRequest )
	} )

	return request;
}

export async function deletedImportProduct ( id: UUID )
{
	const request = await api<SingleResponse<ImportProductResponse[]>>( `/product/importProduct/${ id }`, {
		method: "PATCH"
	} )
	return request;
}

export async function handleUpdateimageProductImage(productId:string, imageRequest: IuploadImageProductImageRequest): Promise<SingleResponse<IuploadImageProductResponse>> {
	const response = await api<SingleResponse<IuploadImageProductResponse>>(`/product/${productId}/uploadImage`, {
		method: "POST",
		body: JSON.stringify(imageRequest)
	});
	return response;
}