<script setup lang="ts">
import type { ProductResponse } from '../types/Product'

defineProps<{
  item: ProductResponse
}>()

const emit = defineEmits<{
  add: [item: ProductResponse]
}>()
</script>

<template>

  <article class="bg-white rounded shadow-sm p-2 border border-stone-200 text-xs cursor-pointer group flex flex-col justify-between">
    <div class="aspect-square w-full overflow-hidden rounded-xl bg-gray-100">
        <img fetchpriority="high" v-if="item.thumbnail" :src="item.thumbnail" :alt="item.name"
          class="h-full w-full object-cover transition-transform duration-300 hover:scale-105" />

        <div v-else class="flex h-full items-center justify-center text-sm text-gray-400">
          No Image
        </div>
    </div>
    <div class="mt-3">
      <h3 class="font-body text-sm font-medium leading-snug text-charcoal-900">
        {{ item.name }}
      </h3>
    </div>

    <div class="mt-3 flex items-center justify-between gap-2">
      <div>
        <!-- Discount price -->
        <template v-if="item.discountPrice != null">
          <span class="font-mono text-sm font-semibold text-charcoal-900">
            ${{ item.discountPrice.toFixed(2) }}
          </span>
          <span v-if="item.salePrice != null" class="ml-2 text-xs text-gray-400 line-through">
            ${{ item.salePrice.toFixed(2) }}
          </span>
        </template>

        <!-- Normal price -->
        <span v-else class="font-mono text-sm font-semibold text-charcoal-900">
          ${{ item.salePrice?.toFixed(2) ?? '0.00' }}
        </span>

      </div>

      <button type="button" aria-label="Add to Cart"
        class="btn btn-sm rounded-full border-none bg-basil-500 px-4 font-body text-xs font-semibold normal-case text-cream-50 hover:bg-basil-600 disabled:bg-gray-400"
        :disabled="item.availableStock <= 0 ||
          !item.isActive
          " @click="emit('add', item)">

        {{
          !item.isActive
            ? 'Inactive'
            : item.availableStock <= 0 ? 'Out of Stock' : 'Add' }} </button>

    </div>

    <p class="mt-2 text-xs text-gray-500">
      Stock: {{ item.availableStock }}
    </p>

  </article>

</template>