import type { AuditLog } from "./AuditLog";

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGOUT"
  | "REGISTER";

export interface Stat {
  icon: "layers" | "calendar" | "box" | "users";
  label: string;
  value: string;
  iconBg: string;
  iconColor: string;
}

export interface AuditEntry {
  id: number;
  time: string;
  action: AuditAction;
  event: string;
  entity: string;
  entityId: string;
  actor: string;
  rawLog?: AuditLog;
}

export interface PaginationMeta {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface FormattedValue {
  type:
    | "boolean"
    | "price"
    | "quantity"
    | "date"
    | "image"
    | "tags"
    | "badge"
    | "role"
    | "masked"
    | "empty"
    | "text";
  display: any;
}

export interface DiffField {
  key: string;
  label: string;
  oldVal: any;
  newVal: any;
  oldFormatted: FormattedValue;
  newFormatted: FormattedValue;
  isChanged: boolean;
  status: "added" | "removed" | "modified" | "unchanged";
}
