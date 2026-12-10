<template>
  <div class="w-full">
    <!-- Header with Title, Month Selector, and Stats -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
      <div>
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-500/10 border border-brand-200/60 dark:border-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
            <TrendingUp class="w-4 h-4" />
          </div>
          <div>
            <h3 class="text-base font-semibold text-slate-800 dark:text-slate-100 leading-tight">
              Market Cap
            </h3>
            <p class="text-xs text-slate-400 dark:text-slate-500">
              Paid sales revenue timeline by date
            </p>
          </div>
        </div>
      </div>

      <!-- Month Selector -->
      <div class="flex items-center gap-2 self-start sm:self-auto">
        <div class="relative">
          <select
            v-model="selectedMonth"
            class="select select-sm pl-8 pr-8 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 font-medium text-xs focus:ring-2 focus:ring-brand-500/20 cursor-pointer"
          >
            <option v-for="m in monthOptions" :key="m.value" :value="m.value">
              {{ m.label }}
            </option>
          </select>
          <CalendarDays class="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>
    </div>

    <!-- Period KPI Pills -->
    <div v-if="currentRecords.length" class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
      <div class="p-2.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
        <p class="text-[11px] font-medium text-slate-400 dark:text-slate-500">Period Revenue</p>
        <p class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
          ${{ monthStats.totalRevenue.toFixed(2) }}
        </p>
      </div>
      <div class="p-2.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
        <p class="text-[11px] font-medium text-slate-400 dark:text-slate-500">Active Dates</p>
        <p class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
          {{ monthStats.activeDays }} {{ monthStats.activeDays === 1 ? 'day' : 'days' }}
        </p>
      </div>
      <div class="p-2.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
        <p class="text-[11px] font-medium text-slate-400 dark:text-slate-500">Paid Orders</p>
        <p class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
          {{ monthStats.totalOrders }}
        </p>
      </div>
      <div class="p-2.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
        <p class="text-[11px] font-medium text-slate-400 dark:text-slate-500">Avg. / Active Day</p>
        <p class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
          ${{ monthStats.avgRevenuePerDay.toFixed(2) }}
        </p>
      </div>
    </div>

    <!-- Chart Container -->
    <div class="h-[300px] w-full relative">
      <div v-if="loading" class="absolute inset-0 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">
        <div class="flex items-center gap-2">
          <span class="loading loading-spinner loading-sm text-brand-600"></span>
          <span>Loading sales timeline...</span>
        </div>
      </div>
      <div
        v-else-if="loadError"
        class="absolute inset-0 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 text-sm px-4"
      >
        <CalendarX2 class="w-8 h-8 text-amber-500/80 mb-2 stroke-[1.5]" />
        <span>Sales chart data could not be loaded.</span>
        <button type="button" class="mt-2 text-xs font-semibold text-brand-600 hover:underline" @click="loadReport">
          Try again
        </button>
      </div>
      <div
        v-else-if="!monthOptions.length || !currentRecords.length"
        class="absolute inset-0 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-sm"
      >
        <CalendarX2 class="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2 stroke-[1.5]" />
        <span>No paid orders recorded yet.</span>
      </div>
      <Line v-else :data="chartData" :options="chartOptions" />
    </div>

    <!-- Date Report Section -->
    <div class="mt-6 pt-5 border-t border-slate-100 dark:border-white/5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div class="flex items-center gap-2">
            <h4 class="text-sm font-semibold text-slate-800 dark:text-slate-100">Date Report</h4>
            <span v-if="currentRecords.length" class="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
              {{ currentRecords.length }} {{ currentRecords.length === 1 ? 'recorded date' : 'recorded dates' }}
            </span>
          </div>
          <p class="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            Daily revenue performance and order volume breakdown
          </p>
        </div>

        <!-- Sort toggle button -->
        <button
          v-if="currentRecords.length > 1"
          @click="sortDesc = !sortDesc"
          type="button"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <ArrowUpDown class="w-3.5 h-3.5" />
          <span>{{ sortDesc ? 'Newest first' : 'Oldest first' }}</span>
        </button>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="py-10 text-center text-slate-400 dark:text-slate-500 text-sm">
        Loading date report...
      </div>

      <!-- Empty State -->
      <div
        v-else-if="!reportList.length"
        class="py-10 flex flex-col items-center justify-center text-center rounded-xl bg-slate-50/50 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/10"
      >
        <CalendarX2 class="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2 stroke-[1.5]" />
        <p class="text-sm font-medium text-slate-600 dark:text-slate-300">No paid sales recorded</p>
        <p class="text-xs text-slate-400 dark:text-slate-500 mt-1">There are no paid orders for {{ selectedMonthLabel || 'this period' }}.</p>
      </div>

      <!-- Date Cards List / Grid -->
      <!-- <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1 no-scrollbar">
        <div
          v-for="record in reportList"
          :key="record.dateKey"
          class="group relative flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 dark:border-white/5 bg-slate-50/50 hover:bg-slate-100/70 dark:bg-white/[0.02] dark:hover:bg-white/[0.05] transition-all duration-200 shadow-xs hover:shadow"
        >
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="flex flex-col items-center justify-center w-12 h-13 rounded-xl border border-brand-200/60 dark:border-brand-500/20 bg-brand-50/80 dark:bg-brand-500/10 shrink-0">
              <span class="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                {{ record.monthShort }}
              </span>
              <span class="text-base font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
                {{ record.dayNumber }}
              </span>
              <span class="text-[9px] font-medium text-slate-400 dark:text-slate-500">
                {{ record.shortDay }}
              </span>
            </div>

            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {{ record.fullDate }}
                </p>
                <span class="text-xs text-slate-400 dark:text-slate-500 font-normal">({{ record.dayName }})</span>
              </div>

              <div class="flex items-center gap-2 mt-1">
                <span class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <ShoppingBag class="w-3 h-3 text-indigo-500 dark:text-indigo-400" />
                  {{ record.ordersCount }} {{ record.ordersCount === 1 ? 'order' : 'orders' }}
                </span>
                <span class="text-slate-300 dark:text-white/20">•</span>
                <span class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <Package class="w-3 h-3 text-sky-500 dark:text-sky-400" />
                  {{ record.itemsCount }} {{ record.itemsCount === 1 ? 'item' : 'items' }}
                </span>
              </div>

              <div class="flex items-center gap-2 mt-2 w-32 sm:w-40">
                <div class="flex-1 h-1.5 rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-pink-500 transition-all duration-500"
                    :style="{ width: `${Math.min(100, Math.max(8, record.percentOfTotal))}%` }"
                  />
                </div>
                <span class="text-[10px] font-medium text-slate-400 dark:text-slate-500 shrink-0">
                  {{ record.percentOfTotal.toFixed(0) }}%
                </span>
              </div>
            </div>
          </div>

          <div class="text-right pl-3 shrink-0">
            <p class="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              ${{ record.amount.toFixed(2) }}
            </p>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 mt-1 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              PAID
            </span>
          </div>
        </div>
      </div> -->
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue';
import { Line } from 'vue-chartjs';
import { useOrderIteamStore } from '../stores/OrderIteam.store';
import {
  TrendingUp,
  CalendarDays,
  CalendarX2,
  ArrowUpDown,
  ShoppingBag,
  Package,
} from 'lucide-vue-next';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
  type ChartOptions,
  type ScriptableContext,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

export interface DailyReportItem {
  dateKey: string;        // "YYYY-MM-DD"
  label: string;          // "Nov 16"
  fullDate: string;       // "Nov 16, 2026"
  dayName: string;        // "Monday"
  shortDay: string;       // "Mon"
  monthShort: string;     // "Nov"
  dayNumber: number;      // 16
  amount: number;         // 45.00
  ordersCount: number;    // unique orders count
  itemsCount: number;     // total products quantity count
  percentOfTotal: number; // percentage of month's total revenue
}

const orderStore = useOrderIteamStore();
const loading = ref(false);
const loadError = ref(false);
const sortDesc = ref(true);

function parseDateKey(dateKey: string | Date): Date {
  if (dateKey instanceof Date) return dateKey;
  const parts = dateKey.split('-');
  if (parts.length >= 3) {
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2].slice(0, 2));
    return new Date(y, m, d);
  }
  return new Date(dateKey);
}

// -----------------------------
// 1. Group store report into daily breakdown mapped by month "YYYY-MM"
// -----------------------------
const dailyReportsByMonth = computed<Record<string, DailyReportItem[]>>(() => {
  const items = orderStore.reportOrderProduct || [];

  // Filter only PAID items
  const paidItems = items.filter((item) => (item.paymentStatus || '').toUpperCase() === 'PAID');

  // Group by dateKey: "YYYY-MM-DD"
  const byDateMap: Record<
    string,
    {
      dateKey: string;
      amount: number;
      itemsCount: number;
      orderKeys: Set<string>;
    }
  > = {};

  for (const item of paidItems) {
    if (!item.orderDate) continue;
    const rawDate =
      typeof item.orderDate === 'string'
        ? item.orderDate
        : (item.orderDate as Date).toISOString();
    const dateKey = rawDate.slice(0, 10);
    if (!dateKey || dateKey.length < 10) continue;

    if (!byDateMap[dateKey]) {
      byDateMap[dateKey] = {
        dateKey,
        amount: 0,
        itemsCount: 0,
        orderKeys: new Set<string>(),
      };
    }

    byDateMap[dateKey].amount += Number(item.totalPrice || 0);
    byDateMap[dateKey].itemsCount += Number(item.quantity || 1);
    if (item.orderNumber) {
      byDateMap[dateKey].orderKeys.add(item.orderNumber);
    } else if (item.orderId) {
      byDateMap[dateKey].orderKeys.add(item.orderId);
    }
  }

  // Group by month: "YYYY-MM"
  const byMonth: Record<string, DailyReportItem[]> = {};
  const sortedDates = Object.keys(byDateMap).sort();

  for (const dateKey of sortedDates) {
    const monthKey = dateKey.slice(0, 7); // "YYYY-MM"
    if (!byMonth[monthKey]) {
      byMonth[monthKey] = [];
    }

    const entry = byDateMap[dateKey];
    const dateObj = parseDateKey(dateKey);
    const label = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const fullDate = dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
    const shortDay = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
    const monthShort = dateObj.toLocaleDateString('en-US', { month: 'short' });
    const dayNumber = dateObj.getDate();

    byMonth[monthKey].push({
      dateKey,
      label,
      fullDate,
      dayName,
      shortDay,
      monthShort,
      dayNumber,
      amount: entry.amount,
      ordersCount: entry.orderKeys.size || 1,
      itemsCount: entry.itemsCount,
      percentOfTotal: 0,
    });
  }

  // Calculate percentOfTotal for each day in its month
  for (const monthKey of Object.keys(byMonth)) {
    const list = byMonth[monthKey];
    const monthTotal = list.reduce((sum, d) => sum + d.amount, 0);
    for (const d of list) {
      d.percentOfTotal = monthTotal > 0 ? (d.amount / monthTotal) * 100 : 0;
    }
  }

  return byMonth;
});

// -----------------------------
// 2. Month selector options
// -----------------------------
const monthOptions = computed(() =>
  Object.keys(dailyReportsByMonth.value)
    .sort()
    .map((key) => {
      const [year, month] = key.split('-');
      const label = new Date(Number(year), Number(month) - 1, 1).toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
      });
      return { value: key, label };
    })
);

const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const selectedMonth = ref('');

const selectedMonthLabel = computed(() => {
  const match = monthOptions.value.find((m) => m.value === selectedMonth.value);
  return match?.label || '';
});

// Chronological records for chart
const currentRecords = computed(() => {
  return dailyReportsByMonth.value[selectedMonth.value] || [];
});

// User-sorted records for date report list (newest first by default)
const reportList = computed(() => {
  const list = [...currentRecords.value];
  return sortDesc.value ? list.reverse() : list;
});

// Month summary metrics
const monthStats = computed(() => {
  const list = currentRecords.value;
  const totalRevenue = list.reduce((sum, d) => sum + d.amount, 0);
  const totalOrders = list.reduce((sum, d) => sum + d.ordersCount, 0);
  const totalItems = list.reduce((sum, d) => sum + d.itemsCount, 0);
  const activeDays = list.length;
  const avgRevenuePerDay = activeDays > 0 ? totalRevenue / activeDays : 0;

  return {
    totalRevenue,
    totalOrders,
    totalItems,
    activeDays,
    avgRevenuePerDay,
  };
});

// -----------------------------
// 3. Chart data & options builder
// -----------------------------
const chartData = ref<{ labels: string[]; datasets: any[] }>({ labels: [], datasets: [] });

function buildDataset() {
  const records = currentRecords.value;
  if (!records.length) {
    chartData.value = { labels: [], datasets: [] };
    return;
  }

  // Display actual dates (e.g. "Nov 16", "Sep 19") instead of 1, 2, 3!
  const labels = records.map((r) => r.label);
  const data = records.map((r) => r.amount);

  chartData.value = {
    labels,
    datasets: [
      {
        label: 'Market Cap Revenue',
        data,
        borderWidth: 3,
        pointRadius: records.length === 1 ? 6 : 4,
        pointHoverRadius: 7,
        pointHoverBackgroundColor: '#C900BD',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        tension: 0.35,
        fill: true,
        backgroundColor: (context: ScriptableContext<'line'>) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return 'transparent';
          const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, 'rgba(201, 0, 189, 0.22)');
          gradient.addColorStop(0.5, 'rgba(34, 76, 209, 0.08)');
          gradient.addColorStop(1, 'rgba(11, 132, 206, 0.0)');
          return gradient;
        },
        borderColor: (context: ScriptableContext<'line'>) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return '#0B84CE';

          const gradient = ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0);
          gradient.addColorStop(0, '#0B84CE');
          gradient.addColorStop(0.25, '#224CD1');
          gradient.addColorStop(0.5, '#7107C6');
          gradient.addColorStop(0.75, '#C900BD');
          gradient.addColorStop(1, '#D80155');
          return gradient;
        },
      },
    ],
  };
}

const chartOptions = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: {
    duration: 800,
    easing: 'easeInOutCubic',
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      mode: 'index',
      intersect: false,
      backgroundColor: '#111318',
      titleColor: '#f1f5f9',
      bodyColor: '#cbd5e1',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      padding: 12,
      cornerRadius: 10,
      displayColors: false,
      callbacks: {
        title: (items: any[]) => {
          const idx = items[0]?.dataIndex;
          const records = currentRecords.value;
          const record = records[idx];
          return record ? `${record.fullDate} (${record.dayName})` : '';
        },
        label: (context: any) => {
          const idx = context.dataIndex;
          const records = currentRecords.value;
          const record = records[idx];
          if (!record) return ` Revenue: $${Number(context.raw || 0).toFixed(2)}`;
          return [
            ` Revenue: $${record.amount.toFixed(2)}`,
            ` Orders:  ${record.ordersCount} order${record.ordersCount > 1 ? 's' : ''} (${record.itemsCount} item${record.itemsCount > 1 ? 's' : ''})`,
            ` Share:   ${record.percentOfTotal.toFixed(1)}% of month revenue`,
          ];
        },
      },
    },
  },
  scales: {
    x: {
      grid: {
        color: 'rgba(148, 163, 184, 0.08)',
      },
      ticks: {
        color: '#64748b',
        font: { size: 11 },
        autoSkip: false,
        maxRotation: 0,
        minRotation: 0,
      },
    },
    y: {
      position: 'right',
      beginAtZero: true,
      grid: {
        color: 'rgba(148, 163, 184, 0.08)',
      },
      ticks: {
        color: '#64748b',
        font: { size: 11 },
        callback: (value: any) => `$${Number(value).toFixed(2)}`,
      },
    },
  },
}));

// -----------------------------
// 4. Lifecycle & Watchers
// -----------------------------
async function loadReport() {
  loading.value = true;
  loadError.value = false;
  try {
    if (!orderStore.reportOrderProduct?.length) {
      await orderStore.handleReportOrderProduct();
    }
  } catch (error) {
    console.error('Failed to load sales chart:', error);
    loadError.value = true;
  } finally {
    loading.value = false;
  }

  const months = Object.keys(dailyReportsByMonth.value).sort();
  if (!selectedMonth.value || !dailyReportsByMonth.value[selectedMonth.value]) {
    selectedMonth.value = dailyReportsByMonth.value[currentMonth]
      ? currentMonth
      : months[months.length - 1] ?? '';
  }

  setTimeout(buildDataset, 50);
}

onMounted(loadReport);

watch(selectedMonth, () => {
  buildDataset();
});

watch(
  dailyReportsByMonth,
  (newMap) => {
    const months = Object.keys(newMap).sort();
    if (months.length) loadError.value = false;
    if (!selectedMonth.value || !newMap[selectedMonth.value]) {
      selectedMonth.value = newMap[currentMonth]
        ? currentMonth
        : months[months.length - 1] ?? '';
    }
    buildDataset();
  },
  { deep: true }
);
</script>
