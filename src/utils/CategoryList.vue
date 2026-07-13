<script setup lang="ts">
import type { Category } from '../types/types'

defineProps<{ categories: Category[] }>()
defineEmits<{ ( e: 'select', id: string ): void; ( e: 'view-all' ): void }>()

const icons: Record<Category[ 'icon' ], string> = {
  fashion:
    'M9 4l3 3 3-3 3 2-2 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9L5 6l4-2z',
  tech: 'M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-6l1 3H9l1-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  home: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8z',
  beauty: 'M12 3a4 4 0 0 1 4 4c0 2-1.5 3.5-1.5 5.5H9.5C9.5 10.5 8 9 8 7a4 4 0 0 1 4-4zM8 15h8l-1 5a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1l-1-5z',
}
</script>

<template>
  <section class="px-5">
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-lg font-bold text-gray-900">Categories</h2>
      <button type="button" class="text-sm font-medium text-brand" @click="$emit( 'view-all' )">
        View All
      </button>
    </div>

    <div class="grid grid-cols-4 gap-3">
      <button v-for=" category in categories " :key=" category.id " type="button"
        class="flex flex-col items-center gap-2 rounded-xl py-1 transition-transform active:scale-95"
        @click="$emit( 'select', category.id )">
        <span class="flex h-14 w-14 items-center justify-center rounded-full bg-brand-light text-brand">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
            stroke-linecap="round" stroke-linejoin="round">
            <path :d=" icons[ category.icon ] " />
          </svg>
        </span>
        <span class="text-sm text-gray-700">{{ category.label }}</span>
      </button>
    </div>
  </section>
</template>
