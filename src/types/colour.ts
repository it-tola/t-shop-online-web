export interface FormError
{
	name: string;
	slug: string;
	description: string;
}

export interface FormColourRequest
{
	name: string;
	slug: string;
	description: string;
}

export interface ColourResponse
{
	id: string;
	name: string;
	slug: string;
	description: string;
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
}
