import type {
	CustomerReportRow,
	EnrichedReportRecord,
	ProductReportRow,
	ReportFilterState,
	ReportKpiSummary,
	ReportSheetKey,
} from '../types/report'

function escapeXml(value: unknown): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;')
}

function escapeCsvCell(value: unknown): string {
	return `"${String(value ?? '').replaceAll('"', '""')}"`
}

function formatDateDisplay(iso: string): string {
	if (!iso) return '—'
	const [y, m, d] = iso.slice(0, 10).split('-')
	return y && m && d ? `${d}/${m}/${y}` : iso
}

function buildCell(
	value: string | number,
	styleId: string,
	type: 'String' | 'Number' = 'String',
): string {
	return `<Cell ss:StyleID="${styleId}"><Data ss:Type="${type}">${escapeXml(value)}</Data></Cell>`
}

function statusStyleId(status: string): string {
	const s = status.toUpperCase()
	if (['DELIVERED', 'COMPLETED', 'PAID', 'RETURNING'].includes(s)) return 'StatusSuccess'
	if (['PENDING', 'PROCESSING', 'SHIPPING', 'UNPAID', 'NEW'].includes(s)) return 'StatusWarning'
	if (['CANCELLED', 'FAILED', 'REFUNDED'].includes(s)) return 'StatusError'
	return 'DataLeft'
}

function buildSheetXml(name: string, title: string, subtitle: string, headers: string[], rows: string[]): string {
	const safeName = escapeXml(name.slice(0, 31))
	const mergeAcross = Math.max(0, headers.length - 1)
	const headerCells = headers.map((h) => buildCell(h, 'Header')).join('')
	return `
  <Worksheet ss:Name="${safeName}">
    <Table>
      <Row ss:Height="28">
        <Cell ss:MergeAcross="${mergeAcross}" ss:StyleID="BannerTitle"><Data ss:Type="String">${escapeXml(title)}</Data></Cell>
      </Row>
      <Row ss:Height="20">
        <Cell ss:MergeAcross="${mergeAcross}" ss:StyleID="BannerSub"><Data ss:Type="String">${escapeXml(subtitle)}</Data></Cell>
      </Row>
      <Row ss:Height="8" />
      <Row ss:Height="24">${headerCells}</Row>
      ${rows.join('\n      ')}
    </Table>
  </Worksheet>`
}

export function exportReportsExcel(params: {
	sheets: ReportSheetKey[]
	records: EnrichedReportRecord[]
	products: ProductReportRow[]
	customers: CustomerReportRow[]
	kpis: ReportKpiSummary
	filters: ReportFilterState
}) {
	const { sheets, records, products, customers, kpis, filters } = params
	const todayIso = new Date().toISOString().slice(0, 10)
	const dateRange = `${filters.startDate ? formatDateDisplay(filters.startDate) : 'All'} to ${filters.endDate ? formatDateDisplay(filters.endDate) : formatDateDisplay(todayIso)}`
	const subtitle = `Generated: ${formatDateDisplay(todayIso)} | Date Range: ${dateRange} | Status: ${filters.status} | Payment: ${filters.payment}`

	const worksheets: string[] = []

	if (sheets.includes('summary')) {
		const kpiRows: Array<[string, number, string, string, boolean]> = [
			['Total Revenue', kpis.totalRevenue, 'Financial', 'Excludes cancelled orders', true],
			['Total Orders', kpis.totalOrders, 'Operations', 'Unique filtered orders', false],
			['Completed Orders', kpis.completedOrders, 'Fulfillment', 'Delivered orders', false],
			['Pending Orders', kpis.pendingOrders, 'Fulfillment', 'Pending or processing', false],
			['Cancelled Orders', kpis.cancelledOrders, 'Fulfillment', 'Voided or failed', false],
			['Total Customers', kpis.uniqueCustomers, 'Audience', 'Unique buyers in period', false],
			['Total Products', kpis.uniqueProducts, 'Catalog', 'Products in store catalog', false],
			['Average Order Value', kpis.averageOrderValue, 'Financial', 'Revenue / active orders', true],
		]
		const rows = kpiRows.map(([metric, val, cat, note, isMoney], idx) => {
			const rowStyle = idx % 2 === 1 ? 'DataAlt' : 'DataLeft'
			const valStyle = isMoney ? 'Currency' : 'Number'
			return `<Row ss:Height="20">${buildCell(metric, rowStyle)}${buildCell(Number(val.toFixed(2)), valStyle, 'Number')}${buildCell(cat, rowStyle)}${buildCell(note, rowStyle)}</Row>`
		})
		worksheets.push(
			buildSheetXml(
				'Executive Summary',
				'TOLA RETAIL — EXECUTIVE REPORT SUMMARY',
				subtitle,
				['Metric', 'Value', 'Category', 'Notes'],
				rows,
			),
		)
	}

	if (sheets.includes('sales')) {
		const rows = records.map((r, idx) => {
			const alt = idx % 2 === 1 ? 'DataAlt' : 'DataLeft'
			return `<Row ss:Height="20">${buildCell(idx + 1, 'Number', 'Number')}${buildCell(formatDateDisplay(r.date), alt)}${buildCell(r.orderNumber, alt)}${buildCell(r.customerName, alt)}${buildCell(r.productName, alt)}${buildCell(r.quantity, 'Number', 'Number')}${buildCell(Number(r.unitPrice.toFixed(2)), 'Currency', 'Number')}${buildCell(Number(r.totalAmount.toFixed(2)), 'Currency', 'Number')}${buildCell(r.paymentMethod, alt)}${buildCell(r.paymentStatus, statusStyleId(r.paymentStatus))}${buildCell(r.orderStatus, statusStyleId(r.orderStatus))}</Row>`
		})
		const totalQty = records.reduce((s, r) => s + r.quantity, 0)
		const totalSum = records.reduce((s, r) => s + r.totalAmount, 0)
		rows.push(
			`<Row ss:Height="22">${buildCell('', 'Total')}${buildCell('', 'Total')}${buildCell('TOTAL', 'Total')}${buildCell(`${records.length} items`, 'Total')}${buildCell('', 'Total')}${buildCell(totalQty, 'TotalNum', 'Number')}${buildCell('', 'Total')}${buildCell(Number(totalSum.toFixed(2)), 'TotalCurrency', 'Number')}${buildCell('', 'Total')}${buildCell('', 'Total')}${buildCell('', 'Total')}</Row>`,
		)
		worksheets.push(
			buildSheetXml(
				'Sales Report',
				'TOLA RETAIL — SALES REPORT',
				subtitle,
				['No.', 'Date', 'Order No.', 'Customer', 'Product', 'Qty', 'Unit Price', 'Total Amount', 'Payment Method', 'Payment Status', 'Order Status'],
				rows,
			),
		)
	}

	if (sheets.includes('orders')) {
		const rows = records.map((r, idx) => {
			const alt = idx % 2 === 1 ? 'DataAlt' : 'DataLeft'
			return `<Row ss:Height="20">${buildCell(idx + 1, 'Number', 'Number')}${buildCell(r.orderNumber, alt)}${buildCell(r.customerName, alt)}${buildCell(r.customerPhone || '—', alt)}${buildCell(r.deliveryAddress || '—', alt)}${buildCell(formatDateDisplay(r.date), alt)}${buildCell(r.paymentMethod, alt)}${buildCell(r.paymentStatus, statusStyleId(r.paymentStatus))}${buildCell(r.orderStatus, statusStyleId(r.orderStatus))}${buildCell(Number(r.totalAmount.toFixed(2)), 'Currency', 'Number')}</Row>`
		})
		worksheets.push(
			buildSheetXml(
				'Order Report',
				'TOLA RETAIL — ORDER REPORT',
				subtitle,
				['No.', 'Order No.', 'Customer', 'Phone', 'Delivery Address', 'Order Date', 'Payment Method', 'Payment Status', 'Order Status', 'Total Amount'],
				rows,
			),
		)
	}

	if (sheets.includes('products')) {
		const rows = products.map((p, idx) => {
			const alt = idx % 2 === 1 ? 'DataAlt' : 'DataLeft'
			return `<Row ss:Height="20">${buildCell(idx + 1, 'Number', 'Number')}${buildCell(p.productName, alt)}${buildCell(p.sku, alt)}${buildCell(p.category, alt)}${buildCell(p.quantitySold, 'Number', 'Number')}${buildCell(p.availableStock, 'Number', 'Number')}${buildCell(Number(p.unitPrice.toFixed(2)), 'Currency', 'Number')}${buildCell(Number(p.totalRevenue.toFixed(2)), 'Currency', 'Number')}</Row>`
		})
		worksheets.push(
			buildSheetXml(
				'Product Report',
				'TOLA RETAIL — PRODUCT REPORT',
				subtitle,
				['No.', 'Product Name', 'SKU', 'Category', 'Qty Sold', 'Stock', 'Unit Price', 'Total Revenue'],
				rows,
			),
		)
	}

	if (sheets.includes('customers')) {
		const rows = customers.map((c, idx) => {
			const alt = idx % 2 === 1 ? 'DataAlt' : 'DataLeft'
			return `<Row ss:Height="20">${buildCell(idx + 1, 'Number', 'Number')}${buildCell(c.customerName, alt)}${buildCell(c.phone || '—', alt)}${buildCell(c.totalOrders, 'Number', 'Number')}${buildCell(Number(c.totalSpent.toFixed(2)), 'Currency', 'Number')}${buildCell(formatDateDisplay(c.lastOrderDate), alt)}${buildCell(c.customerType, statusStyleId(c.customerType))}</Row>`
		})
		worksheets.push(
			buildSheetXml(
				'Customer Report',
				'TOLA RETAIL — CUSTOMER REPORT',
				subtitle,
				['No.', 'Customer Name', 'Phone', 'Total Orders', 'Total Spent', 'Last Order Date', 'Segment'],
				rows,
			),
		)
	}

	if (sheets.includes('payments')) {
		const rows = records.map((r, idx) => {
			const alt = idx % 2 === 1 ? 'DataAlt' : 'DataLeft'
			return `<Row ss:Height="20">${buildCell(idx + 1, 'Number', 'Number')}${buildCell(r.txnId || '—', alt)}${buildCell(r.orderNumber, alt)}${buildCell(r.customerName, alt)}${buildCell(r.paymentMethod, alt)}${buildCell(formatDateDisplay(r.date), alt)}${buildCell(Number(r.totalAmount.toFixed(2)), 'Currency', 'Number')}${buildCell(r.paymentStatus, statusStyleId(r.paymentStatus))}</Row>`
		})
		worksheets.push(
			buildSheetXml(
				'Payment Report',
				'TOLA RETAIL — PAYMENT REPORT',
				subtitle,
				['No.', 'Transaction ID', 'Order No.', 'Customer', 'Payment Method', 'Date', 'Amount', 'Transaction Status'],
				rows,
			),
		)
	}

	const workbook = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal"><Font ss:FontName="Calibri" ss:Size="11" ss:Color="#181D17"/></Style>
    <Style ss:ID="BannerTitle"><Font ss:FontName="Calibri" ss:Size="14" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#14532D" ss:Pattern="Solid"/><Alignment ss:Vertical="Center" ss:Indent="1"/></Style>
    <Style ss:ID="BannerSub"><Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#14532D"/><Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/><Alignment ss:Vertical="Center" ss:Indent="1"/></Style>
    <Style ss:ID="Header"><Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#15803D" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/></Style>
    <Style ss:ID="DataLeft"><Alignment ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
    <Style ss:ID="DataAlt"><Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
    <Style ss:ID="Number"><Alignment ss:Horizontal="Center" ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
    <Style ss:ID="Currency"><NumberFormat ss:Format="$#,##0.00"/><Alignment ss:Horizontal="Right" ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
    <Style ss:ID="StatusSuccess"><Font ss:Bold="1" ss:Color="#065F46"/><Interior ss:Color="#D1FAE5" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/></Style>
    <Style ss:ID="StatusWarning"><Font ss:Bold="1" ss:Color="#92400E"/><Interior ss:Color="#FEF3C7" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/></Style>
    <Style ss:ID="StatusError"><Font ss:Bold="1" ss:Color="#991B1B"/><Interior ss:Color="#FEE2E2" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/></Style>
    <Style ss:ID="Total"><Font ss:Bold="1" ss:Color="#14532D"/><Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
    <Style ss:ID="TotalNum"><Font ss:Bold="1" ss:Color="#14532D"/><Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/></Style>
    <Style ss:ID="TotalCurrency"><Font ss:Bold="1" ss:Color="#14532D"/><Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/><NumberFormat ss:Format="$#,##0.00"/><Alignment ss:Horizontal="Right" ss:Vertical="Center"/></Style>
  </Styles>
  ${worksheets.join('\n')}
</Workbook>`

	const blob = new Blob([workbook], { type: 'application/vnd.ms-excel;charset=utf-8' })
	const url = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = url
	link.download = `TolaRetail_Report_${todayIso}.xls`
	document.body.appendChild(link)
	link.click()
	link.remove()
	URL.revokeObjectURL(url)
}

export function exportRowsCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
	const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')
	const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
	const url = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = url
	link.download = filename
	document.body.appendChild(link)
	link.click()
	link.remove()
	URL.revokeObjectURL(url)
}
