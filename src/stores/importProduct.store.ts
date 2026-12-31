import { defineStore } from "pinia";
import type {
  ImportProductResponse,
  PagedResponse,
} from "../types/importProduct.ts";
import * as ImportProductresponseService from "../services/importProductService.ts";

export const useImportProductResponse = defineStore("importProductResponse", {
  state: () => ({
    importProductResponse: [] as ImportProductResponse[],
    totalPages: 1,
    totalElements: 0,
    currentPage: 0,
    pageSize: 10,
  }),
  actions: {
    /**
     * @param page 0-indexed page number (matches the API's `number` field)
     * @param size page size
     */
    async handleGetAllImportProductresponse(
      page: number = 0,
      size: number = 10,
    ) {
      const response = await ImportProductresponseService.getImportProduct(
        page,
        size,
      );
      this.importProductResponse = response ? (response.content ?? []) : [];

      this.totalPages = response?.totalPage ?? 1;
      this.totalElements =
        response?.totalElements ?? this.importProductResponse.length;
      this.currentPage = response?.number ?? page;
      this.pageSize = response?.size ?? size;
    },
    async handleUploadImageProductImage(productId: string, files: File[]) {
      const response = await ImportProductresponseService.uploadProductImages(
        productId,
        files,
      );
      return response;
    },
  },
});
