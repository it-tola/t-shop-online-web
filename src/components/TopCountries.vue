<template>
  <div class="card animate-slide-up" style="animation-delay: 400ms">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-semibold text-slate-800 text-base">Top Sales Country</h2>
      <button class="text-xs text-brand-600 font-semibold hover:text-brand-700 transition-colors">View All</button>
    </div>

    <div class="space-y-5">
      <div v-for="(country, i) in countries" :key="country.country" class="group">
        <div class="flex items-center justify-between mb-1.5">
          <span class="text-sm font-medium text-slate-700">{{ country.country }}</span>
          <span class="text-sm font-bold text-brand-600">{{ country.percent }}%</span>
        </div>
        <div class="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-700 ease-out"
            :class="barColor(i)"
            :style="{ width: animated ? `${country.percent}%` : '0%' }"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { CountrySale } from '../types'

defineProps<{ countries: CountrySale[] }>()

const animated = ref(false)
onMounted(() => {
  setTimeout(() => { animated.value = true }, 100)
})

function barColor(i: number): string {
  const colors = ['bg-brand-600', 'bg-indigo-400', 'bg-sky-400', 'bg-violet-400']
  return colors[i % colors.length]
}
</script>
