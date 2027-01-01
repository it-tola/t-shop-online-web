export interface AssetItem {
  id: string;
  name: string;
  progress: number;
  status: "uploading" | "waiting" | "done" | "error";
  previewUrl?: string;
  imageId?: string;
  url?: string;
  label: string;
  file: File;
}

export interface ReportTransaction {
  id: string;
  date: string;
  customer: { name: string; avatar: string; initials: string; color: string };
  items: string;
  total: string;
  status: "DELIVERED" | "RETURNED" | "IN TRANSIT" | "PENDING";
  method: string;
}

export interface DailyReportItem {
  dateKey: string;
  label: string;
  fullDate: string;
  dayName: string;
  shortDay: string;
  monthShort: string;
  dayNumber: number;
  amount: number;
  ordersCount: number;
  itemsCount: number;
  percentOfTotal: number;
}

export interface ScannedSaleItem {
  id: string;
  productId: string;
  name: string;
  barcode: string;
  status: string;
  price: number;
  quantity: number;
  thumbnail?: string;
}

export interface CredentialRow {
  id: string;
  icon: "security" | "smartphone" | "mail" | "hub" | "password";
  title: string;
  subtitle?: string;
  value?: string;
  valueMuted?: boolean;
  verified?: boolean;
}

export interface ToggleRow {
  id: "bio" | "seamless" | "walletPin";
  icon: "fingerprint" | "bolt" | "payments";
  titleKey: string;
  subtitleKey: string;
  toastLabelKey: string;
  enabled: boolean;
}

export interface ShippingForm {
  firstName: string;
  lastName: string;
  address: string;
  phone: string;
}

export interface TopUpMethod {
  id: "bakong" | "aba" | "in_app";
  name: string;
  detail: string;
  badgeText: string;
  badgeBg: string;
  recommended?: boolean;
}

export interface ContactFormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface AboutStatItem {
  value: string;
  label: string;
}

export interface AboutPillarItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: "verified" | "spa" | "shipping" | "support";
}

export interface AboutCategoryCard {
  id: string;
  title: string;
  subtitle: string;
  to: string;
  icon: "spa" | "devices";
}

export type AnalysisStatTone =
  | "primary"
  | "success"
  | "info"
  | "warning"
  | "error";

export interface AnalysisStatItem {
  id?: string;
  label: string;
  value: string | number;
  subtitle?: string;
  subtitleTone?: AnalysisStatTone;
  icon: import("vue").Component;
  tone?: AnalysisStatTone;
}
