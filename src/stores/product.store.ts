import { defineStore } from "pinia";
import type { ProductResponse } from "../types/Product";
import { getAllProduct } from "../services/productService";

export const useProductStore = defineStore( "product", {
	state: () => ( {
		productResponse: [] as ProductResponse[],
		loading: false,
	} ),

	actions: {
		setProductResponse ( productResponse: ProductResponse[] )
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
		async fetchProductByCategoryId ( categoryId: string )
		{
			this.loading = true;
			try
			{
				const response = await getAllProduct();
				const filterCategoryId = response.data.filter( product => product.categoryId === categoryId );
				this.setProductResponse( filterCategoryId );
			} catch ( error )
			{
				console.log( error );
			} finally
			{
				this.loading = false;
			}
		}
	},
} );