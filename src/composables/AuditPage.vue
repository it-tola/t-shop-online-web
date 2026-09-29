<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuditLogStore } from '../stores/auditLog.store'
import StatCard from './FourStatCard.vue'
import SearchInput from './SearchInput.vue'
import FilterButton from './FilterButton.vue'
import AuditTable from './AuditTable.vue'
import PaginationBar from './UsePagination.vue'

const auditStore = useAuditLogStore()
const search = ref('')

onMounted(() => {
  auditStore.fetchAuditLogs(0)
})

function refresh() {
  auditStore.fetchAuditLogs(auditStore.currentPage)
}

function exportLogs() {
  console.log('Exporting audit logs...')
}

function viewDetails(id: number) {
  console.log('View details for entry:', id)
}

const mappedEntries = computed(() => {
  return auditStore.auditLogs
    .filter(log => {
      if (!search.value) return true;
      const query = search.value.toLowerCase();
      return (
        log.module.toLowerCase().includes(query) ||
        log.description.toLowerCase().includes(query) ||
        log.userName.toLowerCase().includes(query) ||
        (log.entityId && log.entityId.toLowerCase().includes(query))
      );
    })
    .map((log, index) => ({
      id: (auditStore.currentPage * auditStore.pageSize) + index + 1, 
      time: new Date(log.createdAt).toLocaleString(),
      action: log.auditActions as any,
      event: log.description,
      entity: log.module,
      entityId: log.entityId || 'N/A',
      actor: log.userName,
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
    iconColor: 'text-emerald-600' 
  },
  { 
    label: 'Modules Count', 
    value: String(new Set(auditStore.auditLogs.map(l => l.module)).size), 
    icon: 'box' as const, 
    iconBg: 'bg-blue-100', 
    iconColor: 'text-blue-600' 
  },
  { 
    label: 'Current Page', 
    value: `${auditStore.currentPage + 1} / ${auditStore.totalPages || 1}`, 
    icon: 'calendar' as const, 
    iconBg: 'bg-amber-100', 
    iconColor: 'text-amber-600' 
  },
  { 
    label: 'Status', 
    value: auditStore.loading ? 'Loading...' : 'Synced', 
    icon: 'users' as const, 
    iconBg: 'bg-purple-100', 
    iconColor: 'text-purple-600' 
  },
])
</script>

<template>
  <div class="p-6">
    <!-- Header -->
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Audit Logs</h1>
        <p class="mt-1 text-sm text-slate-500">Monitor and review system activity and administrative actions.</p>
      </div>
      <div class="flex shrink-0 gap-3">
        <button aria-label="exportLogs"
          @click="exportLogs"
          class="inline-flex items-center gap-2 rounded-lg border border-emerald-600 bg-white px-4 py-2 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-50"
        >
          Export
        </button>
        <button aria-label="refresh"
          @click="refresh"
          :disabled="auditStore.loading"
          class="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>
    </div>

    <!-- Stats -->
    <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard v-for="stat in stats" :key="stat.label" :stat="stat" />
    </div>

    <!-- Table Card -->
    <div class="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput v-model="search" />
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
        v-if="!auditStore.loading"
        :meta="paginationMeta"
        :showing-from="auditStore.auditLogs.length ? (auditStore.currentPage * auditStore.pageSize) + 1 : 0"
        :showing-to="Math.min((auditStore.currentPage + 1) * auditStore.pageSize, auditStore.totalElements)"
        @prev="auditStore.prevPage"
        @next="auditStore.nextPage"
      />
    </div>
  </div>
</template>