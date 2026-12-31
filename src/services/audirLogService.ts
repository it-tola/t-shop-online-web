import { api } from "./api";
import type { PageResponse } from "../types/AuditLog";

export async function getAuditLogs(
  page: number = 0,
  size: number = 10,
): Promise<PageResponse<any>> {
  const response = await api<PageResponse<any>>(
    `/audit?page=${page}&size=${size}`,
    {
      method: "GET",
    },
  );
  return response;
}
