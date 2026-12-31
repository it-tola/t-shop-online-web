import type { Component } from "vue";

export interface StatCard {
  label: string;
  value: number;
  decimals?: number;
  prefix?: Component;
  change: number;
  icon: Component;
  trend: "up" | "down";
}

export interface SalesDataPoint {
  day: string;
  value: number;
}

export interface CountrySale {
  country: string;
  percent: number;
  color: string;
}

export interface Purchase {
  date: string;
  purchaseNo: string;
  product: string;
  price: string;
  status: "Paid" | "Pending" | "Cancelled";
}

export interface ErrorResponse {
  message: string;
  status: number;
  error: any;
}

export interface AuthResponses {
  userId: string;

  email: string;

  phoneNumber: string | null;

  firstName: string;

  lastName: string | null;

  avatar: string | null;

  role: string;

  status: string;

  accessToken: string;

  refreshToken: string;
}

export type ProfileTab =
  | "Order History"
  | "Wishlist"
  | "Reviews"
  | "Activity Log";

export type OrderStatus = "Shipped" | "Delivered" | "Processing" | "Cancelled";

export interface Order {
  id: string;
  date: string;
  status: OrderStatus;
  total: number;
}
