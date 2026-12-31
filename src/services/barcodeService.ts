import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type {
  BarcodeFindResponse,
  BarcodeScanRequest,
  BarcodeScanResponse,
} from "../types/barcode";

export async function submitBarcodeScan(
  payload: BarcodeScanRequest,
): Promise<BarcodeScanResponse> {
  return await api<BarcodeScanResponse>("/barCodeScan", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function findProductByBarcode(
  barcode: string,
): Promise<BarcodeFindResponse> {
  return await api<BarcodeFindResponse>(
    `/barCodeScan/find/${encodeURIComponent(barcode.trim())}`,
    {
      method: "GET",
    },
  );
}
