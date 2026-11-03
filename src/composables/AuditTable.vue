<script setup lang="ts">
import type { AuditEntry } from '@/types/audit'
import ActionBadge from './ActionBadge.vue'
import { Clock, Eye, User } from 'lucide-vue-next'

defineProps<{ entries: AuditEntry[] }>()

defineEmits<{
  (e: 'view', entry: AuditEntry): void
}>()
</script>

<template>
  <div>
    <!-- Desktop Table -->
    <div class="hidden sm:block overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead>
          <tr
            class="border-b border-slate-100 bg-slate-50/60 text-xs font-medium uppercase tracking-wide text-slate-500">
            <th class="px-4 py-3 font-medium normal-case">Time</th>
            <th class="px-4 py-3 font-medium normal-case">Action</th>
            <th class="px-4 py-3 font-medium normal-case">Event</th>
            <th class="px-4 py-3 font-medium normal-case">Entity</th>
            <th class="px-4 py-3 font-medium normal-case">Entity ID</th>
            <th class="px-4 py-3 font-medium normal-case">Actor</th>
            <th class="px-4 py-3 text-right font-medium normal-case">Details</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="entry in entries" :key="entry.id"
            class="border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 transition-colors">
            <td class="whitespace-nowrap px-4 py-3 text-slate-600 font-mono text-xs">{{ entry.time }}</td>
            <td class="whitespace-nowrap px-4 py-3">
              <ActionBadge :action="entry.action" />
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-slate-700 font-medium">{{ entry.event }}</td>
            <td class="whitespace-nowrap px-4 py-3">
              <span class="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-500">{{ entry.entity
                }}</span>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-slate-600 font-mono text-xs">{{ entry.entityId }}</td>
            <td class="whitespace-nowrap px-4 py-3 text-slate-600">{{ entry.actor }}</td>
            <td class="whitespace-nowrap px-4 py-3 text-right">
              <button type="button" aria-label="View Details" @click="$emit('view', entry)"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold text-[#14A44D] hover:bg-[#14A44D]/10 border border-[#14A44D]/30 transition-all cursor-pointer active:scale-95 touch-manipulation shadow-2xs">
                <Eye :size="13" />
                <span>View</span>
              </button>
            </td>
          </tr>
          <tr v-if="entries.length === 0">
            <td colspan="7" class="px-4 py-10 text-center text-sm text-slate-400">
              No results match your search.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Mobile Single-Column Responsive Cards -->
    <div class="sm:hidden p-3 space-y-3">
      <div v-if="entries.length === 0" class="text-center py-10 text-sm text-slate-400">
        No results match your search.
      </div>
      <div v-else v-for="entry in entries" :key="entry.id"
        class="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs flex flex-col gap-2.5">
        <div class="flex items-center justify-between gap-2">
          <ActionBadge :action="entry.action" />
          <span class="text-[11px] text-slate-500 font-mono flex items-center gap-1">
            <Clock :size="11" />
            {{ entry.time }}
          </span>
        </div>

        <p class="text-xs font-semibold text-slate-800 leading-snug">
          {{ entry.event }}
        </p>

        <div class="flex flex-wrap items-center justify-between gap-2 text-xs pt-1.5 border-t border-slate-100">
          <div class="flex items-center gap-2">
            <span class="flex items-center gap-1 text-slate-600 font-medium text-xs">
              <User :size="12" class="text-slate-400" />
              {{ entry.actor }}
            </span>
            <span class="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-500">{{ entry.entity
              }}</span>
          </div>

          <button type="button" aria-label="View Details" @click="$emit('view', entry)"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold text-[#14A44D] hover:bg-[#14A44D]/10 border border-[#14A44D]/30 transition-all cursor-pointer active:scale-95 touch-manipulation shadow-2xs">
            <Eye :size="13" />
            <span>View</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
