import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { DeliverySettingRequest, DeliverySettingResponse } from "../types/deliverySetting";

export async function getDeliverySettingService (): Promise<SingleResponse<DeliverySettingResponse[]>>
{
	const response = api<SingleResponse<DeliverySettingResponse[]>>( "/delivery", {
		method: "GET"
	} )
	return response;
}

export async function getDeliveryMethodUserviewer (): Promise<SingleResponse<DeliverySettingResponse[]>>
{
	const response = api<SingleResponse<DeliverySettingResponse[]>>( "/delivery/user/Views", {
		method: "GET"
	} )
	return response;
}

export async function updateStatusDekiveryMethod ( id: string ): Promise<SingleResponse<DeliverySettingResponse[]>>
{
	return api<SingleResponse<DeliverySettingResponse[]>>( `/delivery/${ id }`, {
		method: "PUT"
	} )
}

export async function createdDeliverySettingService ( deliverySettingRequest: DeliverySettingRequest ): Promise<SingleResponse<DeliverySettingResponse[]>>
{
	return api<SingleResponse<DeliverySettingResponse[]>>( "/delivery", {
		method: "POST",
		body: JSON.stringify( deliverySettingRequest )
	} )
}