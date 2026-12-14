export interface ReviewCreateRequest {
    productId: string;
    rating: number;
    comment: string;
}
export interface Review {
    id: string
    productId: string
    userDisplayName: string
    rating: number
    comment: string
    verifiedPurchase: boolean
    helpfulCount: number
    createdAt: string
    replies?: ReviewReply[]
}

export interface ReviewReply {
    id: string
    reviewId: string
    userDisplayName: string
    comment: string
    createdAt: string
}

export interface ProductReviewSummary {
    averageRating: number
    totalReviews: number
    ratingDistribution: Record<string, number> | number[]
}

export interface ProductReviewPage {
    success: boolean
    status: number
    message: string
    content: Review[]
    number: number
    size: number
    totalPage: number
    totalElements: number
    hasNext: boolean
    hasPrevious: boolean
    timeStamp: string
}
