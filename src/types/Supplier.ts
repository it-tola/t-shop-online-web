export
	interface SupplierForm
{
	supplierName: string
	supplierGender: string
	supplierPhone: string
	supplierAddress: string
	supplierCity: string
	supplierState: string
	supplierZip: string
	supplierCountry: string
	supplierStatus: 'active' | 'inactive'
}