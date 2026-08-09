export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT'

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
}

export interface PaginationMeta {
  currentPage: number
  pageSize: number
  totalItems: number
  totalPages: number
}