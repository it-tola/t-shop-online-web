import { api } from "./api";
import type {
  ProductReviewPage,
  ProductReviewSummary,
  ReviewCreateRequest,
  ReviewReply,
} from "../types/ProductReview";

export function getProductReviewSummary(
  productId: string,
): Promise<ProductReviewSummary> {
  return api<ProductReviewSummary>(
    `/products/${encodeURIComponent(productId)}/reviews/summary`,
  );
}

export function getMessageProductReviews(
  productId: string,
  page = 0,
  size = 10,
): Promise<ProductReviewPage> {
  return api<ProductReviewPage>(
    `/products/${encodeURIComponent(productId)}/reviews?page=${page}&size=${size}&sort=createdAt,desc`,
  );
}

export function createReview(
  productId: string,
  review: ReviewCreateRequest,
): Promise<unknown> {
  return api(`/products/${encodeURIComponent(productId)}/reviews`, {
    method: "POST",
    body: JSON.stringify({
      productId,
      rating: review.rating,
      comment: review.comment,
    }),
  });
}

export function createReviewReply(
  productId: string,
  reviewId: string,
  comment: string,
): Promise<ReviewReply> {
  return api<ReviewReply>(
    `/products/${encodeURIComponent(productId)}/reviews/${encodeURIComponent(reviewId)}/replies`,
    {
      method: "POST",
      body: JSON.stringify({ comment }),
    },
  );
}

export function voteReviewHelpful(
  productId: string,
  reviewId: string,
  helpful: boolean,
): Promise<unknown> {
  return api(
    `/products/${encodeURIComponent(productId)}/reviews/${encodeURIComponent(reviewId)}/helpful`,
    {
      method: "POST",
      body: JSON.stringify({ helpful }),
    },
  );
}
