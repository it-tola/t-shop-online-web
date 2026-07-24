type UUID = string;

export interface ImportProductRequest
{
	stockQuantity: number;
	importPrice: number;
	supplierId: UUID;
	productId: UUID;
}

export interface ImportProductResponse
{
	id: UUID;
	supplierId: UUID;
	supplierName: string;
	supplierGender: number;
	stockQuantity: number;
	importPrice: number;
	productId: UUID;
	productName: string;
	supplierPhoneNumber: string;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface FormImportProductErrors
{
	stockQuantity: string;
	importPrice: string;
	supplierId: string;
	productId: string;
}