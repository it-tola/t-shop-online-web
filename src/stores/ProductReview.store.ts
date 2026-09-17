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
            const response = await import("../services/ProductReviewsService").then(module => module.createReview(productId, review));
            this.productReviewPage = response;
        },
        async getMessageProductReviews(productId: string) {
            const response = await import("../services/ProductReviewsService").then(module => module.getMessageProductReviews(productId));
            this.productReviewPage = response;
        }
    }
})