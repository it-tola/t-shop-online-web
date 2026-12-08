<script setup lang="ts">
import { ref, computed } from 'vue'
import type { AuditLog } from '../types/AuditLog'
import { parseAuditData } from '../types/AuditLog'
import {
  X,
  Copy,
  Check,
  Clock,
  User,
  Shield,
  Layers,
  ArrowRight,
  Globe,
  Hash,
  Tag,
  DollarSign,
  Package,
  Calendar,
  CheckCircle2,
  XCircle,
  FileText
} from 'lucide-vue-next'

const props = defineProps<{
  isOpen: boolean
  log: AuditLog | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const showOnlyChanges = ref(true)
const copiedField = ref<string | null>(null)

async function copyText(text: string | null | undefined, label: string) {
  if (!text) return
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const el = document.createElement('textarea')
      el.value = text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    copiedField.value = label
    setTimeout(() => {
      if (copiedField.value === label) copiedField.value = null
    }, 2000)
  } catch (e) {
    console.warn('Copy failed:', e)
  }
}

const parsedNewData = computed<Record<string, any> | null>(() => {
  return parseAuditData<Record<string, any>>(props.log?.newData ?? null)
})

const parsedOldData = computed<Record<string, any> | null>(() => {
  return parseAuditData<Record<string, any>>(props.log?.oldData ?? null)
})

function camelToTitleCase(str: string): string {
  if (!str) return ''
  return str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase())
    .replace(/Dto\b/g, '')
    .trim()
}

function isIsoDate(str: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(str)
}

interface FormattedValue {
  type: 'boolean' | 'price' | 'quantity' | 'date' | 'image' | 'tags' | 'badge' | 'role' | 'masked' | 'empty' | 'text'
  display: any
}

function formatFieldValue(key: string, val: any): FormattedValue {
  if (val === null || val === undefined || val === '') {
    return { type: 'empty', display: 'None' }
  }

  const lk = key.toLowerCase()

  // Boolean / Status
  if (typeof val === 'boolean' || lk === 'isactive' || lk === 'verified' || lk === 'enabled') {
    const isTrue = val === true || val === 'true' || val === 1 || val === '1'
    return { type: 'boolean', display: isTrue ? 'Active' : 'Inactive' }
  }

  // Passwords / tokens
  if (lk.includes('password') || lk.includes('secret') || lk.includes('token')) {
    return { type: 'masked', display: '••••••••' }
  }

  // Currency / Price
  if (lk.includes('price') || lk.includes('amount') || lk.includes('cost') || lk === 'total') {
    const num = Number(val)
    if (!isNaN(num)) {
      return { type: 'price', display: `$${num.toFixed(2)}` }
    }
  }

  // Stock / Quantity
  if (lk.includes('stock') || lk.includes('quantity') || lk === 'count') {
    return { type: 'quantity', display: `${Number(val).toLocaleString()} pcs` }
  }

  // Gender
  if (lk.includes('gender')) {
    return { type: 'badge', display: Number(val) === 0 ? 'Female' : 'Male' }
  }

  // Roles
  if (lk === 'role' || lk === 'roles') {
    const r = Array.isArray(val) ? val.join(', ') : String(val)
    return { type: 'role', display: r.replace(/ROLE_/g, '') }
  }

  // Image URLs
  if (
    typeof val === 'string' &&
    (lk.includes('image') || lk.includes('thumb') || lk.includes('avatar') || lk.includes('url')) &&
    val.startsWith('http')
  ) {
    return { type: 'image', display: val }
  }

  // Dates
  if (typeof val === 'string' && (lk.includes('date') || lk.includes('time') || isIsoDate(val))) {
    try {
      const d = new Date(val)
      if (!isNaN(d.getTime())) {
        return {
          type: 'date',
          display: d.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        }
      }
    } catch {}
  }

  // Arrays (e.g. colourDto or string arrays)
  if (Array.isArray(val)) {
    if (val.length === 0) return { type: 'empty', display: 'None' }
    const items = val.map((item) => {
      if (typeof item === 'object' && item !== null) {
        return item.name || item.colourName || item.title || item.id || 'Item'
      }
      return String(item)
    })
    return { type: 'tags', display: items }
  }

  // Objects (e.g. category or supplier object)
  if (typeof val === 'object') {
    if (val.name) return { type: 'text', display: val.name }
    if (val.title) return { type: 'text', display: val.title }
    if (val.supplierName) return { type: 'text', display: val.supplierName }
    if (val.productName) return { type: 'text', display: val.productName }
    const summary = Object.entries(val)
      .filter(([k]) => !k.toLowerCase().includes('id') && !k.toLowerCase().includes('created'))
      .map(([k, v]) => `${camelToTitleCase(k)}: ${v}`)
      .join(', ')
    return { type: 'text', display: summary || 'Configured' }
  }

  return { type: 'text', display: String(val) }
}

interface DiffField {
  key: string
  label: string
  oldVal: any
  newVal: any
  oldFormatted: FormattedValue
  newFormatted: FormattedValue
  isChanged: boolean
  status: 'added' | 'removed' | 'modified' | 'unchanged'
}

const diffFields = computed<DiffField[]>(() => {
  const oldObj = parsedOldData.value || {}
  const newObj = parsedNewData.value || {}

  const allKeys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]))

  return allKeys.map((key) => {
    const hasOld = key in oldObj
    const hasNew = key in newObj
    const oldVal = oldObj[key]
    const newVal = newObj[key]

    let status: 'added' | 'removed' | 'modified' | 'unchanged' = 'unchanged'
    let isChanged = false

    if (!hasOld && hasNew) {
      status = 'added'
      isChanged = true
    } else if (hasOld && !hasNew) {
      status = 'removed'
      isChanged = true
    } else if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      status = 'modified'
      isChanged = true
    }

    return {
      key,
      label: camelToTitleCase(key),
      oldVal,
      newVal,
      oldFormatted: formatFieldValue(key, oldVal),
      newFormatted: formatFieldValue(key, newVal),
      isChanged,
      status
    }
  })
})

const visibleDiffFields = computed(() => {
  if (showOnlyChanges.value && diffFields.value.some((f) => f.isChanged)) {
    return diffFields.value.filter((f) => f.isChanged)
  }
  return diffFields.value
})

const changedCount = computed(() => {
  return diffFields.value.filter((f) => f.isChanged).length
})

const singleAttributes = computed(() => {
  const obj = parsedNewData.value || parsedOldData.value || {}
  return Object.entries(obj).map(([key, val]) => ({
    key,
    label: camelToTitleCase(key),
    formatted: formatFieldValue(key, val)
  }))
})

function formatDate(iso: string | null | undefined): string {
  if (!iso) return 'N/A'
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return iso
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return iso
  }
}

function actionTextColor(action: string | undefined): string {
  switch (action) {
    case 'CREATE':
    case 'REGISTER':
      return 'text-emerald-600'
    case 'UPDATE':
      return 'text-blue-600'
    case 'DELETE':
      return 'text-red-600'
    case 'LOGIN':
      return 'text-indigo-600'
    case 'LOGOUT':
      return 'text-slate-500'
    default:
      return 'text-slate-700'
  }
}
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <!-- Modal Backdrop -->
    <div
      v-if="isOpen && log"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto"
      @click.self="emit('close')"
      @keydown.esc="emit('close')"
    >
      <!-- Bottom Sheet on Mobile / Centered Card on Desktop -->
      <div
        class="relative w-full sm:max-w-2xl bg-base-100 rounded-t-[28px] sm:rounded-3xl shadow-2xl border-t sm:border border-base-200 overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[88vh] animate-slide-up sm:animate-scale-up"
      >
        <!-- Mobile Drag Handle Bar -->
        <div class="pt-2.5 pb-1 sm:hidden flex justify-center bg-base-100">
          <div class="w-12 h-1 rounded-full bg-slate-300 dark:bg-slate-700"></div>
        </div>

        <!-- Modal Top Header -->
        <div class="px-4 sm:px-6 py-3 sm:py-4 border-b border-base-200 flex items-center justify-between gap-3 bg-base-100 shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <Shield :size="18" :class="actionTextColor(log.auditActions)" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="font-bold text-sm sm:text-base text-base-content truncate">
                  Audit Log Details
                </h3>
                <span class="text-xs font-bold uppercase tracking-wide" :class="actionTextColor(log.auditActions)">
                  {{ log.auditActions }}
                </span>
              </div>
              <p class="text-[11px] text-base-content/60 truncate flex items-center gap-1.5 mt-0.5">
                <span class="rounded bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.2 font-semibold text-indigo-500 text-[10px]">
                  {{ log.module }}
                </span>
                <span>•</span>
                <span class="font-mono text-base-content/50">#{{ log.id.slice(0, 8) }}</span>
              </p>
            </div>
          </div>

          <!-- Close Button -->
          <button
            type="button"
            aria-label="Close modal"
            @click="emit('close')"
            class="btn btn-sm btn-circle btn-ghost text-base-content/60 hover:text-base-content touch-manipulation cursor-pointer"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Scrollable Content -->
        <div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 no-scrollbar">
          <!-- Overview Cards (Single clean row on desktop, 2x2 on mobile) -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <!-- Actor -->
            <div class="p-2.5 bg-base-200/40 rounded-xl border border-base-200/60 flex flex-col min-w-0">
              <span class="text-[10px] sm:text-[11px] font-medium text-base-content/50 flex items-center gap-1">
                <User :size="11" class="text-base-content/40" />
                Actor
              </span>
              <span class="text-xs sm:text-sm font-bold text-base-content mt-0.5 truncate" :title="log.userName">
                {{ log.userName || 'System' }}
              </span>
            </div>

            <!-- Timestamp -->
            <div class="p-2.5 bg-base-200/40 rounded-xl border border-base-200/60 flex flex-col min-w-0">
              <span class="text-[10px] sm:text-[11px] font-medium text-base-content/50 flex items-center gap-1">
                <Clock :size="11" class="text-base-content/40" />
                Time
              </span>
              <span class="text-xs sm:text-sm font-semibold text-base-content mt-0.5 truncate" :title="formatDate(log.createdAt)">
                {{ formatDate(log.createdAt) }}
              </span>
            </div>

            <!-- Entity ID -->
            <div class="p-2.5 bg-base-200/40 rounded-xl border border-base-200/60 flex flex-col min-w-0 relative group">
              <div class="flex items-center justify-between">
                <span class="text-[10px] sm:text-[11px] font-medium text-base-content/50 flex items-center gap-1">
                  <Hash :size="11" class="text-base-content/40" />
                  Entity ID
                </span>
                <button
                  v-if="log.entityId"
                  type="button"
                  @click="copyText(log.entityId, 'entityId')"
                  class="text-base-content/40 hover:text-emerald-600 p-0.5 transition"
                  title="Copy ID"
                >
                  <Check v-if="copiedField === 'entityId'" :size="11" class="text-emerald-600" />
                  <Copy v-else :size="11" />
                </button>
              </div>
              <span class="text-xs font-mono font-bold text-base-content mt-0.5 truncate" :title="log.entityId || 'N/A'">
                {{ log.entityId || 'N/A' }}
              </span>
            </div>

            <!-- IP Address -->
            <div class="p-2.5 bg-base-200/40 rounded-xl border border-base-200/60 flex flex-col min-w-0">
              <span class="text-[10px] sm:text-[11px] font-medium text-base-content/50 flex items-center gap-1">
                <Globe :size="11" class="text-base-content/40" />
                IP Address
              </span>
              <span class="text-xs font-mono font-semibold text-base-content mt-0.5 truncate">
                {{ log.ipAddress || '127.0.0.1' }}
              </span>
            </div>
          </div>

          <!-- Event Description Banner -->
          <div class="p-3 bg-base-200/40 rounded-xl border border-base-200/60 flex items-start gap-2.5">
            <div class="w-6 h-6 rounded-lg bg-base-100 flex items-center justify-center shrink-0 mt-0.5 text-base-content/50 shadow-2xs">
              <FileText :size="13" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-[10px] font-bold text-base-content/50 uppercase tracking-wide">Event Summary</p>
              <p class="text-xs sm:text-sm font-semibold text-base-content mt-0.5 leading-relaxed">
                {{ log.description || 'System action recorded.' }}
              </p>
            </div>
          </div>

          <!-- ======================================================== -->
          <!-- DESIGNED DATA VIEWER: NO RAW JSON BRACKETS               -->
          <!-- ======================================================== -->

          <!-- SCENARIO A: UPDATE (Old Data vs New Data) -->
          <div v-if="parsedOldData && parsedNewData" class="space-y-3">
            <div class="flex items-center justify-between pb-1 border-b border-base-200">
              <div class="flex items-center gap-2">
                <h4 class="text-xs sm:text-sm font-bold text-base-content">
                  Field Modifications
                </h4>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                  {{ changedCount }} updated
                </span>
              </div>

              <!-- Filter only changes toggle -->
              <button
                type="button"
                @click="showOnlyChanges = !showOnlyChanges"
                class="text-[11px] font-semibold text-[#14A44D] hover:underline cursor-pointer"
              >
                {{ showOnlyChanges ? 'Show all fields' : 'Show only changed' }}
              </button>
            </div>

            <!-- Mobile Cards for Changes (Clean Touch Tiles on Mobile) -->
            <div class="sm:hidden space-y-2">
              <div
                v-for="f in visibleDiffFields"
                :key="f.key"
                class="p-3 rounded-xl border transition-all"
                :class="f.isChanged ? 'bg-amber-50/30 border-amber-200/80 dark:bg-amber-950/20 dark:border-amber-900/40' : 'bg-base-100 border-base-200/60'"
              >
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-xs font-bold text-base-content">{{ f.label }}</span>
                  <span
                    v-if="f.isChanged"
                    class="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                  >
                    Changed
                  </span>
                </div>

                <!-- If changed, show Previous -> New with badges -->
                <div v-if="f.isChanged" class="flex items-center gap-2 text-xs flex-wrap">
                  <!-- Previous Value -->
                  <div class="flex items-center gap-1 line-through text-rose-500 font-medium">
                    <span class="text-[10px] text-base-content/40 uppercase">Was:</span>
                    <span>{{ f.oldFormatted.display }}</span>
                  </div>
                  <ArrowRight :size="12" class="text-base-content/40 shrink-0" />
                  <!-- New Value -->
                  <div class="flex items-center gap-1 text-[#14A44D] font-bold">
                    <span class="text-[10px] text-base-content/40 uppercase">Now:</span>
                    <span v-if="f.newFormatted.type === 'boolean'" class="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800">
                      {{ f.newFormatted.display }}
                    </span>
                    <span v-else>{{ f.newFormatted.display }}</span>
                  </div>
                </div>

                <!-- If unchanged -->
                <div v-else class="text-xs text-base-content/70 font-medium">
                  {{ f.newFormatted.display }}
                </div>
              </div>
            </div>

            <!-- Desktop Diff Table -->
            <div class="hidden sm:block border border-base-200 rounded-2xl overflow-hidden bg-base-100">
              <table class="table table-sm w-full text-xs">
                <thead class="bg-base-200/50 text-base-content/70 text-[11px]">
                  <tr>
                    <th class="w-1/3">Field</th>
                    <th class="w-1/3">Previous Value (Old)</th>
                    <th class="w-1/3">Updated Value (New)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-base-200/50">
                  <tr
                    v-for="f in visibleDiffFields"
                    :key="f.key"
                    :class="f.isChanged ? 'bg-amber-50/40 dark:bg-amber-950/20' : 'hover:bg-base-200/20'"
                  >
                    <td class="font-bold text-base-content">
                      <div class="flex items-center gap-1.5">
                        <span v-if="f.isChanged" class="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                        <span>{{ f.label }}</span>
                      </div>
                    </td>
                    <td>
                      <span :class="f.isChanged ? 'text-rose-500 line-through font-medium' : 'text-base-content/70'">
                        {{ f.oldFormatted.display }}
                      </span>
                    </td>
                    <td>
                      <!-- Boolean Tag -->
                      <span
                        v-if="f.newFormatted.type === 'boolean'"
                        class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                        :class="f.newFormatted.display === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
                      >
                        {{ f.newFormatted.display }}
                      </span>
                      <!-- Price / Quantity / Text -->
                      <span
                        v-else
                        :class="f.isChanged ? 'text-[#14A44D] font-bold' : 'text-base-content font-medium'"
                      >
                        {{ f.newFormatted.display }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- SCENARIO B: CREATE / REGISTER / SINGLE OBJECT ATTRIBUTES -->
          <div v-else-if="singleAttributes.length > 0" class="space-y-3">
            <div class="flex items-center justify-between pb-1 border-b border-base-200">
              <h4 class="text-xs sm:text-sm font-bold text-base-content flex items-center gap-1.5">
                <span>Record Attributes</span>
                <span class="text-xs font-normal text-base-content/50">({{ singleAttributes.length }} fields)</span>
              </h4>
            </div>

            <!-- Clean Attribute Cards Grid -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div
                v-for="attr in singleAttributes"
                :key="attr.key"
                class="p-2.5 rounded-xl border border-base-200/70 bg-base-100 flex items-center justify-between gap-2"
              >
                <div class="min-w-0 pr-2">
                  <p class="text-[10px] font-bold text-base-content/50 uppercase tracking-tight">{{ attr.label }}</p>
                  
                  <!-- Formatted Value Display -->
                  <!-- 1. Boolean -->
                  <span
                    v-if="attr.formatted.type === 'boolean'"
                    class="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
                    :class="attr.formatted.display === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
                  >
                    {{ attr.formatted.display }}
                  </span>

                  <!-- 2. Price -->
                  <span v-else-if="attr.formatted.type === 'price'" class="text-xs sm:text-sm font-bold text-[#14A44D] mt-0.5 block">
                    {{ attr.formatted.display }}
                  </span>

                  <!-- 3. Quantity -->
                  <span v-else-if="attr.formatted.type === 'quantity'" class="text-xs sm:text-sm font-bold text-base-content mt-0.5 block">
                    {{ attr.formatted.display }}
                  </span>

                  <!-- 4. Tags Array (e.g. Colours) -->
                  <div v-else-if="attr.formatted.type === 'tags'" class="flex flex-wrap gap-1 mt-1">
                    <span
                      v-for="(t, idx) in attr.formatted.display"
                      :key="idx"
                      class="px-2 py-0.2 rounded-md bg-base-200 text-base-content text-[10px] font-semibold"
                    >
                      {{ t }}
                    </span>
                  </div>

                  <!-- 5. Image Preview -->
                  <div v-else-if="attr.formatted.type === 'image'" class="flex items-center gap-2 mt-1">
                    <img :src="attr.formatted.display" class="w-8 h-8 rounded-lg object-cover border border-base-300" alt="Thumbnail" />
                    <span class="text-[11px] text-base-content/60 truncate max-w-xs">{{ attr.formatted.display }}</span>
                  </div>

                  <!-- 6. General Text -->
                  <p v-else class="text-xs sm:text-sm font-medium text-base-content mt-0.5 truncate">
                    {{ attr.formatted.display }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- SCENARIO C: NO PAYLOAD RECORDED -->
          <div v-else class="text-center py-10 px-4 bg-base-200/30 rounded-2xl border border-base-200/60">
            <div class="w-10 h-10 rounded-full bg-base-200 text-base-content/40 flex items-center justify-center mx-auto mb-2">
              <Shield :size="20" />
            </div>
            <p class="text-xs font-bold text-base-content">No data payload recorded</p>
            <p class="text-[11px] text-base-content/50 mt-0.5">This system event did not require saving entity state changes.</p>
          </div>
        </div>

        <!-- Modal Bottom Actions -->
        <div class="px-4 sm:px-6 py-3 border-t border-base-200 flex items-center justify-between bg-base-100 shrink-0 pb-safe">
          <button
            type="button"
            @click="copyText(props.log?.newData || props.log?.oldData || props.log?.description, 'summary')"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-base-content/70 hover:bg-base-200 transition-colors cursor-pointer"
          >
            <Check v-if="copiedField === 'summary'" :size="13" class="text-emerald-600" />
            <Copy v-else :size="13" />
            <span>{{ copiedField === 'summary' ? 'Copied Details' : 'Copy Summary' }}</span>
          </button>

          <button
            type="button"
            @click="emit('close')"
            class="btn bg-[#14A44D] hover:bg-[#14A44D]/90 text-white btn-sm rounded-xl px-5 text-xs font-semibold border-0 shadow-xs cursor-pointer active:scale-95 touch-manipulation"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.pb-safe {
  padding-bottom: max(env(safe-area-inset-bottom), 12px);
}
</style>
