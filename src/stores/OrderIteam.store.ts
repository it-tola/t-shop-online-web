import { createOrder, reportOrderProduct } from "../services/orderItemService";
import { defineStore } from "pinia";
import type { CreateOrderRequest, OrderResponse, ReportOrderProduct } from "../types/orderProduct";

export const useOrderIteamStore = defineStore( "orderIteam", {
	state: () => ( {
		orderResponse: {} as OrderResponse,
		reportOrderProduct: {} as ReportOrderProduct[],
		loading: false,
	} ),

	actions: {
		setOrderResponse ( orderResponse: OrderResponse )
		{
			this.orderResponse = { ...orderResponse };
		},

		async checkOutProduct ( createOrderRequest: CreateOrderRequest )
		{
			this.loading = true;
			try
			{
				const response = await createOrder( createOrderRequest );
				this.setOrderResponse( response.data );
				return response;
			} catch ( error )
			{
				console.log( error );
				throw error;
			} finally
			{
				this.loading = false;
			}
		},
		async handleReportOrderProduct ()
		{
			try
			{
				const response = await reportOrderProduct();
				this.reportOrderProduct = response?.data;
			} catch ( error )
			{

			}
		}
	},
} );