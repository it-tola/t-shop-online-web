export type AuditAction =
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "LOGIN"
    | "REGISTER";

export interface AuditLog {
    id: string;
    auditActions: AuditAction;
    userId: string | null;
    userName: string;
    module: string;
    description: string;
    entityId: string | null;
    /** JSON string, use parseAuditData() to read it */
    newData: string | null;
    /** JSON string, use parseAuditData() to read it */
    oldData: string | null;
    createdAt: string; // ISO date-time, e.g. "2026-09-14T18:20:08.438865"
    ipAddress?: string | null; // add this after you store the client IP
}

/** Generic paged response wrapper */
export interface PageResponse<T> {
    success: boolean;
    status: number;
    message: string;
    content: T[];
    number: number; // current page (0-based)
    size: number;
    totalPage: number;
    totalElements: number;
    hasNext: boolean;
    hasPrevious: boolean;
    timeStamp: string; // e.g. "2026-09-29"
}

export type AuditLogResponse = PageResponse<AuditLog>;

/** Safely parse newData / oldData JSON strings */
export function parseAuditData<T = Record<string, unknown>>(data: string | null): T | null {
    if (!data) return null;
    try {
        return JSON.parse(data) as T;
    } catch {
        return null;
    }
}