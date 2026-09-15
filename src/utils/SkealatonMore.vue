<template>
  <tr v-for="n in rows" :key="n">
    <td v-for="(col, i) in columns" :key="i">
      <div v-if="col.type === 'image'" class="skeleton shrink-0" :class="col.class || 'h-12 w-12 rounded'"></div>
      <div v-else-if="col.type === 'badge'" class="skeleton rounded-full" :class="col.class || 'h-6 w-16'"></div>
      <div v-else-if="col.type === 'circle'" class="skeleton rounded-full" :class="col.class || 'h-5 w-5'"></div>
      <div v-else-if="col.type === 'actions'" class="flex items-center gap-2">
        <div v-for="a in col.count || 2" :key="a" class="skeleton h-7 w-full rounded"></div>
      </div>
      <div v-else-if="col.type === 'avatar-text'" class="flex items-center gap-3">
        <div class="skeleton h-10 w-10 shrink-0 rounded-full"></div>
        <div class="skeleton h-4 w-24"></div>
      </div>
      <div v-else class="skeleton" :class="col.class || 'h-4 w-20'"></div>
    </td>
  </tr>
</template>

<script setup lang="ts">
import type { SkeletonColumn } from '../types/types';

withDefaults(defineProps<{
  rows?: number
  columns: SkeletonColumn[]
}>(), {
  rows: 5,
})
</script>