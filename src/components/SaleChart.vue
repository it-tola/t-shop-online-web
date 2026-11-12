<template>
  <div class="w-full">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-sm font-semibold text-slate-800 dark:text-slate-100">Market Cap</h3>

      <div class="flex items-center gap-2">
        <select v-model="selectedMonth"
          class="select select-sm rounded-full bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 font-medium">
          <option v-for="m in monthOptions" :key="m.value" :value="m.value">
            {{ m.label }}
          </option>
        </select>

      </div>
    </div>
    <div class="h-[350px] w-full relative">
      <div v-if="loading" class="absolute inset-0 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">
        Loading...
      </div>
      <div v-else-if="!monthOptions.length"
        class="absolute inset-0 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">
        No paid orders yet.
      </div>
      <Line v-else :data="chartData" :options="chartOptions" />
    </div>
    <div class="flex items-center justify-between mt-3 mb-1">
      <h3 class="text-xs font-medium text-slate-400 dark:text-slate-500">Date Report</h3>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue';
import { Line } from 'vue-chartjs';
import { useOrderIteamStore } from '../stores/OrderIteam.store';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  type ScriptableContext,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

const orderStore = useOrderIteamStore();
const loading = ref(false);

// -----------------------------
// 1. Group the store's flat { 'YYYY-MM-DD': total } map into
//    { 'YYYY-MM': number[] } ordered by day, for the month dropdown.
// -----------------------------
type MonthlyData = Record<string, number[]>;

const rawDataByMonth = computed<MonthlyData>(() => {
  const byDate = orderStore.totalPriceByDate; // { '2026-08-11': 110, '2026-08-02': 220, ... }
  const dates = Object.keys(byDate).sort(); // chronological

  return dates.reduce((acc: MonthlyData, dateKey) => {
    const monthKey = dateKey.slice(0, 7); // 'YYYY-MM'
    if (!acc[monthKey]) acc[monthKey] = [];
    acc[monthKey].push(byDate[dateKey]);
    return acc;
  }, {});
});

// -----------------------------
// 2. Day labels
// -----------------------------
function getDaysInMonth(key: string): number {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

function getDayLabels(key: string): string[] {
  const days = rawDataByMonth.value[key]?.length ?? getDaysInMonth(key);
  return Array.from({ length: days }, (_, i) => `${i + 1}`);
}

// -----------------------------
// 3. Month selector state, driven by store data
// -----------------------------
const monthOptions = computed(() =>
  Object.keys(rawDataByMonth.value)
    .sort()
    .map((key) => {
      const [year, month] = key.split('-');
      const label = new Date(Number(year), Number(month) - 1)
        .toLocaleString('en-US', { month: 'long', year: 'numeric' });
      return { value: key, label };
    })
);

const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const selectedMonth = ref('');

// -----------------------------
// 4. Chart data builder
// -----------------------------
const chartData = ref<{ labels: string[]; datasets: any[] }>({ labels: [], datasets: [] });

function buildDataset() {
  const prices = rawDataByMonth.value[selectedMonth.value];
  if (!prices) return;

  const labels = getDayLabels(selectedMonth.value);

  chartData.value = {
    labels,
    datasets: [
      {
        label: 'Market Cap',
        data: prices,
        borderWidth: 3,
        pointRadius: 1,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: '#C900BD',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        tension: 0.4,
        fill: false,
        borderColor: (context: ScriptableContext<'line'>) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return '#0B84CE';

          const gradient = ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0);
          gradient.addColorStop(0, '#0B84CE');
          gradient.addColorStop(0.2, '#224CD1');
          gradient.addColorStop(0.4, '#3A11C7');
          gradient.addColorStop(0.6, '#7107C6');
          gradient.addColorStop(0.8, '#C900BD');
          gradient.addColorStop(1, '#D80155');
          return gradient;
        },
      },
    ],
  };
}

// -----------------------------
// 5. Fetch on mount, then pick default month + build chart
// -----------------------------
onMounted(async () => {
  loading.value = true;
  await orderStore.handleReportOrderProduct();
  loading.value = false;

  const months = Object.keys(rawDataByMonth.value).sort();
  selectedMonth.value = rawDataByMonth.value[currentMonth]
    ? currentMonth
    : months[months.length - 1] ?? '';

  setTimeout(buildDataset, 50);
});

watch(selectedMonth, () => {
  buildDataset();
});

// re-build if the store's underlying data ever changes after mount
watch(rawDataByMonth, () => {
  if (selectedMonth.value) buildDataset();
});

const chartOptions = ref({
  responsive: true,
  maintainAspectRatio: false,
  animation: {
    duration: 1200,
    easing: 'easeInOutCubic' as const,
    onProgress(ctx: { currentStep: number; numSteps: number }) {
      const progress = ctx.currentStep / ctx.numSteps;
      (ctx as any).chart.options.plugins.clipReveal.progress = progress;
    },
    onComplete(ctx: { currentStep: number; numSteps: number }) {
      (ctx as any).chart.options.plugins.clipReveal.progress = 1;
    },
  },
  plugins: {
    clipReveal: { progress: 0 },
    legend: { display: false },
    tooltip: {
      mode: 'index' as const,
      intersect: false,
      backgroundColor: '#171924',
      titleColor: '#a1a7bb',
      bodyColor: '#fff',
      borderColor: '#222531',
      borderWidth: 1,
      padding: 10,
      displayColors: false,
      callbacks: {
        label: (context: any) => `$${context.raw.toFixed(2)}`,
      },
    },
  },
  scales: {
    x: {
      grid: { color: 'rgba(255, 255, 255, 0.04)' },
      ticks: { color: '#64748b', font: { size: 11 }, autoSkip: false, maxRotation: 0, minRotation: 0 },
    },
    y: {
      position: 'right' as const,
      grid: { color: 'rgba(255, 255, 255, 0.04)' },
      ticks: { color: '#64748b', font: { size: 11 }, callback: (value: any) => `$${Number(value).toFixed(2)}` },
    },
  },
})
</script>