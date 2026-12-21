<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { ReportOrderProduct } from '../types/orderProduct'
import { useOrderIteamStore } from '../stores/OrderIteam.store'
import { User, ChevronRight, X, Package, Check, CreditCard, Calendar, Hash, Tag, ArrowRight } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { SkeletonColumn } from '../types/types'

const router = useRouter()

const props = defineProps<{ purchases?: ReportOrderProduct[] }>()
const orderReportProductStore = useOrderIteamStore()
const isLoading = ref(true)
const imageFailed = ref<Record<string, boolean>>({})

// Detail Modal state
const isModalOpen = ref(false)
const selectedPurchase = ref<ReportOrderProduct | null>(null)

const displayPurchases = computed<ReportOrderProduct[]>(() => {
  if (props.purchases && props.purchases.length > 0) {
    return props.purchases
  }
  return orderReportProductStore.reportOrderProduct || []
})

onMounted(async () => {
  if (!props.purchases || props.purchases.length === 0) {
    isLoading.value = true
    try {
      await orderReportProductStore.handleReportOrderProduct()
    } catch (error) {
      console.error('Failed to load recent purchases:', error)
    } finally {
      isLoading.value = false
    }
  } else {
    isLoading.value = false
  }
})

function formatMoney(amount?: number | string): string {
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount || 0))
  return isNaN(num) ? '0.00' : num.toFixed(2)
}

function onImageError(key: string) {
  imageFailed.value[key] = true
}

function openModal(row: ReportOrderProduct) {
  selectedPurchase.value = row
  isModalOpen.value = true
}

function closeModal() {
  isModalOpen.value = false
  selectedPurchase.value = null
}

function getProductStatusMeta(statusRaw?: string) {
  let status = (statusRaw || 'PENDING').toUpperCase()
  if (status === 'PAID') status = 'PROCESSING'
  switch (status) {
    case 'DELIVERED':
      return {
        title: 'Delivered',
        description: 'Package has been successfully delivered to customer.',
        badgeClasses: 'bg-green-50 text-green-500 border-green-200',
        dotClass: 'bg-green-500',
        step: 4,
      }
    case 'SHIPPING':
      return {
        title: 'On The Way',
        description: 'Courier is currently delivering this order.',
        badgeClasses: 'bg-blue-50 text-blue-700 border-blue-200',
        dotClass: 'bg-blue-500',
        step: 3,
      }
    case 'PROCESSING':
      return {
        title: 'Processing',
        description: 'Order confirmed and being prepared at warehouse.',
        badgeClasses: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        dotClass: 'bg-indigo-500',
        step: 2,
      }
    case 'PAID':
      return {
        title: 'Payment Confirmed',
        description: 'Payment successful. Awaiting fulfillment.',
        badgeClasses: 'bg-green-50 text-green-500 border-green-200',
        dotClass: 'bg-green-500',
        step: 2,
      }
    case 'CANCELLED':
      return {
        title: 'Cancelled',
        description: 'This order was cancelled.',
        badgeClasses: 'bg-rose-50 text-rose-700 border-rose-200',
        dotClass: 'bg-rose-500',
        step: 0,
      }
    default:
      return {
        title: status,
        description: 'Order placed, awaiting confirmation.',
        badgeClasses: 'bg-amber-50 text-amber-700 border-amber-200',
        dotClass: 'bg-amber-500',
        step: 1,
      }
  }
}

function statusClass(status: string): string {
  const s = (status || '').toUpperCase()
  const map: Record<string, string> = {
    PAID: 'bg-green-50 dark:bg-green-950/40 text-green-500 dark:text-green-400 border-green-200 dark:border-green-800/40',
    DELIVERED: 'bg-green-50 dark:bg-green-950/40 text-green-500 dark:text-green-400 border-green-200 dark:border-green-800/40',
    PENDING: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40',
    UNPAID: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/40',
    PROCESSING: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/40',
    SHIPPING: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/40',
    CANCELLED: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/40',
  }
  return map[s] ?? 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
}

function statusDot(status: string): string {
  const s = (status || '').toUpperCase()
  const map: Record<string, string> = {
    PAID: 'bg-emerald-500',
    DELIVERED: 'bg-emerald-500',
    PENDING: 'bg-amber-500',
    UNPAID: 'bg-rose-500',
    PROCESSING: 'bg-indigo-500',
    SHIPPING: 'bg-blue-500',
    CANCELLED: 'bg-rose-500',
  }
  return map[s] ?? 'bg-slate-400'
}

const navigate = (url: string) => {
  router.push(url)
}

const orderColumns = ref<SkeletonColumn[]>([
  { type: 'text', class: 'h-4 w-20' },
  { type: 'image', class: 'h-12 w-12' },
  { type: 'text', class: 'h-4 w-24' },
  { type: 'text', class: 'h-4 w-32' },
  { type: 'badge', class: 'h-6 w-20' },
  { type: 'text', class: 'h-4 w-20' },
  { type: 'badge', class: 'h-6 w-20' },
  { type: 'text', class: 'h-4 w-16' },
  { type: 'text', class: 'h-4 w-8' },
  { type: 'text', class: 'h-4 w-20' },
])
</script>

<template>
  <div
    class="card animate-slide-up sm:shadow bg-white dark:bg-[#111318] rounded-md sm:rounded-md border-none dark:border-white/5 py-2 px-4 sm:px-6 mt-2 no-scrollbar ml-2"
    style="animation-delay: 500ms">
    <!-- Header -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="font-bold text-slate-800 dark:text-slate-100 text-base sm:text-lg">Recent Purchases</h2>
        <p class="text-[11px] text-slate-400 dark:text-slate-500">Latest customer orders and transactions</p>
      </div>
      <button @click="navigate('/report-order-product')" type="button" aria-label="view all"
        class="text-xs text-green-500 dark:text-green-500 font-bold hover:text-green-600 dark:hover:text-green-500 transition-colors hover:cursor-pointer flex items-center gap-1 bg-green-50 dark:bg-green-950/30 px-3 py-1.5 rounded-md border border-green-500 dark:border-green-800/30">
        View All
        <ArrowRight class="w-3.5 h-3.5" aria-hidden="true"/>
      </button>
    </div>

    <!-- Desktop Table View (>= sm)                                                -->
    <div class="overflow-x-auto hidden sm:block no-scrollbar">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100 dark:border-white/5">
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide whitespace-nowrap">
              Date</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide whitespace-nowrap">
              Thumbnail</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide whitespace-nowrap">
              Order No</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide whitespace-nowrap">
              Product Name</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide">
              Order Status</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide">
              Payment</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide">
              Payment Status</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide">
              Total</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide">
              Qty</th>
            <th
              class="text-left px-4 pb-3 text-[14px] font-semibold text-slate-500 dark:text-slate-600 uppercase tracking-wide">
              Customer</th>
          </tr>
        </thead>
        <tbody>
          <!-- Skeleton Loader -->
          <SkeletonMore v-if="isLoading" :rows="5" :columns="orderColumns" />

          <!-- Data Rows -->
          <template v-else-if="displayPurchases
            .length > 0">
            <tr v-for="row in displayPurchases.filter(row => row.orderStatus?.toUpperCase() !== 'DELIVERED')
              .slice(0, 5)" :key="row.orderId + (row.productId || '')" @click="openModal(row)"
              class="border-b border-slate-50 dark:border-white/5 hover:bg-slate-50/80 dark:hover:bg-white/3 transition-colors group cursor-pointer"
              title="Click to view full purchase details">
              <td class="px-4 py-3.5 text-slate-500 dark:text-slate-400 text-[14px] whitespace-nowrap">{{
                row.orderDate }}</td>
              <td class="px-4 py-3.5">
                <img v-if="row.imageUrl" fetchpriority="high" class="w-10 h-10 object-cover" :src="row.imageUrl"
                  :alt="row.productName" />
              </td>
              <td class="px-4 py-3.5 text-slate-600 dark:text-slate-300 text-[14px] font-bold">#{{ row.orderNumber
                }}</td>
              <td class="px-4 py-3.5 max-w-50">
                <div class="text-slate-800 dark:text-slate-100 font-semibold truncate">{{ row.productName }}</div>
                <div class="flex items-center gap-1 mt-0.5 flex-wrap">
                  <span v-if="row.brandName"
                    class="text-[9px] font-bold text-green-500 dark:text-green-500 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded uppercase">
                    {{ row.brandName }}
                  </span>
                  <span v-if="row.categoryName"
                    class="text-[9px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-1.5 py-0.2 rounded">
                    {{ row.categoryName }}
                  </span>
                </div>
              </td>
              <td class="px-4 py-3.5">
                <span class="inline-flex items-center gap-1.5 text-[14px] font-semibold px-2.5 py-1 rounded-md border"
                  :class="statusClass(row.orderStatus)">
                  <span class="w-1.5 h-1.5 rounded-md" :class="statusDot(row.orderStatus)"></span>
                  {{ row.orderStatus }}
                </span>
              </td>
              <td class="px-4 py-3.5 text-slate-700 dark:text-slate-300 text-[14px]">{{
                row.paymentMethodName ||
                row.paymentMethod || '—' }}</td>
              <td class="px-4 py-3.5">
                <span class="inline-flex items-center gap-1.5 text-[14px] font-semibold px-2 py-0.5 rounded-md border"
                  :class="statusClass(row.paymentStatus || 'UNPAID')">
                  <span class="w-1.5 h-1.5 rounded-md" :class="statusDot(row.paymentStatus || 'UNPAID')"></span>
                  {{ row.paymentStatus || 'UNPAID' }}
                </span>
              </td>
              <td class="px-4 py-3.5 font-bold text-green-500 dark:text-green-500 font-mono text-[14px]">${{
                formatMoney(row.totalPrice) }}</td>
              <td class="px-4 py-3.5 text-slate-700 dark:text-slate-300 font-semibold text-xs">{{ row.quantity }}</td>
              <td class="px-4 py-3.5 text-slate-700 dark:text-slate-300 text-xs font-medium max-w-30 truncate">{{
                row.username || 'Customer' }}</td>
            </tr>
          </template>

          <!-- Empty State -->
          <tr v-else>
            <td colspan="10" class="text-center py-10 text-slate-400 text-xs">
              No recent purchases found.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Mobile Card View (< sm) — Styled like Customer Order                      -->

    <div class="sm:hidden space-y-3 pt-1">
      <!-- Mobile Skeleton Loader -->
      <template v-if="isLoading">
        <div v-for="n in 3" :key="n" class="bg-white rounded-2xl border border-slate-100 p-3.5 space-y-3 animate-pulse">
          <div class="flex items-center justify-between">
            <div class="h-3.5 bg-slate-200 rounded w-24"></div>
            <div class="h-5 bg-slate-200 rounded-full w-16"></div>
          </div>
          <div class="flex items-center gap-3">
            <div class="w-16 h-16 bg-slate-200 rounded-xl shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="h-4 bg-slate-200 rounded w-3/4"></div>
              <div class="h-3 bg-slate-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </template>

      <!-- Mobile Data Cards -->
      <template v-else-if="displayPurchases.length > 0">
        <div v-for="row in displayPurchases
          .filter(row => row.orderStatus?.toUpperCase() !== 'DELIVERED').slice(0, 5)"
          :key="row.orderId + (row.productId || '')" @click="openModal(row)"
          class="bg-white rounded-2xl border border-slate-100 shadow-xs hover:shadow-md p-3.5 transition-all duration-200 cursor-pointer active:scale-[0.99] space-y-2.5 group">
          <!-- Card Header: Order No, Date, Status Badge -->
          <div class="flex items-center justify-between pb-2 border-b border-slate-100/80">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="text-xs font-mono font-bold text-slate-900">#{{ row.orderNumber }}</span>
              <span class="text-[11px] text-slate-400 font-mono truncate">• {{ row.orderDate }}</span>
            </div>
            <span
              class="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0"
              :class="getProductStatusMeta(row.orderStatus).badgeClasses">
              <span class="w-1.5 h-1.5 rounded-full" :class="getProductStatusMeta(row.orderStatus).dotClass"></span>
              {{ row.orderStatus }}
            </span>
          </div>

          <!-- Card Body: Thumbnail & Details -->
          <div class="flex items-start gap-3">
            <!-- Product Thumbnail with fallback -->
            <div class="w-16 h-16 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0">
              <img v-if="row.imageUrl && !imageFailed['m_' + row.orderId + row.productId]" :src="row.imageUrl"
                :alt="row.productName" class="w-full h-full object-cover group-hover:scale-105 transition-transform"
                @error="onImageError('m_' + row.orderId + row.productId)" />
              <div v-else
                class="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 font-bold text-xs uppercase">
                {{ (row.productName || 'SK').slice(0, 2) }}
              </div>
            </div>

            <!-- Product & Customer Information -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span v-if="row.brandName"
                  class="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded uppercase">
                  {{ row.brandName }}
                </span>
                <span v-if="row.categoryName"
                  class="text-[9px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                  {{ row.categoryName }}
                </span>
                <span v-if="!row.brandName && !row.categoryName"
                  class="text-[9px] font-bold tracking-wider text-emerald-600 uppercase">Product</span>
                <span class="text-[10px] text-slate-400 font-medium">• Status & Info</span>
              </div>

              <p class="text-xs font-bold text-slate-900 truncate leading-snug mt-1">
                {{ row.productName }}
              </p>

              <div class="flex items-center gap-2 mt-1">
                <span class="text-xs font-extrabold text-green-500">
                  ${{ formatMoney(row.totalPrice) }}
                </span>
                <span class="text-[11px] text-slate-400 font-medium">
                  &middot; Qty {{ row.quantity }}
                </span>
              </div>

              <!-- Customer & Payment row -->
              <div class="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-500 truncate">
                <User aria-hidden="true" class="w-3 h-3 text-slate-400 shrink-0" />
                <span class="truncate font-medium">{{ row.username || 'Customer' }}</span>
                <span class="text-slate-300">•</span>
                <span class="text-slate-600 font-mono text-[10px]">{{ row.paymentMethodName || row.paymentMethod || '—'
                  }}</span>
              </div>
            </div>

            <ChevronRight aria-hidden="true"
              class="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition shrink-0 mt-3" />
          </div>

          <!-- Card Footer: Payment status & View Details CTA -->
          <div class="pt-2 flex items-center justify-between text-[11px] border-t border-slate-50">
            <span class="inline-flex items-center gap-1 text-[11px] text-slate-500">
              Payment:
              <span class="font-bold font-mono"
                :class="(row.paymentStatus || '').toUpperCase() === 'PAID' ? 'text-green-500' : 'text-slate-600'">
                {{ row.paymentStatus || 'UNPAID' }}
              </span>
            </span>
            <span
              class="text-green-500 font-bold text-[16px] flex items-center gap-0.5 group-hover:translate-x-0.5 transition">
              View Details &rarr;
            </span>
          </div>
        </div>
      </template>

      <!-- Empty State -->
      <div v-else class="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
        <Package aria-hidden="true" class="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <p class="text-xs font-bold text-slate-600">No purchases found</p>
        <p class="text-[11px] text-slate-400 mt-0.5">Recent purchases will appear here as orders come in</p>
      </div>
    </div>

  </div>



  <!-- Product Status & Information Modal (Matching Customer Order UX)          -->
  <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0"
    enter-to-class="opacity-100" leave-active-class="transition duration-150 ease-in" leave-from-class="opacity-100"
    leave-to-class="opacity-0">
    <div v-if="isModalOpen && selectedPurchase"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-xs"
      @click.self="closeModal">
      <div
        class="w-full sm:max-w-xl bg-white dark:bg-slate-900 dark:ring-1 dark:ring-white/10 dark:scheme-dark rounded-t-3xl sm:rounded-md overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        <!-- Modal Header -->
        <div
          class="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900 shrink-0">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-green-600 dark:text-green-400">Order
              Product
            </p>
            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">Status & Information</h3>
          </div>
          <button type="button" @click="closeModal" aria-label="Close"
            class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 transition cursor-pointer">
            <X aria-hidden="true" class="w-4 h-4" />
          </button>
        </div>

        <!-- Modal Body -->
        <div class="p-5 overflow-y-auto space-y-4 text-left">
          <!-- Product Header snippet -->
          <div
            class="flex items-start gap-3.5 p-3 rounded-md bg-slate-100 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
            <div
              class="w-16 h-16 rounded-md overflow-hidden bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shrink-0">
              <img v-if="selectedPurchase.imageUrl" fetchpriority="high" class="w-full h-full object-cover"
                :src="selectedPurchase.imageUrl" :alt="selectedPurchase.productName" />
              <div v-else
                class="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 font-bold text-sm uppercase">
                {{ (selectedPurchase.productName || 'SK').slice(0, 2) }}
              </div>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap mb-1">
                <span v-if="selectedPurchase.brandName"
                  class="text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:text-green-300 dark:bg-green-500/15 px-2 py-0.5 rounded uppercase">
                  {{ selectedPurchase.brandName }}
                </span>
                <span v-if="selectedPurchase.categoryName"
                  class="text-[10px] font-medium text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-700 px-2 py-0.5 rounded">
                  {{ selectedPurchase.categoryName }}
                </span>
              </div>
              <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                {{ selectedPurchase.productName }}
              </h4>
              <div class="flex items-center gap-2 mt-1">
                <span class="text-xs font-bold text-green-600 dark:text-green-400">
                  ${{ formatMoney(selectedPurchase.totalPrice) }}
                </span>
                <span class="text-[11px] text-slate-400 font-medium">
                  Qty: {{ selectedPurchase.quantity }}
                </span>
              </div>
            </div>
          </div>

          <!-- Status Alert Box -->
          <div class="p-3.5 rounded-md border flex flex-col gap-1.5"
            :class="getProductStatusMeta(selectedPurchase.orderStatus).badgeClasses">
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold uppercase tracking-wide">
                {{ getProductStatusMeta(selectedPurchase.orderStatus).title }}
              </span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 dark:bg-white/10 shadow-2xs">
                {{ selectedPurchase.orderStatus }}
              </span>
            </div>
            <p class="text-xs leading-relaxed opacity-90">
              {{ getProductStatusMeta(selectedPurchase.orderStatus).description }}
            </p>
          </div>

          <!-- 4-Stage Progress Tracker -->
          <div class="py-1">
            <p class="text-[14px] font-bold uppercase tracking-wider text-slate-400 mb-2">Order Progress</p>
            <div class="grid grid-cols-4 gap-1.5 text-center">
              <div v-for="(st, idx) in ['Confirmed', 'Processing', 'Shipping', 'Delivered']" :key="st"
                class="flex flex-col items-center gap-1">
                <div class="w-full h-1.5 rounded-full transition-colors"
                  :class="idx + 1 <= getProductStatusMeta(selectedPurchase.orderStatus).step ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700'">
                </div>
                <span class="text-[9px] font-semibold truncate"
                  :class="idx + 1 <= getProductStatusMeta(selectedPurchase.orderStatus).step ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-500'">
                  {{ st }}
                </span>
              </div>
            </div>
          </div>

          <!-- Order Information Breakdown -->
          <div class="space-y-1.5 pt-1">
            <p class="text-[14px] font-bold uppercase tracking-wider text-slate-400">Order Details</p>
            <!-- <div
              class="bg-slate-50/80 dark:bg-slate-800/60 rounded-md p-6 border border-slate-100 dark:border-slate-700/60 divide-y divide-slate-100 dark:divide-slate-700/60"> -->
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Order Number</span>
                <span class="font-mono font-bold text-slate-800 dark:text-slate-100">#{{ selectedPurchase.orderNumber
                }}</span>
              </div>
              <div v-if="selectedPurchase.brandName" class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Brand</span>
                <span class="text-slate-800 dark:text-slate-100 font-semibold">{{ selectedPurchase.brandName }}</span>
              </div>
              <div v-if="selectedPurchase.categoryName" class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Category</span>
                <span class="text-slate-800 dark:text-slate-100 font-semibold">{{ selectedPurchase.categoryName
                }}</span>
              </div>
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Customer</span>
                <span class="text-slate-800 dark:text-slate-100 font-bold">{{ selectedPurchase.username || 'Customer'
                }}</span>
              </div>
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Order Date</span>
                <span class="text-slate-700 dark:text-slate-200 font-semibold">{{ selectedPurchase.orderDate }}</span>
              </div>
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Payment Method</span>
                <span class="text-slate-700 dark:text-slate-200 font-semibold">{{ selectedPurchase.paymentMethodName
                  ||
                  selectedPurchase.paymentMethod || '—' }}</span>
              </div>
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Payment Status</span>
                <span class="inline-flex items-center gap-1 font-bold text-green-500 dark:text-green-400">
                  <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                  {{ selectedPurchase.paymentStatus || 'PAID' }}
                </span>
              </div>
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Quantity</span>
                <span class="text-slate-800 dark:text-slate-100 font-bold">{{ selectedPurchase.quantity }}
                  item(s)</span>
              </div>
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-slate-500 dark:text-slate-400 font-medium">Total Amount</span>
                <span class="text-lg font-extrabold text-slate-900 dark:text-white">${{
                  formatMoney(selectedPurchase.totalPrice) }}</span>
              </div>
            <!-- </div> -->
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="p-4 bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 shrink-0">
          <button type="button" @click="closeModal"
            class="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-md cursor-pointer active:scale-[0.99] transition">
            Close
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
