<script setup lang="ts">
import type { ProductResponse } from '../types/Product'
import MenuCard from './MenuCard.vue'
import MenuCardSkeleton from '../utils/MenuCardSkeleton.vue'

withDefaults(
    defineProps<{
        title: string
        items: ProductResponse[]
        isLoading?: boolean
    }>(),
    {
        isLoading: false,
    }
)

const emit = defineEmits<{
    add: [item: ProductResponse]
}>()
</script>

<template>
    <section>
        <h2 class="font-display text-lg font-semibold text-charcoal-900">
            {{ title }}
        </h2>

        <div class="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            <!-- Loading State -->
            <template v-if="isLoading">
                <MenuCardSkeleton v-for="n in 8" :key="n" />
            </template>

            <!-- Loaded State -->
            <template v-else>
                <MenuCard v-for="item in items" :key="item.id" :item="item" @add="emit('add', $event)" />
            </template>
        </div>
    </section>
</template>