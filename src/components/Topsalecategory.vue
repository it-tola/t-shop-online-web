 <template>
  <div class="animate-slide-up" style="animation-delay: 400ms">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-bold text-slate-800 dark:text-slate-100 text-base">Top Sales Category</h2>
      <button class="text-xs text-[#14A44D] dark:text-emerald-400 font-semibold hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer">View All</button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-sm text-slate-400 dark:text-slate-500">Loading...</div>

    <!-- Error -->
    <div v-else-if="error" class="text-sm text-rose-500">{{ error }}</div>

    <!-- Empty -->
    <div v-else-if="!categorySaleReport.length" class="text-sm text-slate-400 dark:text-slate-500">No data available</div>

    <!-- Data -->
    <div v-else class="space-y-5">
      <div v-for="(item, i) in categorySaleReport" :key="String(item.categoryName)" class="group">
        <div class="flex items-center justify-between mb-1.5">
          <span class="text-sm font-medium text-slate-700 dark:text-slate-300">
            {{ item.categoryName }}
            <span class="text-xs text-slate-400 dark:text-slate-500 font-normal">({{ item.total }})</span>
          </span>
          <span class="text-sm font-bold text-emerald-600 dark:text-emerald-400">{{ item.percentage }}%</span>
        </div>
        <div class="h-2 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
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