<script setup lang="ts">
import type { PaginationMeta } from '@/types/audit'

const props = defineProps<{
  meta: PaginationMeta
  showingFrom: number
  showingTo: number
}>()

const emit = defineEmits<{
  (e: 'prev'): void
  (e: 'next'): void
}>()
</script>

<template>
  <div class="flex items-center justify-between border-t border-slate-100 px-4 py-3">
    <p class="text-xs text-slate-400">
      Showing {{ showingFrom }} to {{ showingTo }} of {{ meta.totalItems }} results
    </p>
    <div class="flex gap-2">
      <button aria-label="Previous"
        @click="emit('prev')"
        :disabled="meta.currentPage === 1"
        :class="[
          'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200',
          meta.currentPage === 1 ? 'cursor-not-allowed text-slate-300' : 'text-slate-400 hover:bg-slate-50',
        ]"
      >
        <svg aria-hidden="true" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <button aria-label="Next"
        @click="emit('next')"
        :disabled="meta.currentPage === meta.totalPages"
        :class="[
          'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200',
          meta.currentPage === meta.totalPages ? 'cursor-not-allowed text-slate-300' : 'text-slate-500 hover:bg-slate-50',
        ]"
      >
        <svg aria-hidden="true" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
  </div>
</template>