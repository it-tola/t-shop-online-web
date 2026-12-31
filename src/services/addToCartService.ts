import { api } from "./api";
import type { AddToCartRequest } from "../types/addToCart";
import type { CreateOrderRequest } from "../types/orderProduct";
import { decryptResponse } from "../utils/decryptData";

/**
 * Get Cart items for a user
 * Endpoint: GET /addToCart/{userId}
 */
export async function getCartByUserId(userId: string): Promise<any> {
  const cleanUserId = String(userId || "").trim();
  if (!cleanUserId) {
    throw new Error("User ID is required to fetch cart.");
  }

  const response = await api<any>(
    `/addToCart/${encodeURIComponent(cleanUserId)}`,
    {
      method: "GET",
    },
  );

  try {
    return decryptResponse(response);
  } catch {
    return response;
  }
}

// Backwards-compatible alias for existing imports
export const retrievedData = getCartByUserId;

/**
 * Add product to cart
 * Endpoint: POST /addToCart
 */
export async function AddToCart(
  addToCartRequest: AddToCartRequest,
): Promise<any> {
  const request = await api<any>("/addToCart", {
    method: "POST",
    body: JSON.stringify(addToCartRequest),
  });

  try {
    return decryptResponse(request);
  } catch {
    return request;
  }
}

/**
 * Create order / checkout
 * Endpoint: POST /order
 */
export async function checkOutProduct(
  createOrderRequest: CreateOrderRequest,
): Promise<any> {
  const request = await api<any>("/order", {
    method: "POST",
    body: JSON.stringify(createOrderRequest),
  });

  try {
    return decryptResponse(request);
  } catch {
    return request;
  }
}
