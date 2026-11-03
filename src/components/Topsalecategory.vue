 <template>
  <div class="card animate-slide-up" style="animation-delay: 400ms">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-semibold text-slate-800 text-base">Top Sales Category</h2>
      <button class="text-xs text-brand-600 font-semibold hover:text-brand-700 transition-colors">View All</button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-sm text-slate-400">Loading...</div>

    <!-- Error -->
    <div v-else-if="error" class="text-sm text-red-500">{{ error }}</div>

    <!-- Empty -->
    <div v-else-if="!categorySaleReport.length" class="text-sm text-slate-400">No data available</div>

    <!-- Data -->
    <div v-else class="space-y-5">
      <div v-for="(item, i) in categorySaleReport" :key="String(item.categoryName)" class="group">
        <div class="flex items-center justify-between mb-1.5">
          <span class="text-sm font-medium text-slate-700">
            {{ item.categoryName }}
            <span class="text-xs text-slate-400 font-normal">({{ item.total }})</span>
          </span>
          <span class="text-sm font-bold text-brand-600">{{ item.percentage }}%</span>
        </div>
        <div class="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-700 ease-out"
            :class="barColor(i)"
            :style="{ width: animated ? `${item.percentage}%` : '0%' }"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useCategorySaleReportStore } from '../stores/category.store'

const store = useCategorySaleReportStore()
const { categorySaleReport, loading, error } = storeToRefs(store)

const animated = ref(false)

onMounted(async () => {
  await store.loadCategorySaleReport()
  // wait one tick after data renders so the bar width transition runs from 0%
  setTimeout(() => { animated.value = true }, 100)
})

function barColor(i: number): string {
  const colors = ['bg-brand-600', 'bg-indigo-400', 'bg-sky-400', 'bg-violet-400']
  return colors[i % colors.length]
}
</script>  