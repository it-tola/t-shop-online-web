type UUID = string;

export interface ImportProductRequest {
  stockQuantity: number;
  importPrice: number;
  supplierId: UUID;
  productId: UUID;
}

export interface ImportProductResponse {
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

export interface FormImportProductErrors {
  stockQuantity: string;
  importPrice: string;
  supplierId: string;
  productId: string;
}

export interface PagedResponse<T> {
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

export interface IuploadImageProductResponse {
  id: string;
  productId: string;
  url: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IuploadImageProductImageRequest {
  productId: string;
  url: string[];
}
