import { api } from "./api";
import type { SingleResponse } from "@/types/auth";
import type { ImportProductRequest, ImportProductResponse } from "@/types/importProduct";
type UUID = string;
export async function create ( importProductRequest: ImportProductRequest )
{
	const request = await api<SingleResponse<ImportProductResponse[]>>( "/product/importProduct", {
		method: "POST",
		body: JSON.stringify( importProductRequest )
	} )

	return request;
}

export async function getImportProduct (): Promise<SingleResponse<ImportProductResponse[]>>
{
	const response = await api<SingleResponse<ImportProductResponse[]>>( "/product/importProduct", {
		method: "GET"
	} )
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
	const request = await api<SingleResponse<ImportProductResponse[]>>( `  / product / importProduct / ${ id }`, {
		method: "PATCH"
	} )
	return request;
}