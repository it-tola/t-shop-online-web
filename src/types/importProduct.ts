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
	stockQunatity: number;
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
	stockQunatity: number;
	importPrice: number;
	supplierId: UUID;
	productId: UUID;
}