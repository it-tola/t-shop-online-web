import type { SupplierReponse, SupplierRequest } from "../types/Supplier";
import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import { encryptData } from "../utils/decryptData";
export async function retrievedData(): Promise<
  SingleResponse<SupplierReponse[]>
> {
  const data = await api<SingleResponse<SupplierReponse[]>>(
    "/supplier?status=true",
    {
      method: "GET",
    },
  );
  return data;
}

export async function createSupplier(
  supplierRequest: SupplierRequest,
): Promise<SingleResponse<SupplierReponse>> {
  const encryptedPayload = await encryptData(JSON.stringify(supplierRequest));

  const data = await api<SingleResponse<SupplierReponse>>("/supplier", {
    method: "POST",
    body: JSON.stringify({ payload: encryptedPayload }),
  });

  return data;
}
