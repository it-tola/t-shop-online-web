import {
  createOrder,
  reportOrderProduct,
  updateStatusOrder,
  getReportOrderByUserId,
} from "../services/orderItemService";
import { defineStore } from "pinia";
import type {
  CreateOrderRequest,
  OrderResponse,
  ReportOrderProduct,
  UpdateOrderStatusRequest,
} from "../types/orderProduct";
import type { SingleResponse } from "../types/auth";

function normalizeReportProduct(item: any): ReportOrderProduct {
  if (!item || typeof item !== "object") return item;

  // Extract categoryName from various flat or nested backend structures
  const categoryName =
    item.categoryName ||
    item.category?.categoryName ||
    item.category?.name ||
    (typeof item.category === "string" ? item.category : "") ||
    item.product?.categoryName ||
    item.product?.category?.categoryName ||
    item.product?.category?.name ||
    item.productCategory ||
    "";

  // Extract brandName from various flat or nested backend structures
  const brandName =
    item.brandName ||
    item.brand?.brandName ||
    item.brand?.name ||
    (typeof item.brand === "string" ? item.brand : "") ||
    item.product?.brandName ||
    item.product?.brand?.brandName ||
    item.product?.brand?.name ||
    item.productBrand ||
    "";

  const categoryId =
    item.categoryId || item.category?.id || item.product?.categoryId || "";

  const brandId = item.brandId || item.brand?.id || item.product?.brandId || "";

  const orderId =
    item.orderId || item.id || item.order?.id || item.order?.orderId || "";

  const paymentMethod = item.paymentMethod || item.paymentMethodName || null;
  const paymentMethodName = item.paymentMethodName || item.paymentMethod || "";

  // Backend enum OrderStatus only has: PENDING, PROCESSING, SHIPPING, DELIVERED, CANCELLED, REFUNDED.
  // If an older database record has 'PAID' as orderStatus, normalize to 'PROCESSING'
  const sourceStatus =
    item.orderStatus || item.order?.orderStatus || item.order?.status || "";
  const rawStatus = String(sourceStatus).trim().toUpperCase();
  const orderStatus =
    rawStatus === "PAID" ? "PROCESSING" : rawStatus || "PENDING";

  const rawPaymentStatus =
    item.paymentStatus ||
    item.order?.paymentStatus ||
    item.payment?.status ||
    item.payment?.paymentStatus ||
    item.payment_status ||
    "";
  const paymentStatus = String(rawPaymentStatus).trim().toUpperCase() || "UNPAID";

  return {
    ...item,
    orderId: orderId || item.orderId,
    orderStatus,
    paymentMethod,
    paymentMethodName,
    paymentStatus,
    categoryName,
    brandName,
    categoryId,
    brandId,
    address: item.address ?? item.order?.address ?? null,
    recipientName: item.recipientName ?? item.order?.recipientName ?? null,
    recipientPhone: item.recipientPhone ?? item.order?.recipientPhone ?? null,
    trackingNumber: item.trackingNumber ?? item.order?.trackingNumber ?? null,
    estimatedArrival:
      item.estimatedArrival ?? item.order?.estimatedArrival ?? null,
    courierName: item.courierName ?? item.order?.courierName ?? null,
    courierPhone: item.courierPhone ?? item.order?.courierPhone ?? null,
  };
}

function extractList(response: any): any[] {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.data)) return response.data;
  if (Array.isArray(response.data?.data)) return response.data.data;
  if (Array.isArray(response.data?.content)) return response.data.content;
  if (Array.isArray(response.content)) return response.content;
  return [];
}

export const useOrderIteamStore = defineStore("orderIteam", {
  state: () => ({
    orderResponse: {} as OrderResponse,
    reportOrderProduct: [] as ReportOrderProduct[],
    loading: false,
    totalPriceByDate: {} as Record<string, number>,
  }),

  actions: {
    setOrderResponse(orderResponse: OrderResponse) {
      this.orderResponse = { ...orderResponse };
    },

    async checkOutProduct(createOrderRequest: CreateOrderRequest) {
      this.loading = true;
      try {
        const response = await createOrder(createOrderRequest);
        this.setOrderResponse(response.data);
        return response;
      } catch (error) {
        console.log(error);
        throw error;
      } finally {
        this.loading = false;
      }
    },
    async handleReportOrderProduct() {
      try {
        const response = await reportOrderProduct();
        const list = extractList(response);
        const normalized = list.map(normalizeReportProduct);
        this.reportOrderProduct = normalized;
        this.totalPriceByDate = this.groupTotalPriceByDate(
          this.reportOrderProduct,
        );
        return {
          ...(typeof response === "object" && response !== null
            ? response
            : {}),
          data: normalized,
        };
      } catch (error) {
        console.error("Failed to fetch report order product:", error);
        throw new Error("Failed to fetch report order product");
      }
    },
    groupTotalPriceByDate(data: any[]) {
      if (!Array.isArray(data)) return {};

      return data
        .filter((item) => (item.paymentStatus || "").toUpperCase() === "PAID")
        .reduce((acc: Record<string, number>, item) => {
          // normalize date (drop time part) — adjust if you want full timestamp as key
          const dateKey = item.orderDate?.split("T")[0];
          if (!dateKey) return acc;

          acc[dateKey] = (acc[dateKey] || 0) + Number(item.totalPrice || 0);
          return acc;
        }, {});
    },
    async handleUpdateStatusOrderProduct(
      id: string,
      request: UpdateOrderStatusRequest,
    ) {
      try {
        return await updateStatusOrder(id, request);
      } catch (error) {
        console.error(error);
        throw error;
      }
    },
    async handleGetReportOrderByuserId(
      userId: string,
    ): Promise<SingleResponse<ReportOrderProduct[]>> {
      try {
        const response = await getReportOrderByUserId(userId);
        const list = extractList(response);
        const normalized = list.map(normalizeReportProduct);
        this.reportOrderProduct = normalized;
        return {
          success: response.success,
          message: response.message,
          data: normalized,
        };
      } catch (error) {
        console.error("Failed to fetch report order product by userId:", error);
        throw new Error("Failed to fetch report order product by userId");
      }
    },
  },
});
