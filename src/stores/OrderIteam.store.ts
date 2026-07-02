import { createOrder } from "../services/orderItemService";
import { defineStore } from "pinia";
import type { CreateOrderRequest, OderResponse } from "../types/orderProduct.";

export const useOrderIteamStore = defineStore( "orderIteam", {
	state: () => ( {
		oderResponse: {} as OderResponse,
		loading: false,
	} ),

	actions: {
		setOrderResponse ( oderResponse: OderResponse )
		{
			this.oderResponse = { ...oderResponse };
		},

		async createOrder ( createOrderRequest: CreateOrderRequest )
		{
			this.loading = true;
			try
			{
				const response = await createOrder( createOrderRequest );
				this.setOrderResponse( response.data[ 0 ] );
			} catch ( error )
			{
				console.log( error );
			} finally
			{
				this.loading = false;
			}
		},
	},
} );