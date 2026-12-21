<script setup lang="ts">
const model = defineModel<string>({ required: true })
</script>

<template>
  <div class="relative w-full sm:max-w-xs">
    <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
      <circle cx="11" cy="11" r="7" />
      <path stroke-linecap="round" d="m21 21-4.3-4.3" />
    </svg>
    <input
      aria-label="Search audit events"
      v-model="model"
      type="text"
      placeholder="Search by Event, Entity ID, Actor..."
      class="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
    />
  </div>
</template>