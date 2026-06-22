import { api } from "./api";
import type { MultipleResponse } from "../types/auth";
import type { AddFavouriteRequest, AddFavouriteResponse } from "../types/AddFavourite";

export async function viewFavouriteProduct ( page: number = 0, size: number = 10 ): Promise<MultipleResponse<AddFavouriteResponse>>
{
	return await api<MultipleResponse<AddFavouriteResponse>>( `/favorite?page=${ page }&size=${ size }`, {
		method: "GET"
	} )
}