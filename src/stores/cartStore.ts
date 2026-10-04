import { defineStore } from "pinia"
import type { AddToCartResponse, AddToCartRequest } from "../types/addToCart"
import * as AddToCartService from "../services/addToCartService"

export const useCartStore = defineStore( "cart", {
	state: () => ( {
		items: [] as AddToCartResponse[],
		count: 0 as number
	} ),

	actions: {
		async fetchCart ( userId: string )
		{
			if ( !userId ) return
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
		},

		async addToCart ( productId: string, quantity = 1, userId?: string )
		{
			let resolvedUserId = userId
			if ( !resolvedUserId )
			{
				const raw = localStorage.getItem( "auth_session" ) || sessionStorage.getItem( "auth_session" )
				if ( raw )
				{
					try
					{
						resolvedUserId = JSON.parse( raw )?.user?.id
					} catch {}
				}
			}

			if ( !resolvedUserId )
			{
				throw new Error( "Please log in to add items to your cart." )
			}

			const payload: AddToCartRequest = {
				userId: resolvedUserId,
				productId,
				quantity
			}

			const response = await AddToCartService.AddToCart( payload )
			await this.fetchCart( resolvedUserId )
			return response
		},

		clearCart ()
		{
			this.items = []
			this.count = 0
		}
	}
} )