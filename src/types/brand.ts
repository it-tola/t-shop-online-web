export interface BrandRequest
{
	name: String;
	slug: String;
	description: String;
}

export interface BrandResponse
{
	name: String;
	slug: String;
	description: String;
	id: String;
	isActive: Boolean;
	createdAt: Date;
	updatedAt: Date;
	message: string;
}

export interface FormErrors
{
	name: string
	slug: string
	description: string
}