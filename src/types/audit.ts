import type { AuditLog } from './AuditLog'

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'REGISTER'

export interface Stat {
  icon: 'layers' | 'calendar' | 'box' | 'users'
  label: string
  value: string
  iconBg: string
  iconColor: string
}

export interface AuditEntry {
  id: number
  time: string
  action: AuditAction
  event: string
  entity: string
  entityId: string
  actor: string
  rawLog?: AuditLog
}

export interface PaginationMeta {
  currentPage: number
  pageSize: number
  totalItems: number
  totalPages: number
}
