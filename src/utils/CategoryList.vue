<script setup lang="ts">
import type { Category } from '../types/types'

defineProps<{
  categories: Category[]
}>()

defineEmits<{
  (e: 'select', id: string): void
  (e: 'view-all'): void
}>()
</script>

<template>
  <!-- <div class="mt-0 mb-4 flex items-center justify-between">
    <h2 class="text-lg font-bold text-gray-900">
      Categories
    </h2>

    <button
      type="button"
      class="text-sm font-medium text-brand"
      @click="$emit('view-all')"
    >
      View All
    </button>
  </div> -->

  <div class="grid grid-cols-4 gap-3 px-3">
    <button v-for="category in categories" :key="category.id" type="button" aria-label="select category"
      class="flex flex-col items-center gap-2 rounded-xl py-1 transition-transform active:scale-95"
      @click="$emit('select', category.id)">
      <span class="flex h-14 w-14 items-center justify-center rounded-full bg-brand-light text-brand">
        <component :is="category.icon" :size="24" />
      </span>

      <span class="text-center text-sm text-gray-700">
        {{ category.label }}
      </span>
    </button>
  </div>
</template>