<script setup lang="ts">
import type { AuditEntry } from '@/types/audit'
import ActionBadge from './ActionBadge.vue'

defineProps<{ entries: AuditEntry[] }>()

defineEmits<{
  (e: 'view', id: number): void
}>()
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead>
        <tr class="border-b border-slate-100 bg-slate-50/60 text-xs font-medium uppercase tracking-wide text-slate-500">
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
        <tr
          v-for="entry in entries"
          :key="entry.id"
          class="border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50"
        >
          <td class="whitespace-nowrap px-4 py-3 text-slate-600">{{ entry.time }}</td>
          <td class="whitespace-nowrap px-4 py-3">
            <ActionBadge :action="entry.action" />
          </td>
          <td class="whitespace-nowrap px-4 py-3 text-slate-700">{{ entry.event }}</td>
          <td class="whitespace-nowrap px-4 py-3">
            <span class="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-500">{{ entry.entity }}</span>
          </td>
          <td class="whitespace-nowrap px-4 py-3 text-slate-600">{{ entry.entityId }}</td>
          <td class="whitespace-nowrap px-4 py-3 text-slate-600">{{ entry.actor }}</td>
          <td class="whitespace-nowrap px-4 py-3 text-right">
            <button aria-label="view"
              @click="$emit('view', entry.id)"
              class="text-sm font-medium text-emerald-600 hover:text-emerald-700"
            >
              View
            </button>
          </td>
        </tr>
        <tr v-if="entries.length === 0">
          <td colspan="7" class="px-4 py-10 text-center text-sm text-slate-400">No results match your search.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>