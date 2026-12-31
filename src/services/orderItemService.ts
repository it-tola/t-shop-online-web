import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type {
  CreateOrderRequest,
  OrderResponse,
  ReportOrderProduct,
  UpdateOrderStatusRequest,
} from "../types/orderProduct";
import { decryptResponse } from "../utils/decryptData";
export async function createOrder(
  createOrderRequest: CreateOrderRequest,
): Promise<SingleResponse<OrderResponse>> {
  const response = await api<SingleResponse<OrderResponse>>("/order", {
    method: "POST",
    body: JSON.stringify(createOrderRequest),
  });
  return response;
}

// export async function reportOrderProduct(): Promise<SingleResponse<ReportOrderProduct[]>> {
// 	return await api<SingleResponse<ReportOrderProduct[]>>("/order/report", {
// 		method: "GET"
// 	})
// }

export async function reportOrderProduct(): Promise<
  SingleResponse<ReportOrderProduct[]>
> {
  const data = await api<SingleResponse<ReportOrderProduct[]>>(
    "/order/report",
    {
      method: "GET",
    },
  );
  return decryptResponse<SingleResponse<ReportOrderProduct[]>>(data);
}

export async function updateStatusOrder(
  id: string,
  request: UpdateOrderStatusRequest,
): Promise<SingleResponse<OrderResponse>> {
  return await api<SingleResponse<OrderResponse>>(
    `/order/update-order-status/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(request),
    },
  );
}

export async function getReportOrderByUserId(
  userId: string,
): Promise<SingleResponse<ReportOrderProduct[]>> {
  const data = await api<SingleResponse<ReportOrderProduct[]>>(
    `/order/report/${userId}`,
    {
      method: "GET",
    },
  );
  return decryptResponse<SingleResponse<ReportOrderProduct[]>>(data);
}
