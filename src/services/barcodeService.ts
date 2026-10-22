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

export async function submitBarcodeScan(payload: BarcodeScanRequest): Promise<BarcodeScanResponse> {
  return await api<BarcodeScanResponse>("/barCodeScan", {
    method: "POST",
    body: JSON.stringify(payload)
  })
}

