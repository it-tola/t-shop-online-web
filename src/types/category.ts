export interface CategoryRequest {
	name: string;
	slug: string;
	description: string;
}

export interface CategoryResponse {
	id: string;
	name: string;
	message: string;
	slug: string;
	description: string;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface FormErrors {
	name: string
	slug: string
	description: string
}

export interface CategorysaleReport {
	categoryName: String;
	total: Number;
	percentage: Number;
}