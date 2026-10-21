import { api } from "./api";
import type { CategoryRequest, CategoryResponse, CategorysaleReport } from "../types/category";
import type { SingleResponse } from "../types/auth";
import { decryptResponse } from "../utils/decryptData";

export async function getCategory(): Promise<SingleResponse<CategoryResponse[]>> {
	const data = await api<SingleResponse<CategoryResponse[]>>("/category?status=true", {
		method: "GET"
	})
	return data;
}

export async function getAllCategory(): Promise<SingleResponse<CategoryResponse[]>> {
	const data = await api<SingleResponse<CategoryResponse[]>>("/category/getAll", {
		method: "GET"
	})
	return decryptResponse<SingleResponse<CategoryResponse[]>>(data);
}


export async function create(categoryRequest: CategoryRequest) {
	const data = await api<SingleResponse<CategoryRequest[]>>("/category", {
		method: "POST",
		body: JSON.stringify(categoryRequest)
	})
	return data;
}

export async function updateCategoryStatus(id: string) {
	return await api<SingleResponse<CategoryResponse>>(
		`/category/${id}`,
		{
			method: "PATCH"
		}
	)
}

export async function categorySaleReport(): Promise<SingleResponse<CategorysaleReport[]>> {
	return await api<SingleResponse<CategorysaleReport[]>>("/category-percentage", {
		method: "GET"
	})
}