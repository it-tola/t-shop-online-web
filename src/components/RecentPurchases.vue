<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type { ReportOrderProduct } from '../types/orderProduct';
import { useOrderIteamStore } from '../stores/OrderIteam.store';
import { Eye, Trash, SquarePen } from 'lucide-vue-next';
import { useRouter } from 'vue-router';

const router = useRouter();

defineProps<{ purchases: ReportOrderProduct[] }>()
const orderReportProduct = useOrderIteamStore();
const reportOrderProduct = ref<ReportOrderProduct[]>([]);

onMounted(async () => {
  await orderReportProduct.handleReportOrderProduct();
  reportOrderProduct.value = orderReportProduct.reportOrderProduct

})

function statusClass(status: string): string {
  const map: Record<string, string> = {
    PAID: 'bg-emerald-50 text-emerald-700',
    PENDING: 'bg-amber-50 text-amber-700',
    CANCELLED: 'bg-rose-50 text-rose-600',
  }
  return map[status] ?? 'bg-slate-100 text-slate-600'
}

function statusDot(status: string): string {
  const map: Record<string, string> = {
    PAID: 'bg-emerald-500',
    PENDING: 'bg-amber-500',
    CANCELLED: 'bg-rose-500',
  }
  return map[status] ?? 'bg-slate-400'
}
const navigate = (url: string) => {
  router.push(url);
} 
</script>
<template>
  <div class="card animate-slide-up shadow py-5 px-6 mt-6 no-scrollbar" style="animation-delay: 500ms">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-semibold text-slate-800 text-base">Recent Purchase</h2>
      <button @click="navigate('/report-order-prodcut')"
        class="text-xs text-brand-600 font-semibold hover:text-brand-700 transition-colors hover:cursor-pointer">View
        All</button>
    </div>

    <div class="overflow-x-auto sticky h-50 hidden sm:block">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100">
            <th
              class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Date
            </th>
            <th
              class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Thumbnail
            </th>
            <th
              class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Order No</th>
            <th
              class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">
              Product Name</th>
            <th class="text-left px-4 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">orderStatus
            </th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">PaymentName
            </th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">PaymentStatus
            </th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">TotalAmount
            </th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Quantity
            </th>
            <th class="text-left px-6 pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">CustomerName
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in reportOrderProduct.slice(0, 3)" :key="row.orderId"
            class="border-b border-slate-50 hover:bg-slate-50 transition-colors group">
            <td class="px-6 py-4 text-slate-500 text-xs whitespace-nowrap font-mono">{{ row.orderDate }}</td>
            <td><img loading="lazy" class="w-12 h-12 object-cover" :src="row.imageUrl" :alt="row.productName"></td>
            <td class="px-4 py-4 text-slate-600 font-mono text-xs font-medium">{{ row.orderNumber }}</td>
            <td class="px-4 py-4 text-slate-800 font-medium whitespace-nowrap">{{ row.productName }}</td>
            <td class="px-6 py-4">
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                :class="statusClass(row.orderStatus)">
                <span class="w-1.5 h-1.5 rounded-full" :class="statusDot(row.orderStatus)"></span>
                {{ row.orderStatus }}
              </span>
            </td>
            <td class="px-4 py-4 font-bold text-slate-800 font-mono">{{ row.paymentMethodName }}</td>
            <td class="px-6 py-4">
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                :class="statusClass(row.paymentStatus)">
                <span class="w-1.5 h-1.5 rounded-full" :class="statusDot(row.paymentStatus)"></span>
                {{ row.paymentStatus }}
              </span>
            </td>
            <td class="px-4 py-4 font-bold text-slate-800 font-mono">{{ row.totalPrice }}</td>
            <td class="px-4 py-4 font-bold text-slate-800 font-mono">{{ row.quantity }}</td>
            <td class="px-4 py-4 font-bold text-slate-800 font-mono">{{ row.username }}</td>
            <!-- <td class="px-4 py-4 font-bold text-slate-800 font-mono">
              <div class="flex items-center gap-2 mt-2">
                <button type="button"
                  class="bg-success text-white px-2 py-1.5 rounded text-xs w-full hover:bg-primary/80 transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="View">
                  <Eye :size=" 13 " />
                </button>
                <button
                  class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                  title="កែប្រែ">
                  <SquarePen :size=" 13 " />
                </button>
                <button
                  class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                  title="លុប">
                  <Trash :size=" 13 " />
                </button>
              </div>
            </td> -->
          </tr>
          <tr>
            <td colspan="10" class="text-center py-8 text-base-content/50">
              No data available
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="sm:hidden p-1 mt-5">
      <div class="grid grid-cols-2 gap-2">
        <div v-for="(row) in purchases" :key="row.orderId" class=" bg-white rounded shadow p-2 border
        border-gray-200 text-xs">
          <div class="flex flex-col h-full">
            <div class="space-y-0.5 grow">
              <div class="truncate font-medium first-letter:uppercase">
                {{ row.orderDate }}</div>
              <div class="text-gray-500 first-letter:uppercase">{{ row?.productName }}
                {{ row?.orderNumber }}</div>
              <div class="text-gray-500">{{ row?.totalPrice }}</div>
              <div class="truncate text-gray-500" title="{{ students?.status }}">
                <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                  :class="statusClass(row.paymentStatus)">
                  <span class="w-1.5 h-1.5 rounded-full" :class="statusDot(row.paymentStatus)"></span>
                  {{ row.paymentStatus }}
                </span>
              </div>
            </div>
            <div class="flex items-center gap-2 mt-2">
              <button type="button"
                class="bg-[#14A44D] text-white px-2 py-1.5 rounded text-xs w-full hover:bg-[#14A44D]/80 transition-colors flex items-center justify-center cursor-pointer"
                aria-label="View">
                <Eye :size="13" />
              </button>
              <button
                class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                title="កែប្រែ">
                <SquarePen :size="13" />
              </button>
              <button
                class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                title="លុប">
                <Trash :size="13" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

</template>
