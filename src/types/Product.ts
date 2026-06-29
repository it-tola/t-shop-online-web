export interface ProductRequest
{
	name: string;
	description: string;
	brandId: string;
	image: File | null;
	categoryId: string;
	colourIds: string[];
}
// export interface ProductReponse
// {
// 	message: string;
// 	id: string;
// 	name: string;
// 	barCode?: string;
// 	description: string;
// 	availableStock: number;
// 	salePrice?: number;
// 	discountPrice?: number;

// 	brandId: string;
// 	brandName: string;

// 	colourIds: string[];
// 	colourNames: string[];

// 	categoryId: string;
// 	categoryName: string;

// 	isActive: boolean;
// 	thumbnail?: string;

// 	createdDate: string;
// 	updatedAt: string;
// }

export interface ColourDto
{
	id: string
	name: string
}

export interface ProductImage
{
	id: string
	productId: string | null
	url: string
}

export interface ProductResponse
{
	message: string
	id: string
	name: string
	barCode?: string
	description: string
	availableStock: number
	salePrice?: number
	discountPrice?: number

	brandId: string
	brandName: string

	colourIds: string[] | null
	colourDto: ColourDto[]

	productImages: ProductImage[]

	categoryId: string
	categoryName: string

	isActive: boolean
	thumbnail?: string

	createdDate: string
	updatedAt: string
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

export interface FormErrors
{
	name: string
	brandId: string
	categoryId: string
	colourIds: String
	description: String
	image: File | null;
}
