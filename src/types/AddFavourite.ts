type UUID = string;
export interface AddFavouriteResponse
{
	id: UUID;
	productID: UUID;
	productName: string;
	userId: UUID;
	availbleStock: number;
	salePrice: number;
	discountPrice: number;
	productDescription: string;
	message: string;
	thumbnail: string;
	isActive: boolean
}

export interface AddFavouriteRequest
{
	productId: UUID;
	userId: UUID;
}