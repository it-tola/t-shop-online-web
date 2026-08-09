import { ref, computed } from 'vue'
import type { AuditEntry, PaginationMeta } from '@/types/audit'

export function useAuditLogs(allEntries: AuditEntry[], pageSize: number = 10) {
  const search = ref('')
  const currentPage = ref(1)

  const filteredEntries = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return allEntries
    return allEntries.filter(
      (e) =>
        e.event.toLowerCase().includes(q) ||
        e.entityId.toLowerCase().includes(q) ||
        e.actor.toLowerCase().includes(q) ||
        e.action.toLowerCase().includes(q) ||
        e.entity.toLowerCase().includes(q)
    )
  })

  const totalPages = computed(() => Math.max(1, Math.ceil(filteredEntries.value.length / pageSize)))

  const paginatedEntries = computed(() => {
    const start = (currentPage.value - 1) * pageSize
    return filteredEntries.value.slice(start, start + pageSize)
  })

  const paginationMeta = computed<PaginationMeta>(() => ({
    currentPage: currentPage.value,
    pageSize,
    totalItems: filteredEntries.value.length,
    totalPages: totalPages.value,
  }))

  const showingFrom = computed(() => {
    if (filteredEntries.value.length === 0) return 0
    return (currentPage.value - 1) * pageSize + 1
  })

  const showingTo = computed(() =>
    Math.min(currentPage.value * pageSize, filteredEntries.value.length)
  )

  function goToPage(page: number) {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page
    }
  }

  function goToPrev() {
    goToPage(currentPage.value - 1)
  }

  function goToNext() {
    goToPage(currentPage.value + 1)
  }

  function resetPage() {
    currentPage.value = 1
  }

  return {
    search,
    currentPage,
    filteredEntries,
    paginatedEntries,
    totalPages,
    paginationMeta,
    showingFrom,
    showingTo,
    goToPage,
    goToPrev,
    goToNext,
    resetPage,
  }
}