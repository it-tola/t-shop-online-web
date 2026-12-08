<template>
  <div
    class="bg-white dark:bg-[#111318] flex flex-col sm:flex-row items-start sm:items-center animate-slide-up shadow-xs sm:shadow border border-slate-100 dark:border-white/5 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 lg:p-6 gap-2 sm:gap-3 transition-all min-w-0"
    :style="{ animationDelay: `${delay}ms` }">
    <!-- Icon Container: in dark mode, no bg-color box — show ONLY the icon -->
    <div class="w-7 h-7 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-transparent flex items-center justify-center shrink-0">
      <component :is="stat.icon" class="w-4 h-4 sm:w-6 sm:h-6 text-[#14A44D] dark:text-emerald-400" />
    </div>

    <div class="flex-1 min-w-0 w-full">
      <p class="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium truncate mb-0.5" :title="stat.label">
        {{ stat.label }}
      </p>
      <div class="flex items-center justify-between gap-1 sm:gap-3">
        <p class="text-xs sm:text-xl lg:text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight truncate">
          <CountUp :endVal="stat.value" :startVal="0" :duration="1" :options="{
            decimalPlaces: stat.decimals ?? (Number.isInteger(stat.value) ? 0 : 2)
          }" />
        </p>
        <span v-if="stat.change !== undefined"
          class="flex items-center gap-0.5 text-[9px] sm:text-xs font-semibold px-1 sm:px-2 py-0.5 rounded-full shrink-0"
          :class="stat.trend === 'up' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#14A44D] dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400'">
          <svg class="w-2.5 h-2.5 sm:w-3 sm:h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"
            :class="stat.trend === 'down' ? 'rotate-180' : ''">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
          <span>{{ Math.abs(stat.change) }}%</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import CountUp from 'vue-countup-v3';
import type { StatCard } from '../types'

defineProps<{
  stat: StatCard
  delay?: number
}>()
</script>
