import { api } from "./api";
import type { SingleResponse } from "../types/auth";
import type { ColourRequest, ColourResponse } from "../types/colours";

// Uses the same call style as your existing retrievedColour(): api(url, { method, body })

export async function retrievedColour(): Promise<
  SingleResponse<ColourResponse[]>
> {
  return await api<SingleResponse<ColourResponse[]>>("/colour", {
    method: "GET",
  });
}

export async function createColour(
  request: ColourRequest,
): Promise<SingleResponse<ColourResponse>> {
  return await api<SingleResponse<ColourResponse>>("/colour", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function updateColour(
  id: ColourResponse["id"],
  request: ColourRequest,
): Promise<SingleResponse<ColourResponse>> {
  return await api<SingleResponse<ColourResponse>>(`/colour/${id}`, {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

export async function deleteColour(
  id: ColourResponse["id"],
): Promise<SingleResponse<null>> {
  return await api<SingleResponse<null>>(`/colour/${id}`, {
    method: "DELETE",
  });
}

export async function toggleColour(
  id: ColourResponse["id"],
): Promise<SingleResponse<ColourResponse>> {
  return await api<SingleResponse<ColourResponse>>(`/colour/${id}/toggle`, {
    method: "PATCH",
  });
}
