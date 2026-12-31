export interface BarcodeScanRequest {
  productId: string;
  barcode: string[];
}

export interface BarcodeScanResponse {
  success?: boolean;
  message?: string;
  status?: number;
  data?: any;
}

export interface BarcodeProductData {
  id: string;
  barcode: string[];
  isActive: boolean;
  productId: string;
  productName: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BarcodeFindResponse {
  success: boolean;
  status: number;
  message: string;
  data: BarcodeProductData;
  timeStamp?: string;
}

export interface ScanResult {
  id: string;
  image: string;
  name: string;
  category: string;
  confidence: number;
  price?: string;
  rating?: number;
  timestamp: Date;
}

export interface ScanHistoryItem {
  id: string;
  image: string;
  name: string;
  timestamp: Date;
}
