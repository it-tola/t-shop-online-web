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