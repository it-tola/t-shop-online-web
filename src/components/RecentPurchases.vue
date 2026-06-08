<template>
  <div class="card animate-slide-up shadow py-5 px-6 mt-6" style="animation-delay: 500ms">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-semibold text-slate-800 text-base">Recent Purchase</h2>
      <button class="text-xs text-brand-600 font-semibold hover:text-brand-700 transition-colors">View All</button>
    </div>

    <div class="overflow-x-auto sticky h-60 hidden sm:block">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100">
            <th
              class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Date
              <svg class="inline w-3 h-3 ml-1 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
            </th>
            <th
              class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Purchase No</th>
            <th
              class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Product Name</th>
            <th class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Price</th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Status</th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for=" row in purchases " :key=" row.purchaseNo "
            class="border-b border-slate-50 hover:bg-slate-50 transition-colors group">
            <td class="px-6 py-4 text-slate-500 text-xs whitespace-nowrap font-mono">{{ row.date }}</td>
            <td class="px-4 py-4 text-slate-600 font-mono text-xs font-medium">{{ row.purchaseNo }}</td>
            <td class="px-4 py-4 text-slate-800 font-medium whitespace-nowrap">{{ row.product }}</td>
            <td class="px-4 py-4 font-bold text-slate-800 font-mono">{{ row.price }}</td>
            <td class="px-6 py-4">
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                :class=" statusClass( row.status ) ">
                <span class="w-1.5 h-1.5 rounded-full" :class=" statusDot( row.status ) "></span>
                {{ row.status }}
              </span>
            </td>
            <td class="px-4 py-4 font-bold text-slate-800 font-mono">
              <div class="flex items-center gap-2 mt-2">
                <button type="button"
                  class="bg-success text-white px-2 py-1.5 rounded text-xs w-full hover:bg-primary/80 transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="View">
                  <Eye :size=" 13 " />
                </button>
                <button
                  class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                  title="កែប្រែ">
                  <SquarePen :size=" 13 " />
                </button>
                <button
                  class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                  title="លុប">
                  <Trash :size=" 13 " />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="sm:hidden p-1 mt-5">
      <div class="grid grid-cols-2 gap-2">
        <div v-for=" ( row ) in purchases " :key=" row.purchaseNo " class=" bg-white rounded shadow p-2 border
        border-gray-200 text-xs">
          <div class="flex flex-col h-full">
            <div class="space-y-0.5 grow">
              <div class="truncate font-medium first-letter:uppercase">
                {{ row.date }}</div>
              <div class="text-gray-500 first-letter:uppercase">{{ row?.product }}
                {{ row?.purchaseNo }}</div>
              <div class="text-gray-500">{{ row?.price }}</div>
              <div class="truncate text-gray-500" title="{{ students?.status }}">
                <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                  :class=" statusClass( row.status ) ">
                  <span class="w-1.5 h-1.5 rounded-full" :class=" statusDot( row.status ) "></span>
                  {{ row.status }}
                </span>
              </div>
            </div>
            <div class="flex items-center gap-2 mt-2">
              <button type="button"
                class="bg-success text-white px-2 py-1.5 rounded text-xs w-full hover:bg-primary/80 transition-colors flex items-center justify-center cursor-pointer"
                aria-label="View">
                <Eye :size=" 13 " />
              </button>
              <button
                class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                title="កែប្រែ">
                <SquarePen :size=" 13 " />
              </button>
              <button
                class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                title="លុប">
                <Trash :size=" 13 " />
              </button>
            </div>
            <!-- <div class="flex justify-between m-1 space-x-1">
             
              <button type="button" class="bg-yellow-500 text-white rounded w-full hover:bg-warning" aria-label="Edit">
                <SquarePen />
              </button>
              <button type="button" class="bg-red-500 text-white rounded w-full hover:bg-error" aria-label="Delete">
                <Trash />
              </button>
            </div> -->
          </div>
        </div>
      </div>
    </div>
  </div>

</template>

<script setup lang="ts">
import type { Purchase } from '../types'
import { Eye, Trash, SquarePen } from 'lucide-vue-next';
defineProps<{ purchases: Purchase[] }>()

function statusClass ( status: string ): string
{
  const map: Record<string, string> = {
    Paid: 'bg-emerald-50 text-emerald-700',
    Pending: 'bg-amber-50 text-amber-700',
    Cancelled: 'bg-rose-50 text-rose-600',
  }
  return map[ status ] ?? 'bg-slate-100 text-slate-600'
}

function statusDot ( status: string ): string
{
  const map: Record<string, string> = {
    Paid: 'bg-emerald-500',
    Pending: 'bg-amber-500',
    Cancelled: 'bg-rose-500',
  }
  return map[ status ] ?? 'bg-slate-400'
}
</script>
