import { defineStore } from "pinia";
import type { DeliverySettingResponse } from "../types/deliverySetting";
import * as DeliverySettingService from "../services/deliverySettingService"
export const useDeliverySettingStore = defineStore( "delivery", {
	state: () => ( {
		item: [] as DeliverySettingResponse[]
	} ),
	actions: {
		async getDeliveySettingStore ()
		{
			try
			{
				const response = await DeliverySettingService.getDeliverySettingService();
				this.item = response?.data
				console.log( "Response", this.item )
			} catch ( err )
			{
				console.error( "Failed to fetch cart:", err )
				this.item = []
			}
		},
		async getDeliveryMethodUserViewerStore ()
		{
			try
			{
				const response = await DeliverySettingService.getDeliveryMethodUserviewer();
				this.item = response?.data
				console.log( "Response", this.item )
			} catch ( err )
			{
				console.error( "Failed to fetch cart:", err )
				this.item = []
			}
		},
		async updateStatusDeliveryMethodStore ( id: string )
		{
			try
			{
				const response = await DeliverySettingService.updateStatusDekiveryMethod( id );
				this.item = response?.data
				console.log( "Response", this.item )
				return response
			} catch ( err )
			{
				console.error( "Failed to update status:", err )
				this.item = []
			}
		}
	}
} )