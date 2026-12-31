import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type {
  DeliverySettingRequest,
  DeliverySettingResponse,
} from "../types/deliverySetting";

export async function getDeliverySettingService(): Promise<
  SingleResponse<DeliverySettingResponse[]>
> {
  const response = api<SingleResponse<DeliverySettingResponse[]>>("/delivery", {
    method: "GET",
  });
  return response;
}

export async function getDeliveryMethodUserviewer(): Promise<
  SingleResponse<DeliverySettingResponse[]>
> {
  const response = api<SingleResponse<DeliverySettingResponse[]>>(
    "/delivery/user/Views",
    {
      method: "GET",
    },
  );
  return response;
}

export async function updateStatusDekiveryMethod(
  id: string,
): Promise<SingleResponse<DeliverySettingResponse[]>> {
  return api<SingleResponse<DeliverySettingResponse[]>>(`/delivery/${id}`, {
    method: "PUT",
  });
}

export async function updateDeliverySettingService(
  id: string,
  deliverySettingRequest: DeliverySettingRequest,
): Promise<SingleResponse<any>> {
  return api<SingleResponse<any>>(`/delivery/${id}`, {
    method: "PUT",
    body: JSON.stringify(deliverySettingRequest),
  });
}

export async function deleteDeliverySettingService(
  id: string,
): Promise<SingleResponse<any>> {
  return api<SingleResponse<any>>(`/delivery/${id}`, {
    method: "DELETE",
  });
}

export async function createdDeliverySettingService(
  deliverySettingRequest: DeliverySettingRequest,
): Promise<SingleResponse<any>> {
  return api<SingleResponse<any>>("/delivery", {
    method: "POST",
    body: JSON.stringify(deliverySettingRequest),
  });
}
