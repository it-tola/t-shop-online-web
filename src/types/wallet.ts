export interface WalletOption {
  id: string;
  name: string;
  description: string;
  logoText: string;
  logoBg: string;
  logoTextColor: string;
}

export interface WalletTransaction {
  id: string;
  type: "TOP_UP" | "PAYMENT" | "BONUS";
  method: "BAKONG" | "IN_APP" | "ABA" | "CARD";
  title: string;
  amount: number;
  bonus?: number;
  status: "COMPLETED" | "PENDING";
  dateTime: string;
}

export interface WalletStateStorage {
  balance: number;
  loyaltyPoints: number;
  walletId: string;
  requirePinForPayment: boolean;
  transactions: WalletTransaction[];
}
