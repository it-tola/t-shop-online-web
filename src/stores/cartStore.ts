import { defineStore } from "pinia"
import type { AddToCartResponse } from "../types/addToCart"
import * as AddToCartService from "../services/addToCartService"

export const useCartStore = defineStore( "cart", {
	state: () => ( {
		items: [] as AddToCartResponse[],
		count: 0 as number
	} ),

	actions: {
		async fetchCart ()
		{
			const response = await AddToCartService.retrievedData()

			if ( response?.data )
			{
				this.items = response.data
				this.count = response.data.length
			}
		}
	}
} )