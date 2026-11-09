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
  <div class="grid grid-cols-4 gap-0 px-0 sm:px-2 md:grid-cols-6 md:gap-2 lg:grid-cols-8 lg:gap-4 mb-10">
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