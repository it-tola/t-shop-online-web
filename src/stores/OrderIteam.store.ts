import { createOrder, reportOrderProduct, updateStatusOrder, getReportOrderByUserId } from "../services/orderItemService";
import { defineStore } from "pinia";
import type { CreateOrderRequest, OrderResponse, ReportOrderProduct, UpdateOrderStatusRequest } from "../types/orderProduct";
import { error } from "console";

export const useOrderIteamStore = defineStore("orderIteam", {
	state: () => ({
		orderResponse: {} as OrderResponse,
		reportOrderProduct: {} as ReportOrderProduct[],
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
				this.reportOrderProduct = response?.data;
				this.totalPriceByDate = this.groupTotalPriceByDate(this.reportOrderProduct);
				console.log("Total Product Payments:",this.totalPriceByDate);
				return response;
			} catch (error) {
				throw new Error("Failed to fetch report order product");
			}
		},
		groupTotalPriceByDate(data: any[]) {
			if (!Array.isArray(data)) return {};

			return data
				.filter((item) => item.paymentStatus === 'PAID')
				.reduce((acc: Record<string, number>, item) => {
					// normalize date (drop time part) — adjust if you want full timestamp as key
					const dateKey = item.orderDate?.split('T')[0];
					if (!dateKey) return acc;

					acc[dateKey] = (acc[dateKey] || 0) + Number(item.totalPrice || 0);
					return acc;
				}, {});
		},
		async handleUpdateStatusOrderProduct(id: string, request: UpdateOrderStatusRequest) {
			try {
				return await updateStatusOrder(id, request);
			} catch (error) {
				console.error(error);
				throw error;
			}
		},
		async handleGetReportOrderByuserId(userId: string) {

			try {
				const response = await getReportOrderByUserId(userId)
				this.reportOrderProduct = response?.data ?? []
				// console.log(response)
				return response  

			} catch (error) {
				throw new Error("Failed to fetch report order product by userId");
			}
		}
	},
});