export type CategoryId = 'bar' | 'food' | 'wine' | 'soup' | 'pizza' | 'fish'

export interface Category {
  id: CategoryId
  label: string
}

export interface MenuItem {
  id: string
  categoryId: string   // was a fixed union; real backend categories are dynamic
  name: string
  price: number
  thumbnail: string
}

export type LineBadgeTone = 'discount' | 'note'

export interface OrderLineBadge {
  label: string
  tone: LineBadgeTone
}

export interface OrderLine {
  id: string
  name: string
  price: number
  quantity?: number
  barcode?: string
  productId?: string
  badge?: OrderLineBadge
}

export interface OrderTotals {
  subtotal: number
  discount: number
  serviceCharge: number
  tax: number
  total: number
}
