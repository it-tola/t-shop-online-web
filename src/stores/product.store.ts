import { defineStore } from "pinia";
import type { ProductResponse } from "../types/Product";
import { getAllProduct } from "../services/productService";

export const useProductStore = defineStore( "product", {
	state: () => ( {
		// The single product shown on the detail page
		productDetail: null as ProductResponse | null,
		// Category/recommendation list ONLY — no longer shared with productDetail
		productResponse: [] as ProductResponse[],
		loading: false,
		loadingDetail: false,
	} ),

	actions: {
		setProductResponse ( productResponse: ProductResponse[] )
		{
			this.productResponse = [ ...productResponse ];
		},

		setProductDetail ( product: ProductResponse | null )
		{
			this.productDetail = product;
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

		// Now writes to productDetail, not productResponse.
		async filterProduct ( productId: string )
		{
			this.loadingDetail = true;

			try
			{
				const response = await getAllProduct();

				const matched = response.data.find(
					product => product.id === productId
				) ?? null;

				this.setProductDetail( matched );
			} catch ( error )
			{
				console.log( error );
			} finally
			{
				this.loadingDetail = false;
			}
		},

		// Still writes to productResponse (recommendations grid),
		// and excludes the current detail product from its own list.
		async fetchProductByCategoryId ( categoryId: string )
		{
			this.loading = true;
			try
			{
				const response = await getAllProduct();
				const filterCategoryId = response.data.filter(
					product =>
						product.categoryId === categoryId &&
						product.id !== this.productDetail?.id
				);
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