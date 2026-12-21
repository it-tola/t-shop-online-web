<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import {
  Truck,
  DollarSign,
  Plus,
  Search,
  Filter,
  X,
  SquarePen,
  Trash2,
  RefreshCw,
  Check,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Calendar,
  Clock
} from 'lucide-vue-next'
import { useDeliverySettingStore } from '../stores/deliverySetting.store'
import type { DeliverySettingResponse } from '../types/deliverySetting'
import Swal from 'sweetalert2'

const deliverySettingStore = useDeliverySettingStore()
const deliverySettingResponse = ref<DeliverySettingResponse[]>([])

// Load data from API
async function loadData() {
  await deliverySettingStore.getDeliveySettingStore()
  deliverySettingResponse.value = deliverySettingStore.item || []
}

onMounted(() => {
  loadData()
})

// Stats computed properties
const totalCount = computed(() => deliverySettingResponse.value.length)
const activeCount = computed(() => deliverySettingResponse.value.filter(d => d.isActive).length)
const freeShippingCount = computed(() => deliverySettingResponse.value.filter(d => Number(d.settingValue) === 0).length)

// Filter & Sort State
type SortColumn = keyof DeliverySettingResponse | null

const searchQuery = ref('')
const statusFilter = ref<string>('all') // 'all' | 'active' | 'inactive'
const currentPage = ref(1)
const pageSize = ref(10)
const sortColumn = ref<SortColumn>('createdAt')
const sortDirection = ref<'asc' | 'desc'>('desc')
const searchInput = ref<HTMLInputElement | null>(null)

// Modal State (Create / Edit)
const isModalOpen = ref(false)
const isEditMode = ref(false)
const isSubmitting = ref(false)
const editingId = ref<string | null>(null)
const formSettingKey = ref('Shipping Free')
const formSettingValue = ref<number | string>(0.0)

// Quick suggestion chips
const presets = [
  { key: 'Shipping Free', value: 0.0, label: 'Free ($0.00)' },
  { key: 'Standard Delivery', value: 1.5, label: '$1.50' },
  { key: 'Express Delivery', value: 2.5, label: '$2.50' },
  { key: 'Phnom Penh Express', value: 1.0, label: '$1.00' },
  { key: 'Province Delivery', value: 2.0, label: '$2.00' },
]

function applyPreset(preset: { key: string; value: number }) {
  formSettingKey.value = preset.key
  formSettingValue.value = preset.value
}

function openCreateModal() {
  isEditMode.value = false
  editingId.value = null
  formSettingKey.value = 'Shipping Free'
  formSettingValue.value = 0.0
  isModalOpen.value = true
}

function openEditModal(item: DeliverySettingResponse) {
  isEditMode.value = true
  editingId.value = item.id
  formSettingKey.value = item.settingKey
  formSettingValue.value = item.settingValue
  isModalOpen.value = true
}

async function handleSubmit() {
  if (!formSettingKey.value.trim()) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'warning',
      title: 'Please enter setting key / method name',
      timer: 2000,
      showConfirmButton: false,
    })
    return
  }

  isSubmitting.value = true
  const payload = {
    settingKey: formSettingKey.value.trim(),
    settingValue: Number(formSettingValue.value) || 0.0,
  }

  try {
    if (isEditMode.value && editingId.value) {
      // PUT /delivery/{id}
      await deliverySettingStore.updateDeliverySettingStore(editingId.value, payload)
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Delivery setting updated successfully',
        timer: 2000,
        showConfirmButton: false,
      })
    } else {
      // POST /delivery
      await deliverySettingStore.createDeliverySettingStore(payload)
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Delivery setting created successfully',
        timer: 2000,
        showConfirmButton: false,
      })
    }
    await loadData()
    isModalOpen.value = false
  } catch (err: any) {
    console.error('Failed to save delivery setting:', err)
    Swal.fire({
      icon: 'error',
      title: 'Failed to save',
      text: err?.message || 'Something went wrong while saving.',
    })
  } finally {
    isSubmitting.value = false
  }
}

async function handleDelete(item: DeliverySettingResponse) {
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: `Do you want to delete "${item.settingKey}"?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#64748b',
    confirmButtonText: 'Yes, delete it',
    cancelButtonText: 'Cancel'
  })

  if (!result.isConfirmed) return

  try {
    await deliverySettingStore.deleteDeliverySettingStore(item.id)
    await loadData()
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Delivery method removed',
      timer: 2000,
      showConfirmButton: false,
    })
  } catch (err: any) {
    console.error('Failed to delete delivery method:', err)
    Swal.fire({
      icon: 'error',
      title: 'Delete Failed',
      text: err?.message || 'Could not delete delivery method.',
    })
  }
}

// Toggle status handler
const toggleActive = async (id: string, event: Event) => {
  const checkbox = event.target as HTMLInputElement
  checkbox.disabled = true
  try {
    const res = await deliverySettingStore.updateStatusDeliveryMethodStore(id)
    if (deliverySettingResponse.value) {
      deliverySettingResponse.value = deliverySettingResponse.value.map(c =>
        c.id === id ? { ...c, isActive: !c.isActive } : c
      )
    }
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: res?.message || 'Status updated',
      timer: 2000,
      showConfirmButton: false,
    })
  } catch (error: any) {
    console.error('Failed to update delivery method status:', error)
    checkbox.checked = !checkbox.checked
    Swal.fire({
      icon: 'error',
      title: 'Status Update Failed',
      text: error?.message || 'Could not update status.',
    })
  } finally {
    checkbox.disabled = false
  }
}

// Filtering & Sorting
const filteredData = computed(() =>
  deliverySettingResponse.value.filter((item) => {
    const q = searchQuery.value.trim().toLowerCase()
    const matchesSearch =
      q === '' ||
      item.settingKey.toLowerCase().includes(q) ||
      String(item.settingValue).includes(q)

    const matchesStatus =
      statusFilter.value === 'all' ||
      (statusFilter.value === 'active' && !!item.isActive) ||
      (statusFilter.value === 'inactive' && !item.isActive)

    return matchesSearch && matchesStatus
  })
)

const sortedData = computed(() => {
  if (!sortColumn.value) return filteredData.value
  const col = sortColumn.value
  return [...filteredData.value].sort((a, b) => {
    const aVal = a[col]
    const bVal = b[col]
    if (aVal === bVal) return 0
    if (aVal === null || aVal === undefined) return 1
    if (bVal === null || bVal === undefined) return -1
    if (aVal < bVal) return sortDirection.value === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection.value === 'asc' ? 1 : -1
    return 0
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(sortedData.value.length / pageSize.value)))

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return sortedData.value.slice(start, start + pageSize.value)
})

watch([searchQuery, statusFilter, pageSize], () => {
  currentPage.value = 1
})

function handleSort(column: keyof DeliverySettingResponse) {
  if (sortColumn.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortColumn.value = column
    sortDirection.value = 'asc'
  }
}

function clearSearch() {
  searchQuery.value = ''
  searchInput.value?.focus()
}

function goToPage(page: number) {
  currentPage.value = Math.min(Math.max(1, page), totalPages.value)
}

function formatDate(value: unknown) {
  if (!value) return '—'
  const date = new Date(value as string)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

function formatCurrency(val: number | string | undefined | null): string {
  const num = Number(val)
  if (isNaN(num)) return '$0.00'
  return `$${num.toFixed(2)}`
}
</script>

<template>
  <div class="p-3 sm:p-5 md:p-6 space-y-4 sm:space-y-6">

    <!-- Header Section -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-green-500/10 text-green-500 flex items-center justify-center shrink-0">
          <Truck aria-hidden="true" :size="20" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
              Delivery Settings
            </h1>
            <span class="px-2 py-0.5 rounded-md text-[14px] font-bold bg-green-500/10 text-green-500">
              {{ totalCount }}
            </span>
          </div>
          <p class="text-slate-500 text-xs sm:text-sm mt-0.5">
            Configure delivery methods, shipping fees, and free shipping rules.
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 w-full sm:w-auto">
        <button @click="loadData" aria-label="refresh" type="button" :disabled="deliverySettingStore.isLoading"
          class="btn btn-outline btn-sm sm:btn-md gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-100 text-xs sm:text-sm flex-1 sm:flex-none"
          title="Refresh Data">
          <RefreshCw class="w-3.5 h-3.5 sm:w-4 sm:h-4" :class="{ 'animate-spin': deliverySettingStore.isLoading }" aria-hidden="true"/>
          <span>Refresh</span>
        </button>

        <button @click="openCreateModal" type="button" aria-label="add method"
          class="btn bg-green-500 hover:bg-green-600 text-white btn-sm sm:btn-md gap-1.5 shadow-xs transition-all border-0 text-xs sm:text-sm flex-1 sm:flex-none cursor-pointer">
          <Plus class="w-3.5 h-3.5 sm:w-4 sm:h-4"aria-hidden="true" />
          <span>Add Method</span>
        </button>
      </div>
    </div>

    <!-- Stats Grid: STRICTLY 1 ROW on both Mobile & Desktop -->
    <div class="grid grid-cols-3 gap-2 sm:gap-4">
      <!-- Total Methods -->
      <div
        class="card bg-white border border-slate-100 shadow-xs sm:shadow-sm p-2.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-1 sm:gap-4 rounded-xl sm:rounded-2xl min-w-0 transition-all hover:border-slate-200">
        <div class="p-2 sm:p-3.5 bg-primary/10 text-primary rounded-xl sm:rounded-2xl shrink-0">
          <Truck aria-hidden="true" class="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
        <div class="min-w-0 w-full sm:w-auto">
          <p class="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider truncate">Total Methods
          </p>
          <h3 class="text-sm sm:text-2xl font-bold text-slate-800 mt-0.5 truncate">{{ totalCount }}</h3>
        </div>
      </div>

      <!-- Active Methods -->
      <div
        class="card bg-white border border-slate-100 shadow-xs sm:shadow-sm p-2.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-1 sm:gap-4 rounded-xl sm:rounded-2xl min-w-0 transition-all hover:border-slate-200">
        <div class="p-2 sm:p-3.5 bg-emerald-50 text-emerald-600 rounded-xl sm:rounded-2xl shrink-0">
          <CheckCircle2 aria-hidden="true" class="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
        <div class="min-w-0 w-full sm:w-auto">
          <p class="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider truncate">Active</p>
          <h3 class="text-sm sm:text-2xl font-bold text-slate-800 mt-0.5 truncate">{{ activeCount }}</h3>
        </div>
      </div>

      <!-- Free Shipping -->
      <div
        class="card bg-white border border-slate-100 shadow-xs sm:shadow-sm p-2.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-1 sm:gap-4 rounded-xl sm:rounded-2xl min-w-0 transition-all hover:border-slate-200">
        <div class="p-2 sm:p-3.5 bg-purple-50 text-purple-600 rounded-xl sm:rounded-2xl shrink-0">
          <Sparkles aria-hidden="true" class="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
        <div class="min-w-0 w-full sm:w-auto">
          <p class="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider truncate">Free Shipping
          </p>
          <h3 class="text-sm sm:text-2xl font-bold text-slate-800 mt-0.5 truncate">{{ freeShippingCount }}</h3>
        </div>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div
      class="card bg-white border border-slate-100 shadow-xs sm:shadow-sm p-2.5 sm:p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
      <!-- Search Input -->
      <div class="relative flex-1 min-w-0">
        <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
          <Search aria-hidden="true" class="w-4 h-4" />
        </span>

        <input aria-label="Search delivery methods" ref="searchInput" v-model="searchQuery" type="text" placeholder="Search by method name or fee..."
          class="input input-sm sm:input-md w-full pl-9 pr-8 rounded-xl text-xs sm:text-sm bg-white border border-slate-200 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500" />

        <button v-if="searchQuery" type="button" @click="clearSearch"
          class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
          aria-label="Clear search">
          <X class="w-3.5 h-3.5" aria-hidden="true"/>
        </button>
      </div>

      <!-- Status Filter -->
      <div class="flex items-center gap-2">
        <div
          class="flex items-center gap-1.5 bg-slate-50 rounded-xl px-2.5 py-1 sm:py-0 border border-slate-200 w-full sm:w-auto">
          <Filter aria-hidden="true" class="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span class="text-[11px] font-semibold text-slate-500 shrink-0">Status:</span>
          <select aria-label="Filter delivery methods by status" v-model="statusFilter"
            class="select select-ghost select-xs sm:select-sm font-medium w-full text-xs focus:outline-none bg-transparent">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>
    </div>

    <!-- MOBILE VIEW: Clean Responsive Cards (Visible on mobile < sm) -->
    <div class="sm:hidden space-y-3">
      <!-- Loading Skeleton -->
      <div v-if="deliverySettingStore.isLoading" class="space-y-3">
        <div v-for="n in 3" :key="'mob-skel-' + n"
          class="bg-white rounded-2xl p-4 border border-slate-100 animate-pulse space-y-3 shadow-xs">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 bg-slate-200 rounded-xl shrink-0"></div>
              <div class="space-y-1.5">
                <div class="w-28 h-3.5 bg-slate-200 rounded"></div>
                <div class="w-20 h-2.5 bg-slate-100 rounded"></div>
              </div>
            </div>
            <div class="w-14 h-5 bg-slate-200 rounded-full"></div>
          </div>
          <div class="h-8 bg-slate-100 rounded-xl"></div>
          <div class="flex justify-between pt-2 border-t border-slate-100">
            <div class="w-20 h-4 bg-slate-200 rounded"></div>
            <div class="w-24 h-6 bg-slate-100 rounded-lg"></div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else-if="paginatedData.length === 0"
        class="text-center py-12 px-4 bg-white rounded-2xl border border-slate-100 shadow-xs">
        <div class="w-12 h-12 rounded-2xl bg-green-500/10 text-green-500 flex items-center justify-center mx-auto mb-3">
          <Truck aria-hidden="true" class="w-6 h-6" />
        </div>
        <h3 class="font-bold text-sm text-slate-800 mb-1">No Delivery Methods Found</h3>
        <p class="text-xs text-slate-400 max-w-xs mx-auto mb-4">
          {{ searchQuery ? 'No methods match your search filter.' : 'Add your first delivery method with fee and shipping rules.' }}
        </p>
        <button type="button" aria-label="reset filter" v-if="searchQuery || statusFilter !== 'all'" @click="clearSearch(); statusFilter = 'all'"
          class="btn btn-xs btn-ghost text-xs">
          Reset Filters
        </button>
        <button type="button" aria-label="plus" v-else @click="openCreateModal" class="btn btn-xs bg-green-500 text-white border-0">
          <Plus aria-hidden="true" class="w-3.5 h-3.5" /> Add Delivery Method
        </button>
      </div>

      <!-- Mobile Delivery Cards -->
      <div v-else v-for="item in paginatedData" :key="'mob-' + item.id"
        class="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-100 flex flex-col gap-3 transition-all hover:border-slate-200">

        <!-- Top Row: Icon + Method Name + Status Badge -->
        <div class="flex items-start justify-between gap-2.5">
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
              :class="Number(item.settingValue) === 0 ? 'bg-purple-50 text-purple-600 border-purple-100' : 'bg-emerald-50 text-green-500 border-green-100'">
              <Sparkles aria-hidden="true" v-if="Number(item.settingValue) === 0" class="w-5 h-5" />
              <Truck aria-hidden="true" v-else class="w-5 h-5" />
            </div>

            <div class="min-w-0 flex-1">
              <h3 class="font-bold text-sm text-slate-800 truncate">{{ item.settingKey }}</h3>
              <p class="text-[11px] text-slate-400 mt-0.5 truncate flex items-center gap-1">
                <Clock aria-hidden="true" class="w-3 h-3 text-slate-400 shrink-0" />
                Updated {{ formatDate(item.updatedAt || item.createdAt) }}
              </p>
            </div>
          </div>

          <!-- Status Badge -->
          <span class="badge badge-sm font-bold text-[10px] px-2 py-0.5 shrink-0 border-0 text-white"
            :class="item.isActive ? 'bg-green-500' : 'bg-red-500'">
            {{ item.isActive ? 'Active' : 'Inactive' }}
          </span>
        </div>

        <!-- Fee Banner -->
        <div class="flex items-center justify-between rounded-xl px-3 py-2 border text-xs"
          :class="Number(item.settingValue) === 0 ? 'bg-purple-50/60 border-purple-100' : 'bg-slate-50 border-slate-100'">
          <span class="text-slate-500 font-medium">Shipping Fee:</span>

          <div v-if="Number(item.settingValue) === 0" class="flex items-center gap-1.5">
            <span
              class="badge badge-sm bg-purple-600 text-white font-extrabold text-[10px] px-2 py-0.5 border-0 shadow-2xs">
              FREE SHIPPING
            </span>
            <span class="font-extrabold text-sm text-purple-700">$0.00</span>
          </div>

          <div v-else class="flex items-center gap-1 text-slate-800 font-extrabold text-sm">
            <span>{{ formatCurrency(item.settingValue) }}</span>
          </div>
        </div>

        <!-- Action Row -->
        <div class="flex items-center justify-between pt-2 border-t border-slate-100">
          <!-- Toggle switch -->
          <label class="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" :checked="item.isActive" @change="toggleActive(item.id, $event)"
              class="toggle toggle-success toggle-xs cursor-pointer" aria-label="Toggle method status" />
            <span class="text-[11px] font-bold" :class="item.isActive ? 'text-green-500' : 'text-slate-400'">
              {{ item.isActive ? 'Active' : 'Disabled' }}
            </span>
          </label>

          <!-- Edit & Delete Buttons -->
          <div class="flex items-center gap-1.5">
            <button type="button" aria-label="edit method" @click="openEditModal(item)"
              class="btn btn-ghost btn-xs rounded-lg text-slate-600 hover:text-green-500 hover:bg-green-50 px-2.5 gap-1"
              title="Edit Method">
              <SquarePen class="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span class="text-[11px]">Edit</span>
            </button>

            <button @click="handleDelete(item)" type="button" aria-label="trash"
              class="btn btn-ghost btn-xs rounded-lg text-slate-400 hover:text-error hover:bg-error/10 px-2"
              title="Delete Method">
              <Trash2 class="w-3.5 h-3.5" aria-hidden="true"/>
            </button>
          </div>
        </div>

      </div>
    </div>

    <!-- DESKTOP VIEW: Table Card (Visible on sm+) -->
    <div class="card bg-white border border-slate-100 shadow-sm overflow-hidden rounded-2xl">
      <div class="hidden sm:block overflow-x-auto">
        <table class="table table-zebra w-full text-left">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-100 text-xs text-slate-500 font-bold uppercase tracking-wider">
              <th class="py-3 px-4">
                <button type="button" aria-label="method name" class="flex items-center gap-1.5 hover:text-slate-800"
                  @click="handleSort('settingKey')">
                  <span>Method Name</span>
                </button>
              </th>
              <th class="py-3 px-4">
                <button type="button" aria-label="shipping free" class="flex items-center gap-1.5 hover:text-slate-800"
                  @click="handleSort('settingValue')">
                  <span>Shipping Fee</span>
                </button>
              </th>
              <th class="py-3 px-4">
                <button type="button" aria-label="status" class="flex items-center gap-1.5 hover:text-slate-800"
                  @click="handleSort('isActive')">
                  <span>Status</span>
                </button>
              </th>
              <th class="py-3 px-4">
                <button type="button" aria-label="createdAt" class="flex items-center gap-1.5 hover:text-slate-800"
                  @click="handleSort('createdAt')">
                  <span>Created At</span>
                </button>
              </th>
              <th class="py-3 px-4">
                <button type="button" aria-label="updatedAt" class="flex items-center gap-1.5 hover:text-slate-800"
                  @click="handleSort('updatedAt')">
                  <span>Updated At</span>
                </button>
              </th>
              <th class="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            <!-- Loading Skeletons -->
            <tr v-if="deliverySettingStore.isLoading" v-for="n in 4" :key="'skeleton-' + n" class="animate-pulse">
              <td class="py-4 px-4">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 bg-slate-200 rounded-xl"></div>
                  <div class="w-32 h-3.5 bg-slate-200 rounded"></div>
                </div>
              </td>
              <td class="py-4 px-4">
                <div class="w-16 h-4 bg-slate-200 rounded"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-14 h-5 bg-slate-200 rounded-full"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-20 h-3 bg-slate-100 rounded"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-20 h-3 bg-slate-100 rounded"></div>
              </td>
              <td class="py-4 px-4 text-right">
                <div class="w-20 h-6 bg-slate-200 rounded ml-auto"></div>
              </td>
            </tr>

            <!-- Data Rows -->
            <tr v-else v-for="row in paginatedData" :key="row.id"
              class="hover:bg-slate-50/70 transition-colors border-b border-slate-50">
              <!-- Method Name -->
              <td class="py-3.5 px-4">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                    :class="Number(row.settingValue) === 0 ? 'bg-purple-50 text-purple-600 border-purple-100' : 'bg-emerald-50 text-green-500 border-green-100'">
                    <Sparkles aria-hidden="true" v-if="Number(row.settingValue) === 0" class="w-4 h-4" />
                    <Truck aria-hidden="true" v-else class="w-4 h-4" />
                  </div>
                  <div>
                    <span class="font-bold text-slate-800 text-sm block">{{ row.settingKey }}</span>
                    <span v-if="Number(row.settingValue) === 0" class="text-[10px] text-purple-600 font-semibold">
                      Eligible for 0-charge orders
                    </span>
                  </div>
                </div>
              </td>

              <!-- Shipping Fee -->
              <td class="py-3.5 px-4">
                <span v-if="Number(row.settingValue) === 0"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs font-extrabold">
                  <Sparkles class="w-3 h-3 text-purple-500" aria-hidden="true"/>
                  FREE ($0.00)
                </span>
                <span v-else class="inline-flex items-center gap-0.5 font-bold text-slate-800 text-sm">
                  {{ formatCurrency(row.settingValue) }}
                </span>
              </td>

              <!-- Status -->
              <td class="py-3.5 px-4">
                <span class="badge text-xs font-bold px-2.5 py-1 text-white border-0"
                  :class="row.isActive ? 'bg-green-500' : 'bg-red-500'">
                  {{ row.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>

              <!-- Created At -->
              <td class="py-3.5 px-4 text-xs text-slate-500">
                {{ formatDate(row.createdAt) }}
              </td>

              <!-- Updated At -->
              <td class="py-3.5 px-4 text-xs text-slate-500">
                {{ formatDate(row.updatedAt) }}
              </td>

              <!-- Actions -->
              <td class="py-3.5 px-4 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <!-- Toggle Switch -->
                  <label class="cursor-pointer mr-1" title="Toggle active status">
                    <input type="checkbox" :checked="row.isActive" @change="toggleActive(row.id, $event)"
                      class="toggle toggle-success toggle-sm" aria-label="Toggle active" />
                  </label>

                  <!-- Edit Button -->
                  <button @click="openEditModal(row)" type="button" aria-label="edit method"
                    class="btn btn-ghost btn-circle btn-sm text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                    title="Edit Method">
                    <SquarePen class="w-4 h-4" aria-hidden="true" />
                  </button>

                  <!-- Delete Button -->
                  <button @click="handleDelete(row)" aria-label="delete method"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-error hover:bg-error/10"
                    title="Delete Method">
                    <Trash2 class="w-4 h-4" aria-hidden="true"/>
                  </button>
                </div>
              </td>
            </tr>

            <!-- Empty State Desktop -->
            <tr v-if="!deliverySettingStore.isLoading && paginatedData.length === 0">
              <td colspan="6" class="text-center py-12">
                <div class="flex flex-col items-center justify-center space-y-2">
                  <div class="p-3 bg-slate-50 rounded-full text-slate-400">
                    <Truck aria-hidden="true" class="w-8 h-8" />
                  </div>
                  <p class="font-bold text-slate-700 text-sm">No delivery settings found</p>
                  <p class="text-slate-400 text-xs">
                    {{ searchQuery ? 'Try adjusting your search criteria.' : 'Create your first delivery method to get started.' }}
                  </p>
                  <button @click="openCreateModal" type="button" aria-label="opencreatedAt" class="btn btn-xs bg-green-500 text-white border-0 mt-2">
                    <Plus class="w-3.5 h-3.5" aria-hidden="true" /> Add Delivery Method
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination (Responsive for Mobile & Desktop) -->
      <div
        class="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-slate-100 bg-white">
        <p class="text-xs text-slate-500">
          Showing <span class="font-semibold text-slate-700">{{ paginatedData.length ? (currentPage - 1) * pageSize + 1
            : 0 }}–{{ Math.min(currentPage * pageSize, sortedData.length) }}</span> of <span
            class="font-semibold text-slate-700">{{ sortedData.length }}</span> methods
        </p>

        <!-- Controls -->
        <div class="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-2">
          <!-- Mobile compact indicator -->
          <span class="sm:hidden text-xs font-medium text-slate-500">
            Page {{ currentPage }} of {{ totalPages }}
          </span>

          <div class="flex items-center gap-1">
            <button aria-label="Previous page" type="button"
              class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">
              <svg aria-hidden="true" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <!-- Numbered buttons: hidden on mobile, visible on sm+ -->
            <div class="hidden sm:flex items-center gap-1">
              <button type="button" :aria-label="`Go to page ${p}`" v-for="p in totalPages" :key="p" @click="goToPage(p)" :class="[
                'w-8 h-8 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                currentPage === p
                  ? 'bg-green-500 text-white shadow-xs'
                  : 'text-slate-500 hover:bg-slate-100'
              ]">
                {{ p }}
              </button>
            </div>

            <button aria-label="Next page"
              class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">
              <svg aria-hidden="true" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- CREATE & EDIT MODAL (Mobile Bottom-Sheet & Desktop Centered Dialog) -->
    <div v-if="isModalOpen" class="modal modal-open modal-bottom sm:modal-middle z-50">
      <div
        class="modal-box w-full max-sm:max-w-full max-sm:rounded-t-[28px] max-sm:rounded-b-none max-sm:p-4 max-sm:pb-8 sm:rounded-3xl sm:max-w-md bg-white text-slate-800 relative shadow-2xl border border-slate-100">
        <!-- Mobile drag handle indicator -->
        <div class="sm:hidden w-12 h-1 bg-slate-300 rounded-full mx-auto mb-3"></div>

        <button @click="isModalOpen = false" type="button"
          class="btn btn-sm btn-circle btn-ghost absolute right-3 top-3 text-slate-400 hover:text-slate-600"
          aria-label="Close modal">
          <X class="w-4 h-4" aria-hidden="true"/>
        </button>

        <!-- Modal Header -->
        <div class="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
          <div class="w-10 h-10 rounded-xl bg-green-500/10 text-green-500 flex items-center justify-center shrink-0">
            <Truck aria-hidden="true" class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-extrabold text-lg text-slate-800">
              {{ isEditMode ? 'Edit Delivery Method' : 'Create Delivery Method' }}
            </h3>
            <p class="text-xs text-slate-400">
              {{ isEditMode ? 'Update delivery key name or shipping rate' : 'Add new shipping option for customer checkout' }}
            </p>
          </div>
        </div>

        <!-- Quick Presets -->
        <div class="mb-4">
          <label class="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
            Quick Presets
          </label>
          <div class="flex flex-wrap gap-1.5">
            <button v-for="preset in presets" :key="preset.key" type="button" @click="applyPreset(preset)"
              class="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer active:scale-95"
              :class="formSettingKey === preset.key
                ? 'bg-green-500 text-white border-green-500 shadow-2xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'">
              {{ preset.key }} ({{ preset.label }})
            </button>
          </div>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-3.5">
          <!-- Setting Key (Method Name) -->
          <div class="form-control">
            <label class="label pb-1 pt-0">
              <span class="label-text text-xs font-bold text-slate-700">Setting Key (Method Name) *</span>
            </label>
            <div class="relative">
              <input aria-label="Shipping method name" v-model="formSettingKey" type="text" placeholder="e.g. Shipping Free"
                class="input input-bordered input-sm sm:input-md w-full rounded-md text-xs sm:text-sm bg-white border border-slate-200 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                required />
            </div>
            <span class="text-[10px] text-slate-400 mt-1">This name will be displayed during customer checkout</span>
          </div>

          <!-- Setting Value (Fee in USD) -->
          <div class="form-control">
            <div class="flex items-center justify-between pb-1">
              <label class="label p-0">
                <span class="label-text text-xs font-bold text-slate-700">Shipping Fee (USD) *</span>
              </label>
              <button type="button" @click="formSettingValue = 0.0"
                class="text-[11px] font-bold text-green-500 hover:underline cursor-pointer">
                Set Free ($0.00)
              </button>
            </div>
            <div class="relative">
              <span
                class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none font-bold text-sm">
                $
              </span>
              <input aria-label="Shipping fee in US dollars" v-model.number="formSettingValue" type="number" min="0" step="0.01" placeholder="0.00"
                class="input input-bordered input-sm sm:input-md w-full pl-7 rounded-xl text-xs sm:text-sm bg-white border border-slate-200 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                required />
            </div>
            <div v-if="Number(formSettingValue) === 0"
              class="mt-1.5 p-2 bg-purple-50 border border-purple-200 rounded-lg flex items-center gap-1.5 text-purple-700 text-[11px] font-semibold">
              <Sparkles aria-hidden="true" class="w-3.5 h-3.5 shrink-0" />
              <span>Free Shipping: Customers selecting this option will not be charged.</span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center justify-end gap-2.5 mt-5 pt-3.5 border-t border-slate-100">
            <button type="button" @click="isModalOpen = false" class="btn btn-ghost btn-sm rounded-xl text-xs">
              Cancel
            </button>
            <button type="submit" :disabled="isSubmitting" aria-label="submitting"
              class="btn bg-green-500 hover:bg-green-600 text-white btn-sm rounded-xl px-4 text-xs border-0 shadow-xs cursor-pointer">
              <RefreshCw v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin"aria-hidden="true" />
              <span>{{ isSubmitting ? 'Saving...' : (isEditMode ? 'Update Method' : 'Create Method') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>
