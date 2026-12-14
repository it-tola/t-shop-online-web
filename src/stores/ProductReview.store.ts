import { defineStore } from "pinia";
import type { ProductReviewPage, ReviewCreateRequest } from "../types/ProductReview";

export const useProductReviewStore = defineStore("productReview", {
    state: () => {
        return {
            productReviewPage: null as ProductReviewPage | null,
        }
    },
    actions: {
        async createReview(productId: string, review: ReviewCreateRequest) {
            await import("../services/ProductReviewsService").then(module => module.createReview(productId, review));
        },
        async getMessageProductReviews(productId: string, page = 0, size = 10) {
            const response = await import("../services/ProductReviewsService").then(module => module.getMessageProductReviews(productId, page, size));
            this.productReviewPage = response;
            return response;
        }
    }
})
