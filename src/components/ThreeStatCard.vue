<template>
  <div
    class="animate-slide-up flex min-w-0 flex-col gap-2 rounded-lg border border-slate-200/80 bg-white p-2.5 transition-colors dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:gap-3 sm:p-5 lg:p-6"
    :style="{ animationDelay: `${delay ?? 0}ms` }">
    <!-- Icon container: clean surface on light, bare icon on dark -->
    <div
      class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-green-500 dark:bg-transparent dark:text-green-500 sm:h-11 sm:w-11">
      <component :is="stat.icon" class="h-4 w-4 sm:h-6 sm:w-6" aria-hidden="true" />
    </div>

    <div class="min-w-0 flex-1">
      <p class="truncate text-[10px] font-medium leading-tight text-slate-500 dark:text-slate-400 sm:text-xs"
        :title="stat.label">
        {{ stat.label }}
      </p>

      <div class="mt-1 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
        <p
          class="w-full truncate text-sm font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100 sm:w-auto sm:text-xl lg:text-2xl">
          <CountUp :endVal="stat.value" :startVal="0" :duration="1" :options="{
            decimalPlaces: stat.decimals ?? (Number.isInteger(stat.value) ? 0 : 2),
          }" />
        </p>

        <span v-if="stat.change !== undefined"
          class="inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums sm:px-2 sm:text-xs"
          :class="stat.trend === 'up'
              ? 'bg-emerald-50 text-green-500 dark:bg-green-600 dark:text-green-500'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400'
            ">
          <svg class="h-2.5 w-2.5 sm:h-3 sm:w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"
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
import CountUp from 'vue-countup-v3'
import type { StatCard } from '../types'

defineProps<{
  stat: StatCard
  delay?: number
}>()
</script>