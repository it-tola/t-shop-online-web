import { api } from "./api";
import type { CategoryRequest, CategoryResponse } from "@/types/category";
import type { SingleResponse } from "@/types/auth";

export async function getCategory (): Promise<SingleResponse<CategoryResponse[]>>
{
	const data = await api<SingleResponse<CategoryResponse[]>>( "/category?status=true", {
		method: "GET"
	} )
	return data;
}

export async function create ( categoryRequest: CategoryRequest )
{
	const data = await api<SingleResponse<CategoryRequest[]>>( "/category", {
		method: "POST",
		body: JSON.stringify( categoryRequest )
	} )
	return data;
}

export async function deleted ( id: string )
{
	const data = await api<SingleResponse<CategoryResponse[]>>( `/category/${ id }`, {
		method: "PATCH",
		body: JSON.stringify( id )
	} )
	return data;
}