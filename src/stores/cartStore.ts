import { defineStore } from "pinia"
import type { AddToCartResponse } from "../types/addToCart"
import * as AddToCartService from "../services/addToCartService"

export const useCartStore = defineStore( "cart", {
	state: () => ( {
		items: [] as AddToCartResponse[],
		count: 0 as number
	} ),

	actions: {
		async fetchCart ( userId: string )
		{
			try
			{
				const response = await AddToCartService.retrievedData( userId )
				this.items = response?.data ?? []
				this.count = this.items.length
			} catch ( err )
			{
				console.error( "Failed to fetch cart:", err )
				this.items = []
				this.count = 0
			}
		}
	}
} )