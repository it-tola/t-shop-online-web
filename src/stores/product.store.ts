import { defineStore } from "pinia";
import type { ProductReponse } from "../types/Product";
import { getAllProduct } from "../services/productService";

export const useProductStore = defineStore( "product", {
	state: () => ( {
		productResponse: [] as ProductReponse[],
		loading: false,
	} ),

	actions: {
		setProductResponse ( productResponse: ProductReponse[] )
		{
			this.productResponse = [ ...productResponse ];
		},

		async fetchAllProduct ()
		{
			this.loading = true;
			try
			{
				const response = await getAllProduct();
				this.setProductResponse( response.data );
			} catch ( error )
			{
				console.log( error );
			} finally
			{
				this.loading = false;
			}
		},

		async filterProduct ( productId: string )
		{
			this.loading = true;

			try
			{
				const response = await getAllProduct();

				const filteredProduct = response.data.filter(
					product => product.id === productId
				);

				this.setProductResponse( filteredProduct );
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