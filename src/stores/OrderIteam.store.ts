import { createOrder, reportOrderProduct, updateStatusOrder } from "../services/orderItemService";
import { defineStore } from "pinia";
import type { CreateOrderRequest, OrderResponse, ReportOrderProduct } from "../types/orderProduct";
import { error } from "console";

export const useOrderIteamStore = defineStore("orderIteam", {
	state: () => ({
		orderResponse: {} as OrderResponse,
		reportOrderProduct: {} as ReportOrderProduct[],
		loading: false,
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
			} catch (error) {

			}
		},
		async handleUpdateStatusOrderProduct(id: string, orderResponse: OrderResponse) {
			try {
				return await updateStatusOrder(id, orderResponse);
			} catch (error) {
				console.error(error);
				throw error;
			}
		}
	},
});