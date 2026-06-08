export interface SupplierForm
{
	supplierName: string
	supplierGender: String
	supplierPhone: string
	supplierAddress: string
	supplierCity: string
	supplierState: string
	supplierZip: string
	supplierCountry: string
	supplierStatus: 'active' | 'inactive'
}