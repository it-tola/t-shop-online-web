<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import type { SupportConversationResponse } from '../types/chat'
import type { ReportOrderProduct } from '../types/orderProduct'
import { getReportOrderByUserId } from '../services/orderItemService'
import Logo from '../assets/tola-store.webp'
import {
  User,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  Phone,
  ShieldCheck,
  ChevronRight,
  Headphones,
  X
} from 'lucide-vue-next'

const props = defineProps<{
  conversation: SupportConversationResponse | null
  isAdmin: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const router = useRouter()
const orders = ref<ReportOrderProduct[]>([])
const loadingOrders = ref(false)
const copied = ref(false)

const initials = computed(() => {
  const name = props.conversation?.requesterName || 'Customer'
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0]?.toUpperCase() ?? '')
    .join('') || 'C'
})

const totalSpent = computed(() => {
  return orders.value.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0)
})

async function fetchCustomerOrders(userId: string) {
  if (!userId) {
    orders.value = []
    return
  }
  try {
    loadingOrders.value = true
    const res = await getReportOrderByUserId(userId)
    const list = Array.isArray(res?.data)
      ? res.data
      : (Array.isArray(res) ? res : (Array.isArray((res as any)?.data?.data) ? (res as any).data.data : []))
    orders.value = list.map((item: any) => ({
      ...item,
      categoryName: item.categoryName || item.category?.name || item.category?.categoryName || item.product?.categoryName || '',
      brandName: item.brandName || item.brand?.name || item.brand?.brandName || item.product?.brandName || '',
    }))
  } catch (e) {
    console.debug('Failed to fetch customer orders for right panel', e)
    orders.value = []
  } finally {
    loadingOrders.value = false
  }
}

watch(
  () => props.conversation?.requesterId,
  (newId) => {
    if (props.isAdmin && newId) {
      fetchCustomerOrders(newId)
    } else {
      orders.value = []
    }
  },
  { immediate: true }
)

function copyCustomerId() {
  if (!props.conversation?.requesterId) return
  navigator.clipboard.writeText(props.conversation.requesterId).then(() => {
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  })
}

function viewAllOrders() {
  router.push('/report-order-prodcut')
}

function formatCurrency(val: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(val)
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('km-KH', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return dateStr
  }
}

function getStatusBadgeClass(status: string | undefined) {
  switch (status?.toUpperCase()) {
    case 'OPEN':
      return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'CLAIMED':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    case 'CLOSED':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}
</script>

<template>
  <aside
    class="flex h-full w-full flex-col overflow-y-auto border-l border-slate-200 bg-white lg:w-[320px] select-none text-slate-800">
    <!-- Top Header Bar -->
    <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50/70">
      <div class="flex items-center gap-2">
        <User aria-hidden="true" v-if="isAdmin" class="w-4 h-4 text-green-500" />
        <Headphones aria-hidden="true" v-else class="w-4 h-4 text-green-500" />
        <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">
          {{ isAdmin ? 'ព័ត៌មានអតិថិជន (Customer)' : 'ផ្នែកជំនួយ (Support)' }}
        </h2>
      </div>
      <button type="button" aria-label="Close customer panel" @click="emit('close')" title="Close panel"
        class="lg:hidden p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
        <X class="w-4 h-4" aria-hidden="true"/>
      </button>
    </div>

    <!--  ADMIN VIEW: CUSTOMER DETAILS  -->
    <div v-if="isAdmin && conversation" class="flex-1 overflow-y-auto p-4 space-y-4">
      <!-- Profile Header Card -->
      <div class="flex flex-col items-center p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
        <div class="relative">
          <div
            class="h-16 w-16 rounded-full flex items-center justify-center text-lg font-bold text-white shadow-sm bg-linear-to-tr from-green-500 to-green-700 ring-2 ring-white">
            {{ initials }}
          </div>
          <span class="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-green-500 ring-2 ring-white"></span>
        </div>

        <h3 class="mt-2.5 text-[14px] text-slate-700">
          {{ conversation.requesterName || 'អតិថិជន (Customer)' }}
        </h3>

        <!-- Customer ID with Copy Button -->
        <div
          class="mt-1 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-xs text-slate-500 font-mono">
          <span class="truncate max-w-35">ID: {{ conversation.requesterId?.slice(0, 10) }}...</span>
          <button type="button" aria-label="copy" @click="copyCustomerId"
            class="text-slate-400 hover:text-green-500 transition-colors p-0.5" title="Copy ID">
            <Check v-if="copied" class="w-3.5 h-3.5 text-green-500"aria-hidden="true" />
            <Copy v-else class="w-3.5 h-3.5" aria-hidden="true"/>
          </button>
        </div>
      </div>

      <!-- Ticket Details Card -->
      <div class="rounded-xl border border-slate-100 bg-white p-3.5 shadow-xs space-y-2.5">
        <div class="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wide">
          <span>ស្ថានភាពសំបុត្រ (Ticket)</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold border"
            :class="getStatusBadgeClass(conversation.status)">
            {{ conversation.status || 'OPEN' }}
          </span>
        </div>

        <div class="space-y-1.5 text-xs text-slate-600 pt-1">
          <div class="flex items-center justify-between">
            <span class="text-slate-400">អ្នកទទួលខុសត្រូវ (Admin):</span>
            <span class="font-medium text-slate-700">{{ conversation.assignedAdminName || 'មិនទាន់ចាត់តាំង' }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-slate-400">ផ្ញើចុងក្រោយ (Last Msg):</span>
            <span class="font-mono text-slate-600 text-[11px]">{{ formatDate(conversation.lastMessageAt) }}</span>
          </div>
        </div>
      </div>

      <!-- Customer Order Stats Card -->
      <div class="rounded-xl border border-slate-100 bg-white p-3.5 shadow-xs space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <ShoppingBag aria-hidden="true" class="w-3.5 h-3.5 text-green-500" />
            <span>ប្រវត្តិបញ្ជាទិញ (Orders)</span>
          </div>
          <button type="button" @click="viewAllOrders"
            class="text-[11px] font-semibold text-green-500 hover:underline flex items-center gap-0.5">
            មើលទាំងអស់
            <ExternalLink aria-hidden="true" class="w-3 h-3" />
          </button>
        </div>

        <!-- Quick Numerical Counters -->
        <div class="grid grid-cols-2 gap-2 text-center">
          <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
            <p class="text-[11px] text-slate-400">ចំនួនកុម្ម៉ង់ (Orders)</p>
            <p class="text-base font-bold text-slate-800">
              <span v-if="loadingOrders" class="loading loading-spinner loading-xs"></span>
              <span v-else>{{ orders.length }}</span>
            </p>
          </div>
          <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
            <p class="text-[11px] text-slate-400">ចំណាយសរុប (Spent)</p>
            <p class="text-base font-bold text-emerald-600">
              <span v-if="loadingOrders" class="loading loading-spinner loading-xs"></span>
              <span v-else>{{ formatCurrency(totalSpent) }}</span>
            </p>
          </div>
        </div>

        <!-- Recent 2-3 Orders List -->
        <div v-if="orders.length > 0" class="space-y-2 pt-1 border-t border-slate-100">
          <div v-for="order in orders.slice(0, 3)" :key="order.orderId"
            class="flex items-center justify-between text-xs p-2 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
            <div class="min-w-0 pr-2">
              <p class="font-semibold text-slate-800 truncate">
                #{{ order.orderNumber || order.orderId?.slice(0, 8) }}
              </p>
              <p class="text-[11px] text-slate-500 truncate">
                <span v-if="order.brandName" class="font-semibold text-emerald-700">{{ order.brandName }} · </span>
                {{ order.productName || 'ទំនិញ' }}
                <span v-if="order.categoryName" class="text-slate-400 font-normal">({{ order.categoryName }})</span>
              </p>
            </div>
            <div class="text-right shrink-0">
              <p class="font-bold text-slate-700">{{ formatCurrency(order.totalPrice) }}</p>
              <span class="inline-block text-[10px] px-1.5 py-0.2 rounded font-medium bg-slate-100 text-slate-600">
                {{ order.orderStatus }}
              </span>
            </div>
          </div>
        </div>
        <div v-else-if="!loadingOrders" class="text-center py-2 text-xs text-slate-400">
          មិនទាន់មានប្រវត្តិទិញនៅឡើយទេ
        </div>
      </div>
    </div>

    <!-- Empty State for Admin if no conversation is selected -->
    <div v-else-if="isAdmin"
      class="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-2">
      <User aria-hidden="true" class="w-10 h-10 text-slate-300 stroke-1" />
      <p class="text-xs">សូមជ្រើសរើសការជជែកដើម្បីមើលព័ត៌មានអតិថិជន</p>
    </div>

    <!--  CUSTOMER VIEW: STORE SUPPORT INFO  -->
    <div v-else class="flex-1 overflow-y-auto p-4 space-y-4">
      <div class="flex flex-col items-center p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
        <img fetchpriority="high" :src="Logo" alt="Store Logo"
          class="h-16 w-16 rounded-full object-cover shadow-sm ring-2 ring-white" />
        <h3 class="mt-2.5 text-sm font-bold text-slate-800">TLK Beauty Store Support</h3>
        <p class="text-xs text-slate-400">ផ្នែកសេវាកម្មអតិថិជនផ្លូវការ</p>
        <span
          class="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
          <span class="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          កំពុងដំណើរការ (Online)
        </span>
      </div>

      <div class="rounded-xl border border-slate-100 bg-white p-3.5 space-y-3 text-xs text-slate-600">
        <h4 class="font-bold text-slate-700 uppercase tracking-wide text-[11px]">ម៉ោងបម្រើសេវាកម្ម (Hours)</h4>
        <div class="space-y-1.5 text-slate-500">
          <div class="flex justify-between">
            <span>ច័ន្ទ - អាទិត្យ:</span>
            <span class="font-medium text-slate-700">8:00 AM - 9:00 PM</span>
          </div>
          <div class="flex justify-between">
            <span>ការឆ្លើយតប:</span>
            <span class="font-medium text-green-600">ភ្លាមៗ (Instant)</span>
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-100 bg-white p-3.5 space-y-2 text-xs">
        <h4 class="font-bold text-slate-700 uppercase tracking-wide text-[11px]">ជំនួយរហ័ស (Help FAQ)</h4>
        <ul class="space-y-2 text-slate-600">
          <li class="flex items-start gap-1.5">
            <CheckCircle2 aria-hidden="true" class="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
            <span>ពិនិត្យស្ថានភាពដឹកជញ្ជូនទំនិញ</span>
          </li>
          <li class="flex items-start gap-1.5">
            <CheckCircle2 aria-hidden="true" class="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
            <span>ព័ត៌មានលម្អិតពីផលិតផលថែរក្សាស្បែក</span>
          </li>
          <li class="flex items-start gap-1.5">
            <CheckCircle2 aria-hidden="true" class="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
            <span>ការទូទាត់ប្រាក់ និងការប្តូរទំនិញ</span>
          </li>
        </ul>
      </div>
    </div>
  </aside>
</template>
