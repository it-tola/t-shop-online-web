type UUID = string;
export interface AddToCartResponse
{
	id: UUID;
	cartId: UUID;
	quantity: number;
	isActive: boolean;
	productId: UUID;
	productName: string;
	availableStock?: number;
	salePrice: number;
	thumbnail: string;
	productDescription: string;

}

export interface AddToCartRequest
{
	userId: UUID;
	productId: UUID;
	quantity: number;
}