import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { ColourRequest, ColourResponse } from "../types/colours";

// export async function createColour ( request: ColourRequest ): Promise<SingleResponse<ColourResponse>>
// {
// 	const response = await api.post<SingleResponse<ColourResponse>>( "/color/create", request );
// 	return response.data;
// }

export async function retrievedColour (): Promise<SingleResponse<ColourResponse[]>>
{
	const response = await api<SingleResponse<ColourResponse[]>>( "/colour", {
		method: "GET",
	} )
	return response;
}