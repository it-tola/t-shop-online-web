import { api } from "./api"
import type { SingleResponse } from "../types/auth"

export interface BarcodeScanRequest {
  productId: string
  barcode: string[]
}

export interface BarcodeScanResponse {
  success?: boolean
  message?: string
  status?: number
  data?: any
}

export interface BarcodeProductData {
  id: string
  barcode: string[]
  isActive: boolean
  productId: string
  productName: string
  status: string
  createdAt?: string
  updatedAt?: string
}

export interface BarcodeFindResponse {
  success: boolean
  status: number
  message: string
  data: BarcodeProductData
  timeStamp?: string
}

export async function submitBarcodeScan(payload: BarcodeScanRequest): Promise<BarcodeScanResponse> {
  return await api<BarcodeScanResponse>("/barCodeScan", {
    method: "POST",
    body: JSON.stringify(payload)
  })
}

export async function findProductByBarcode(barcode: string): Promise<BarcodeFindResponse> {
  return await api<BarcodeFindResponse>(`/barCodeScan/find/${encodeURIComponent(barcode.trim())}`, {
    method: "GET"
  })
}

