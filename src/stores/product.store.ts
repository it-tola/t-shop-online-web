import { defineStore } from "pinia";
import type { ProductResponse } from "../types/Product";
import { getAllProduct, filterProducts } from "../services/productService";
import type { ProductFilterResponse } from "../types/ProductFilter";

export const useProductStore = defineStore("product", {
  state: () => ({
    productDetail: null as ProductResponse | null,
    productResponse: [] as ProductResponse[],
    loading: false,
    loadingDetail: false,
    productFilterResponse: [] as ProductFilterResponse[],
  }),

  actions: {
    setProductResponse(productResponse: ProductResponse[]) {
      this.productResponse = [...productResponse];
    },

    setProductDetail(product: ProductResponse | null) {
      this.productDetail = product;
    },

    setProductFilterResponse(productFilterResponse: ProductFilterResponse[]) {
      this.productFilterResponse = [...productFilterResponse];
    },

    async fetchAllProduct() {
      this.loading = true;
      try {
        const response = await getAllProduct();
        this.setProductResponse(response.data);
      } catch (error) {
        console.log(error);
      } finally {
        this.loading = false;
      }
    },

    // Now writes to productDetail, not productResponse.
    async filterProduct(productId: string) {
      this.loadingDetail = true;

      try {
        const response = await getAllProduct();

        const matched =
          response.data.find((product) => product.id === productId) ?? null;

        this.setProductDetail(matched);
      } catch (error) {
        console.log(error);
      } finally {
        this.loadingDetail = false;
      }
    },
    async fetchProductByCategoryId(categoryId: string) {
      this.loading = true;
      try {
        const response = await getAllProduct();
        const filterCategoryId = response.data.filter(
          (product) =>
            product.categoryId === categoryId &&
            product.id !== this.productDetail?.id,
        );
        this.setProductResponse(filterCategoryId);
      } catch (error) {
        console.log(error);
      } finally {
        this.loading = false;
      }
    },
    async handleFilterProducts(search: string) {
      this.loading = true;
      try {
        const response = await filterProducts(search);
        return response; // full ProductFilterResponse
      } catch (error) {
        console.error("Error filtering products:", error);
        throw error;
      } finally {
        this.loading = false;
      }
    },
  },
});
