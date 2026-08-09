import { createOrder, reportOrderProduct, updateStatusOrder ,getReportOrderByUserId} from "../services/orderItemService";
import { defineStore } from "pinia";
import type { CreateOrderRequest, OrderResponse, ReportOrderProduct, UpdateOrderStatusRequest } from "../types/orderProduct";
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
				console.error(error);
			}
		},
		async handleUpdateStatusOrderProduct(id: string,request: UpdateOrderStatusRequest) {
			try {
				return await updateStatusOrder(id, request);
			} catch (error) {
				console.error(error);
				throw error;
			}
		},
	async handleGetReportOrderByuserId(userId:string){

    try {

        const response = await getReportOrderByUserId(userId)

        this.reportOrderProduct = response?.data ?? []

        console.log(response)

        return response   // <-- add this

    } catch (error) {

        console.error(error)

        return null
    }
}
	},
});