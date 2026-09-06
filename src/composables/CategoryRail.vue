<script setup lang="ts">
import type { Category, CategoryId } from '../types/menu'
import CategoryIcon from './CategoryIcon.vue'

defineProps<{
    categories: Category[]
    activeId: CategoryId
}>()

const emit = defineEmits<{
    select: [id: CategoryId]
}>()
</script>

<template>
    <nav class="flex items-center gap-2 sm:gap-3">
        <button v-for="category in categories" :key="category.id" type="button"
            class="btn btn-ghost h-auto flex-col gap-1.5 rounded-2xl px-4 py-3 normal-case" :class="category.id === activeId
                    ? 'bg-basil-500 text-cream-50 hover:bg-basil-600'
                    : 'bg-white text-charcoal-500 hover:bg-cream-100'
                " @click="emit('select', category.id)">
            <CategoryIcon :id="category.id" class="h-5 w-5" />
            <span class="font-body text-xs font-medium tracking-wide">{{ category.label }}</span>
        </button>
    </nav>
</template>
