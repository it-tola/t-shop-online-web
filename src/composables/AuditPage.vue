<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuditLogStore } from '../stores/auditLog.store'
import StatCard from './FourStatCard.vue'
import SearchInput from './SearchInput.vue'
import AuditTable from './AuditTable.vue'
import PaginationBar from './UsePagination.vue'
import AuditDetailModal from './AuditDetailModal.vue'
import type { AuditLog } from '../types/AuditLog'
import type { AuditEntry } from '../types/audit'

const auditStore = useAuditLogStore()
const search = ref('')
const selectedLog = ref<AuditLog | null>(null)
const isDetailModalOpen = ref(false)

onMounted(() => {
  auditStore.fetchAuditLogs(0)
})

function refresh() {
  auditStore.fetchAuditLogs(auditStore.currentPage)
}

function exportLogs() {
  if (!auditStore.auditLogs.length) return
  const headers = ['ID', 'Action', 'Module', 'Description', 'Actor', 'Entity ID', 'Created At']
  const rows = auditStore.auditLogs.map((l) => [
    l.id,
    l.auditActions,
    l.module,
    `"${(l.description || '').replace(/"/g, '""')}"`,
    `"${(l.userName || '').replace(/"/g, '""')}"`,
    l.entityId || '',
    l.createdAt,
  ])
  const csvContent =
    'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
  const encodedUri = encodeURI(csvContent)
  const link = document.createElement('a')
  link.setAttribute('href', encodedUri)
  link.setAttribute('download', `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function viewDetails(entry: AuditEntry | number | AuditLog) {
  if (typeof entry === 'object' && entry !== null) {
    if ('rawLog' in entry && entry.rawLog) {
      selectedLog.value = entry.rawLog
    } else if ('auditActions' in entry) {
      selectedLog.value = entry as AuditLog
    }
  } else if (typeof entry === 'number') {
    const log =
      auditStore.auditLogs[entry - 1] ||
      auditStore.auditLogs.find((_, i) => i === entry - 1)
    if (log) selectedLog.value = log
  }
  isDetailModalOpen.value = true
}

function closeDetailModal() {
  isDetailModalOpen.value = false
  selectedLog.value = null
}

const mappedEntries = computed<AuditEntry[]>(() => {
  return auditStore.auditLogs
    .filter((log) => {
      if (!search.value) return true
      const query = search.value.toLowerCase()
      return (
        log.module?.toLowerCase().includes(query) ||
        log.description?.toLowerCase().includes(query) ||
        log.userName?.toLowerCase().includes(query) ||
        (log.entityId && log.entityId.toLowerCase().includes(query))
      )
    })
    .map((log, index) => ({
      id: auditStore.currentPage * auditStore.pageSize + index + 1,
      time: new Date(log.createdAt).toLocaleString(),
      action: log.auditActions as any,
      event: log.description,
      entity: log.module,
      entityId: log.entityId || 'N/A',
      actor: log.userName,
      rawLog: log,
    }))
})

const paginationMeta = computed(() => ({
  currentPage: auditStore.currentPage + 1,
  totalPages: auditStore.totalPages || 1,
  pageSize: auditStore.pageSize,
  totalItems: auditStore.totalElements,
}))

const stats = computed(() => [
  {
    label: 'Total Logs',
    value: String(auditStore.totalElements),
    icon: 'layers' as const,
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
  },
  {
    label: 'Modules Count',
    value: String(new Set(auditStore.auditLogs.map((l) => l.module)).size),
    icon: 'box' as const,
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
  },
  {
    label: 'Current Page',
    value: `${auditStore.currentPage + 1} / ${auditStore.totalPages || 1}`,
    icon: 'calendar' as const,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
  },
  {
    label: 'Status',
    value: auditStore.loading ? 'Loading...' : 'Synced',
    icon: 'users' as const,
    iconBg: 'bg-purple-100',
    iconColor: 'text-purple-600',
  },
])
</script>

<template>
  <div class="p-4 sm:p-6 mx-auto">
    <!-- Header -->
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Audit Logs</h1>
        <p class="mt-1 text-xs sm:text-sm text-slate-500">Monitor and review system activity and administrative actions.</p>
      </div>
      <div class="flex shrink-0 gap-3">
        <button
          aria-label="exportLogs"
          @click="exportLogs"
          class="inline-flex items-center gap-2 rounded-lg border border-emerald-600 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-50 cursor-pointer"
        >
          Export
        </button>
        <button
          aria-label="refresh"
          @click="refresh"
          :disabled="auditStore.loading"
          class="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
        >
          Refresh
        </button>
      </div>
    </div>

    <!-- Stats in ONLY ONE ROW -->
    <div class="mb-6 grid grid-cols-4 gap-2 sm:gap-4">
      <StatCard v-for="stat in stats" :key="stat.label" :stat="stat" />
    </div>

    <!-- Table Card -->
    <div class="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput v-model="search" />
        <span class="text-xs text-slate-500">
          Showing <strong class="text-slate-800">{{ mappedEntries.length }}</strong> of {{ auditStore.totalElements }} records
        </span>
      </div>

      <div v-if="auditStore.loading" class="p-10 text-center text-sm text-slate-500">
        Loading audit logs from server...
      </div>
      <div v-else-if="auditStore.error" class="p-10 text-center text-sm text-red-600">
        {{ auditStore.error }}
      </div>

      <AuditTable v-else :entries="mappedEntries" @view="viewDetails" />

      <!-- Pagination Bar -->
      <PaginationBar
        v-if="!auditStore.loading && auditStore.totalElements > 0"
        :meta="paginationMeta"
        :showing-from="auditStore.auditLogs.length ? auditStore.currentPage * auditStore.pageSize + 1 : 0"
        :showing-to="Math.min((auditStore.currentPage + 1) * auditStore.pageSize, auditStore.totalElements)"
        @prev="auditStore.prevPage"
        @next="auditStore.nextPage"
      />
    </div>

    <!-- Audit Detail Modal Component -->
    <AuditDetailModal
      :is-open="isDetailModalOpen"
      :log="selectedLog"
      @close="closeDetailModal"
    />
  </div>
</template>
