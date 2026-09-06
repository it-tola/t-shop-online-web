<script setup lang="ts">
import { watch } from 'vue'
// import { useAuditLogs } from '../types/mockData' 
import { stats, entries } from '../types/mockData'
import { useAuditLogs } from '../composables/useAuditLogs'
import StatCard from './FourStatCard.vue'
import SearchInput from './SearchInput.vue'
import FilterButton from './FilterButton.vue'
import AuditTable from './AuditTable.vue'
import PaginationBar	 from './UsePagination.vue'

const {
  search,
  currentPage,
  paginatedEntries,
  paginationMeta,
  showingFrom,
  showingTo,
  goToPrev,
  goToNext,
  resetPage,
} = useAuditLogs(entries, 10)

// Reset to page 1 when search changes
watch(search, () => {
  resetPage()
})

function refresh() {
  console.log('Refreshing audit logs...')
  // TODO: fetch from API
}

function exportLogs() {
  console.log('Exporting audit logs...')
  // TODO: trigger CSV/JSON export
}

function viewDetails(id: number) {
  console.log('View details for entry:', id)
  // TODO: open modal or navigate to detail page
}
</script>

<template>
  <!-- <div class="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8"> -->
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
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" />
            </svg>
            Export
          </button>
          <button aria-label="refresh"
            @click="refresh"
            class="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-800"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h5M20 20v-5h-5M4.5 9a8 8 0 0 1 14.13-3.36M19.5 15a8 8 0 0 1-14.13 3.36" />
            </svg>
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
        <!-- Toolbar -->
        <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput v-model="search" />
          <div class="flex flex-wrap gap-2">
            <FilterButton label="All Actions" />
            <FilterButton label="All Entities" />
            <FilterButton label="Today" />
          </div>
        </div>

        <!-- Table -->
        <AuditTable :entries="paginatedEntries" @view="viewDetails" />

        <!-- Pagination -->
        <PaginationBar
          :meta="paginationMeta"
          :showing-from="showingFrom"
          :showing-to="showingTo"
          @prev="goToPrev"
          @next="goToNext"
        />
      </div>
    </div>
  <!-- </div> -->
</template>