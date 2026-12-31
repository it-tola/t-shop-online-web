export interface SupplierForm {
  supplierName: string;
  supplierGender: String;
  supplierPhone: string;
  supplierAddress: string;
  supplierCity: string;
  supplierState: string;
  supplierZip: string;
  supplierCountry: string;
  supplierStatus: "active" | "inactive";
}

export interface SupplierReponse {
  id: string;
  supplierName: string;
  supplierGender: number;
  supplierPhoneNumber: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SupplierRequest {
  supplierName: string;
  supplierGender: 0 | 1;
  supplierPhoneNumber: string;
}

export interface FormErrors {
  supplierName: string;
  supplierGender: string;
  supplierPhone: string;
}
