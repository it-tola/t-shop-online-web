export type ReportCategory = 'sales' | 'orders' | 'products' | 'customers' | 'payments'

export type ReportPreset =
	| 'today'
	| 'yesterday'
	| '7d'
	| '30d'
	| 'thisMonth'
	| 'lastMonth'
	| 'all'

export type ReportSheetKey =
	| 'summary'
	| 'sales'
	| 'orders'
	| 'products'
	| 'customers'
	| 'payments'

export interface ReportFilterState {
	startDate: string
	endDate: string
	status: string
	payment: string
	category: string
	search: string
	preset: ReportPreset
}

export interface EnrichedReportRecord {
	key: string
	orderId: string
	orderNumber: string
	txnId: string
	date: string
	customerName: string
	customerPhone: string
	deliveryAddress: string
	productId: string
	productName: string
	sku: string
	category: string
	quantity: number
	unitPrice: number
	totalAmount: number
	paymentMethod: string
	paymentStatus: string
	orderStatus: string
}

export interface ProductReportRow {
	sku: string
	productName: string
	category: string
	quantitySold: number
	availableStock: number
	unitPrice: number
	totalRevenue: number
}

export interface CustomerReportRow {
	customerKey: string
	customerName: string
	phone: string
	totalOrders: number
	totalSpent: number
	lastOrderDate: string
	customerType: 'New' | 'Returning'
}

export interface ReportKpiSummary {
	totalRevenue: number
	totalOrders: number
	completedOrders: number
	pendingOrders: number
	cancelledOrders: number
	uniqueCustomers: number
	uniqueProducts: number
	averageOrderValue: number
}
