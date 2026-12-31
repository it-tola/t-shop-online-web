import { defineStore } from "pinia";
import type { AddToCartResponse, AddToCartRequest } from "../types/addToCart";
import * as AddToCartService from "../services/addToCartService";
import { useAuthStore } from "./auth.store";
import { decryptResponse } from "../utils/decryptData";

const CART_CACHE_KEY = "shopkh_cart_cache";
const cartFetches = new Map<string, Promise<void>>();

function getCachedCart(): AddToCartResponse[] {
  try {
    const raw = localStorage.getItem(CART_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(normalizeCartItem);
    }
  } catch {}
  return [];
}

function setCachedCart(items: AddToCartResponse[]) {
  try {
    localStorage.setItem(CART_CACHE_KEY, JSON.stringify(items));
  } catch {}
}

export function isUuid(str?: string | null): boolean {
  if (!str) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(str).trim(),
  );
}

/**
 * Resolves the genuine user UUID required by backend GET /addToCart/{userId}
 */
export async function resolveTargetUserId(userId?: string): Promise<string> {
  const auth = useAuthStore();
  if (!auth.authReady) {
    await auth.initAuth();
  }

  if (userId && isUuid(userId)) {
    return userId.trim();
  }

  const candidate = auth.userId || auth.user?.id || (auth.user as any)?.userId;
  if (candidate && isUuid(candidate)) {
    return candidate.trim();
  }

  return userId && !userId.includes("@") ? userId.trim() : candidate || "";
}

/**
 * Normalizes any backend cart item (handling cartItemId vs id, numeric conversion, etc.)
 */
export function normalizeCartItem(raw: any): AddToCartResponse {
  if (!raw) {
    return {
      id: String(Date.now()),
      productId: "",
      productName: "Product",
      quantity: 1,
      salePrice: 0,
      thumbnail: "",
    };
  }

  const id = String(
    raw.id || raw.cartItemId || raw.cartId || raw.productId || Date.now(),
  );
  const quantity = Number(raw.quantity) || 1;
  const salePrice = Number(raw.salePrice ?? raw.price ?? 0);
  const subtotal = Number(raw.subtotal ?? salePrice * quantity);

  return {
    id,
    cartItemId: raw.cartItemId ? String(raw.cartItemId) : id,
    cartId: raw.cartId ? String(raw.cartId) : undefined,
    productId: String(raw.productId || raw.id || ""),
    productName: raw.productName || raw.name || "Product",
    quantity,
    availableStock:
      raw.availableStock !== undefined ? Number(raw.availableStock) : 99,
    salePrice,
    subtotal,
    thumbnail: raw.thumbnail || raw.image || raw.imageUrl || "",
    productDescription: raw.productDescription || raw.description || "",
    isActive: raw.isActive ?? true,
    firstName: raw.firstName ?? null,
    lastName: raw.lastName ?? null,
    email: raw.email ?? null,
    orderNumber: raw.orderNumber ?? null,
    orderStatus: raw.orderStatus ?? null,
    totalAmount: raw.totalAmount !== undefined ? Number(raw.totalAmount) : null,
  };
}

/**
 * Unwraps and decrypts any envelope from Spring Boot API or AES ciphertext
 */
export function extractItemsFromResponse(res: any): AddToCartResponse[] {
  if (!res) return [];

  let data = res;
  // If the entire response is an encrypted string
  if (typeof data === "string") {
    try {
      data = decryptResponse(data);
    } catch {}
  }

  // If data.data is an encrypted string
  if (data && typeof data.data === "string") {
    try {
      data = decryptResponse(data.data);
    } catch {}
  }

  let rawList: any[] = [];
  if (Array.isArray(data)) {
    rawList = data;
  } else if (data && Array.isArray(data.data)) {
    rawList = data.data;
  } else if (data?.data && Array.isArray(data.data.content)) {
    rawList = data.data.content;
  } else if (data && Array.isArray(data.content)) {
    rawList = data.content;
  } else if (data && Array.isArray(data.items)) {
    rawList = data.items;
  } else if (data && Array.isArray(data.cartItems)) {
    rawList = data.cartItems;
  } else if (data?.data && Array.isArray(data.data.cartItems)) {
    rawList = data.data.cartItems;
  } else if (
    data?.data &&
    typeof data.data === "object" &&
    !Array.isArray(data.data)
  ) {
    // Single object item inside data
    if (data.data.productId || data.data.cartItemId || data.data.productName) {
      rawList = [data.data];
    }
  } else if (data && typeof data === "object" && !Array.isArray(data)) {
    if (data.productId || data.cartItemId || data.productName) {
      rawList = [data];
    }
  }

  return rawList.map(normalizeCartItem);
}

export const useCartStore = defineStore("cart", {
  state: () => {
    const cached = getCachedCart();
    return {
      items: cached as AddToCartResponse[],
      count: cached.length as number,
      isLoading: false,
    };
  },

  getters: {
    itemCount: (state) => state.items.length,
  },

  actions: {
    async fetchCart(userId?: string) {
      const targetUserId = await resolveTargetUserId(userId);

      if (!targetUserId) {
        return;
      }
      const existing = cartFetches.get(targetUserId);
      if (existing) return existing;

      // Preload from cache if items currently empty
      if (this.items.length === 0) {
        const cached = getCachedCart();
        if (cached.length > 0) {
          this.items = cached;
          this.count = cached.length;
        }
      }

      this.isLoading = true;
      const fetchPromise = (async () => {
        try {
          // Calls GET /addToCart/{userId}
          const rawResponse =
            await AddToCartService.getCartByUserId(targetUserId);
          const parsedItems = extractItemsFromResponse(rawResponse);

          // If response has items or explicitly succeeded with an array
          if (
            parsedItems.length > 0 ||
            (rawResponse &&
              (rawResponse.success || Array.isArray(rawResponse.data)))
          ) {
            this.items = parsedItems;
            this.count = parsedItems.length;
            setCachedCart(parsedItems);
          }
        } catch (err) {
          console.error(
            "Failed to fetch cart from GET /addToCart/" + targetUserId,
            err,
          );
          // Never wipe existing items on network failure if we already have items
          if (this.items.length === 0) {
            const cached = getCachedCart();
            if (cached.length > 0) {
              this.items = cached;
              this.count = cached.length;
            } else {
              this.items = [];
              this.count = 0;
            }
          }
        } finally {
          this.isLoading = false;
        }
      })();
      cartFetches.set(targetUserId, fetchPromise);
      try {
        await fetchPromise;
      } finally {
        cartFetches.delete(targetUserId);
      }
    },

    async addToCart(productId: string, quantity = 1, userId?: string) {
      const resolvedUserId = await resolveTargetUserId(userId);

      if (!resolvedUserId) {
        throw new Error("Please log in to add items to your cart.");
      }

      const payload: AddToCartRequest = {
        userId: resolvedUserId,
        productId,
        quantity,
      };

      const response = await AddToCartService.AddToCart(payload);

      // 1. Instantly parse items directly from the POST response (backend returns data: [...])
      const directItems = extractItemsFromResponse(response);
      if (directItems.length > 0) {
        this.items = directItems;
        this.count = directItems.length;
        setCachedCart(directItems);
      } else {
        // 2. Fallback to GET /addToCart/{userId}
        await this.fetchCart(resolvedUserId);
      }

      return response;
    },

    removeItem(id: string) {
      this.items = this.items.filter(
        (i) => i.id !== id && i.cartItemId !== id && i.productId !== id,
      );
      this.count = this.items.length;
      setCachedCart(this.items);
    },

    updateItemQuantity(id: string, quantity: number) {
      const found = this.items.find(
        (i) => i.id === id || i.cartItemId === id || i.productId === id,
      );
      if (found) {
        found.quantity = quantity;
        if (found.salePrice) {
          found.subtotal = Number((found.salePrice * quantity).toFixed(2));
        }
        setCachedCart(this.items);
      }
    },

    clearCart() {
      this.items = [];
      this.count = 0;
      try {
        localStorage.removeItem(CART_CACHE_KEY);
      } catch {}
    },
  },
});
