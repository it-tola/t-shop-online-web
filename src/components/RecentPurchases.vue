<template>
  <div class="card animate-slide-up shadow py-5 px-6 mt-6" style="animation-delay: 500ms">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-semibold text-slate-800 text-base">Recent Purchase</h2>
      <button class="text-xs text-brand-600 font-semibold hover:text-brand-700 transition-colors">View All</button>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100">
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Date
              <svg class="inline w-3 h-3 ml-1 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
            </th>
            <th class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">Purchase No</th>
            <th class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">Product Name</th>
            <th class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Price</th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in purchases"
            :key="row.purchaseNo"
            class="border-b border-slate-50 hover:bg-slate-50 transition-colors group"
          >
            <td class="px-6 py-4 text-slate-500 text-xs whitespace-nowrap font-mono">{{ row.date }}</td>
            <td class="px-4 py-4 text-slate-600 font-mono text-xs font-medium">{{ row.purchaseNo }}</td>
            <td class="px-4 py-4 text-slate-800 font-medium whitespace-nowrap">{{ row.product }}</td>
            <td class="px-4 py-4 font-bold text-slate-800 font-mono">{{ row.price }}</td>
            <td class="px-6 py-4">
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                :class="statusClass(row.status)"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="statusDot(row.status)"></span>
                {{ row.status }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Purchase } from '../types'

defineProps<{ purchases: Purchase[] }>()

function statusClass(status: string): string {
  const map: Record<string, string> = {
    Paid: 'bg-emerald-50 text-emerald-700',
    Pending: 'bg-amber-50 text-amber-700',
    Cancelled: 'bg-rose-50 text-rose-600',
  }
  return map[status] ?? 'bg-slate-100 text-slate-600'
}

function statusDot(status: string): string {
  const map: Record<string, string> = {
    Paid: 'bg-emerald-500',
    Pending: 'bg-amber-500',
    Cancelled: 'bg-rose-500',
  }
  return map[status] ?? 'bg-slate-400'
}
</script>
