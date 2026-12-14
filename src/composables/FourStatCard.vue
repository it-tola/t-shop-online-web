<script setup lang="ts">
import type { Stat } from '../types/audit'

defineProps<{ stat: Stat }>()
</script>

<template>
  <div
    class="flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3 rounded-md border border-slate-200 dark:border-white/5 bg-white dark:bg-[#111318] p-2.5 sm:p-4 min-w-0">
    <!-- Icon Container: in dark mode, no bg box, show only icon -->
    <div
      :class="['flex h-7 w-7 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg dark:!bg-transparent', stat.iconBg, stat.iconColor, 'dark:!text-emerald-400']">
      <svg v-if="stat.icon === 'layers'" class="h-4 w-4 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 6l8 5 8-5M4 6v6l8 5 8-5V6" />
      </svg>
      <svg v-else-if="stat.icon === 'calendar'" class="h-4 w-4 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" stroke-width="2">
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path stroke-linecap="round" d="M16 2v4M8 2v4M3 9h18" />
      </svg>
      <svg v-else-if="stat.icon === 'box'" class="h-4 w-4 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M21 8 12 3 3 8m18 0-9 5m9-5v9l-9 5m0-9L3 8m9 5v9M3 8v9l9 5" />
      </svg>
      <svg v-else class="h-4 w-4 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M17 20h5v-1a4 4 0 0 0-3-3.87M9 20H4v-1a4 4 0 0 1 3-3.87m5-4.13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-1a4 4 0 1 0-3-6.7" />
      </svg>
    </div>
    <div class="min-w-0 flex-1">
      <p class="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate" :title="stat.label">{{
        stat.label }}</p>
      <p class="text-xs sm:text-xl font-semibold text-slate-900 dark:text-slate-100 truncate">{{ stat.value }}</p>
    </div>
  </div>
</template>
