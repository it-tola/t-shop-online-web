export interface ProductRequest
{
	brandId: String;
	name: String;
	categoryId: String;
	colourIds: String;
	description: String;
}
export interface ProductReponse
{
	message: string;
	id: string;
	name: string;
	barCode?: string;
	description: string;
	availableStock: number;
	salePrice?: number;
	discountPrice?: number;

	brandId: string;
	brandName: string;

	colourIds: string[];
	colourNames: string[];

	categoryId: string;
	categoryName: string;

	isActive: boolean;
	thumbnail?: string;

	createdDate: string;
	updatedAt: string;
}

export interface PageResponse<T>
{
	success: boolean;
	status: number;
	message: string;

	content: T[];

	number: number;
	size: number;
	totalPage: number;
	totalElements: number;
	hasNext: boolean;
	hasPrevious: boolean;
	timeStamp: string;
}