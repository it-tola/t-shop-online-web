import { api } from "./api";
import type { ReviewCreateRequest, ProductReviewPage } from "../types/ProductReview";

export async function createReview(productId: string, review: ReviewCreateRequest): Promise<ProductReviewPage> {
    return await api<ProductReviewPage>(`/products/${productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(review)
    })
}

export async function getMessageProductReviews(productId: string): Promise<ProductReviewPage> {
    return await api<ProductReviewPage>(`/products/${productId}/reviews`, {
        method: 'GET'
    })
}