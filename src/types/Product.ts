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
	id: String;
	name: string;
	barCode: String;
	description: String;
	availableStock: Number;
	salePrice: Number;
	disCountPrice: Number;
	brandId: String;
	brandName: String;
	colourIds: Array<String>;
	colourNames: Array<String>;
	categoryId: String;
	categoryName: String;
	isActive: Boolean;
	thumbnail: string;
	createdAt: Date;
	updatedAt: Date;
}