import { api } from "./api";
import type { BrandRequest, BrandResponse } from "../types/brand"
import type { SingleResponse } from "../types/auth";
export async function create ( brandRequest: BrandRequest )
{
	const data = await api<BrandResponse>( "/brand", {
		method: "POST",
		body: JSON.stringify( brandRequest )
	} )
	return data;
}

export async function retrievedData (): Promise<SingleResponse<BrandResponse[]>>
{
	const data = await api<SingleResponse<BrandResponse[]>>( "/brand?status=true", {
		method: "GET"
	} )
	return data;
}

export async function updateBrand ( id: string, brandRequest: BrandRequest )
{
	const data = await api<BrandResponse>( `/brand/${ id }`, {
		method: "PUT",
		body: JSON.stringify( brandRequest )
	} )
	return data;
}