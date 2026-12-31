import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type {
  CreateAddressRequest,
  UpdateAddressRequest,
  AddressResponse,
} from "../types/address";

/**
 * Create customer address (Simple Plain JSON, NO encryption)
 * Endpoint: POST /address
 * Request: { address: string, userId: UUID }
 * Response: { id: UUID, address: string, createdAt: LocalDate, uppdatedAt: LocalDate, userId: UUID }
 */
export async function createAddress(
  request: CreateAddressRequest,
): Promise<SingleResponse<AddressResponse>> {
  return await api<SingleResponse<AddressResponse>>("/address", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

/**
 * Update existing customer address (Simple Plain JSON, NO encryption)
 * Endpoint: PUT /address/{id}
 * Request: { address: string, userId?: UUID }
 * Response: { id: UUID, address: string, createdAt: LocalDate, uppdatedAt: LocalDate, userId: UUID }
 */
export async function updateAddress(
  id: string,
  request: UpdateAddressRequest,
): Promise<SingleResponse<AddressResponse>> {
  const cleanId = encodeURIComponent(String(id || "").trim());
  if (!cleanId) {
    throw new Error("Address ID is required to update address.");
  }

  return await api<SingleResponse<AddressResponse>>(`/address/${cleanId}`, {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

/**
 * Get customer address by userId (Simple Plain JSON, NO encryption)
 * Endpoint: GET /address/{userId}
 */
export async function getAddressByUserId(
  userId: string,
): Promise<SingleResponse<AddressResponse | AddressResponse[]>> {
  const cleanId = encodeURIComponent(String(userId || "").trim());
  if (!cleanId) {
    throw new Error("User ID is required to fetch address.");
  }

  return await api<SingleResponse<AddressResponse | AddressResponse[]>>(
    `/address/${cleanId}`,
    {
      method: "GET",
    },
  );
}

/**
 * Fallback to fetch address for current authenticated user (Simple Plain JSON, NO encryption)
 * Endpoint: GET /address
 */
export async function getCurrentUserAddress(): Promise<
  SingleResponse<AddressResponse | AddressResponse[]>
> {
  return await api<SingleResponse<AddressResponse | AddressResponse[]>>(
    "/address",
    {
      method: "GET",
    },
  );
}
