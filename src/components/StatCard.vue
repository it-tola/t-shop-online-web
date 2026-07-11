<template>
  <div class="bg-white flex items-center animate-slide-up shadow p-8 gap-2"
    :style=" { animationDelay: `${ delay }ms` } ">
    <div class="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center shrink-0">
      <component :is=" stat.icon " class="w-6 h-6 text-brand-600" />
    </div>

    <div class="flex-1 min-w-0">
      <p class="text-sm text-slate-500 font-medium mb-0.5">{{ stat.label }}</p>
      <div class="flex items-center justify-between gap-3">
        <p class="text-2xl font-bold text-slate-800 tracking-tight">
          <CountUp :endVal=" stat.value " :startVal=" 0 " :duration=" 1 " :options=" {
            decimalPlaces: stat.decimals ?? 2
          } " />
        </p>
        <span class="flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full shrink-0"
          :class=" stat.trend === 'up' ? 'bg-emerald-50 text-[#14A44D]' : 'bg-rose-50 text-rose-500' ">
          <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"
            :class=" stat.trend === 'down' ? 'rotate-180' : '' ">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
          {{ Math.abs( stat.change ) }}%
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
