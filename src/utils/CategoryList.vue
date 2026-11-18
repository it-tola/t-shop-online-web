<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import type { CategoryResponse } from '../types/category'
import * as categoryService from '../services/categoryService'
import {
  Sparkles,
  LayoutGrid,
  Search,
  X,
  Check,
  Image as ImageIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    categories?: CategoryResponse[]
    selectedId?: string
    rows?: number
  }>(),
  {
    categories: undefined,
    selectedId: '',
    rows: 2,
  }
)

const emit = defineEmits<{
  (e: 'select', id: string): void
  (e: 'view-all'): void
}>()

const apiCategories = ref<CategoryResponse[]>([])
const isLoading = ref(false)
const isModalOpen = ref(false)
const modalSearchQuery = ref('')

const scrollContainerRef = ref<HTMLElement | null>(null)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
let resizeObserver: ResizeObserver | null = null

const displayCategories = computed<CategoryResponse[]>(() => {
  if (props.categories && props.categories.length > 0) {
    return props.categories.filter((c) => c.isActive !== false)
  }
  return apiCategories.value.filter((c) => c.isActive !== false)
})

const actualRows = computed(() => {
  if (props.rows && props.rows > 0) return props.rows
  return 2
})

function checkScroll() {
  const el = scrollContainerRef.value
  if (!el) return
  canScrollLeft.value = el.scrollLeft > 6
  canScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 6
}

function scrollRail(direction: 'left' | 'right') {
  const el = scrollContainerRef.value
  if (!el) return
  const amount = direction === 'left' ? -220 : 220
  el.scrollBy({ left: amount, behavior: 'smooth' })
}

const filteredModalCategories = computed(() => {
  const q = modalSearchQuery.value.trim().toLowerCase()
  if (!q) return displayCategories.value
  return displayCategories.value.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.slug && c.slug.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q))
  )
})

async function fetchCategories() {
  isLoading.value = true
  try {
    const res = await categoryService.getCategory()
    if (res?.data && Array.isArray(res.data)) {
      apiCategories.value = res.data
    }
  } catch (err) {
    console.warn('CategoryList failed to fetch from /category?status=true:', err)
    try {
      const fallback = await categoryService.getAllCategory()
      if (fallback?.data && Array.isArray(fallback.data)) {
        apiCategories.value = fallback.data
      }
    } catch (_) {}
  } finally {
    isLoading.value = false
    nextTick(() => checkScroll())
  }
}

function handleSelect(id: string) {
  emit('select', id)
}

function openModal() {
  modalSearchQuery.value = ''
  isModalOpen.value = true
  emit('view-all')
}

function closeModal() {
  isModalOpen.value = false
}

function selectFromModal(id: string) {
  emit('select', id)
  closeModal()
}

// Touch swipe-down to dismiss bottom sheet
let touchStartY = 0
let touchCurrentY = 0

function onTouchStart(e: TouchEvent) {
  if (e.touches[0]) {
    touchStartY = e.touches[0].clientY
    touchCurrentY = touchStartY
  }
}

function onTouchMove(e: TouchEvent) {
  if (e.touches[0]) {
    touchCurrentY = e.touches[0].clientY
  }
}

function onTouchEnd() {
  const deltaY = touchCurrentY - touchStartY
  // Swiped down by more than 60px -> close sheet
  if (deltaY > 60) {
    closeModal()
  }
  touchStartY = 0
  touchCurrentY = 0
}

defineExpose({
  openModal,
  closeModal,
  isModalOpen,
})

onMounted(() => {
  if (!props.categories || props.categories.length === 0) {
    fetchCategories()
  }
  nextTick(() => {
    checkScroll()
    if (scrollContainerRef.value && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => checkScroll())
      resizeObserver.observe(scrollContainerRef.value)
    }
  })
})

onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})

watch(
  () => [displayCategories.value.length, props.categories],
  () => {
    nextTick(() => checkScroll())
  },
  { deep: true }
)
</script>

<template>
  <div class="w-full">
    <!-- Section Header: Category label + Quick 'View All' link -->
    <div class="flex items-center justify-between px-2 sm:px-3 pb-1.5 pt-0.5">
      <div class="flex items-center gap-2">
        <span class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 tracking-tight">
          Categories
        </span>
        <span
          v-if="displayCategories.length > 0"
          class="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/40"
        >
          {{ displayCategories.length }}
        </span>
      </div>

      <!-- Quick 'View All' Button (Always visible at top-right, never scrolled away) -->
      <button
        type="button"
        @click="openModal"
        class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline cursor-pointer transition-colors active:scale-95"
        title="View all categories"
      >
        <span>View All</span>
        <ChevronRight :size="14" />
      </button>
    </div>

    <!-- Horizontal Scrollable Category Bar (2 Rows with Smooth Scrolling) -->
    <div class="relative w-full group/rail">
      <!-- Left scroll arrow button (visible on desktop/tablet when can scroll left) -->
      <button
        v-if="canScrollLeft"
        type="button"
        @click="scrollRail('left')"
        class="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 dark:bg-[#1a1e27]/95 shadow-md border border-slate-200/80 dark:border-white/10 items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 transition-all cursor-pointer backdrop-blur-xs"
        aria-label="Scroll categories left"
      >
        <ChevronLeft :size="18" />
      </button>

      <!-- Right scroll arrow button (visible on desktop/tablet when can scroll right) -->
      <button
        v-if="canScrollRight"
        type="button"
        @click="scrollRail('right')"
        class="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 dark:bg-[#1a1e27]/95 shadow-md border border-slate-200/80 dark:border-white/10 items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 transition-all cursor-pointer backdrop-blur-xs"
        aria-label="Scroll categories right"
      >
        <ChevronRight :size="18" />
      </button>

      <!-- 2-Row Category Grid -->
      <div
        ref="scrollContainerRef"
        @scroll.passive="checkScroll"
        class="grid grid-flow-col auto-cols-max gap-x-2.5 sm:gap-x-3.5 gap-y-2 sm:gap-y-2.5 overflow-x-auto no-scrollbar py-2 px-1 sm:px-2 pr-10 sm:pr-12 scroll-smooth items-start"
        :style="{
          gridTemplateRows: `repeat(${actualRows}, minmax(0, auto))`,
        }"
      >
        <!-- 'All Products' Item -->
        <button
          type="button"
          @click="handleSelect('')"
          class="group flex flex-col items-center gap-1 shrink-0 transition-all duration-200 cursor-pointer active:scale-95 w-[66px] sm:w-[74px]"
        >
          <div
            class="relative w-12 h-12 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-xs"
            :class="
              !selectedId || selectedId === 'all'
                ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-[#111318] shadow-md shadow-emerald-600/20 scale-105'
                : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
            "
          >
            <Sparkles :size="20" class="transition-transform group-hover:rotate-12" />
          </div>
          <span
            class="text-[11px] sm:text-xs font-semibold tracking-tight transition-colors truncate w-full text-center px-0.5"
            :class="
              !selectedId || selectedId === 'all'
                ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                : 'text-slate-600 dark:text-slate-400'
            "
          >
            All
          </span>
        </button>

        <!-- Skeletons while loading from API -->
        <template v-if="isLoading && displayCategories.length === 0">
          <div
            v-for="n in 8"
            :key="'cat-skel-' + n"
            class="flex flex-col items-center gap-1 shrink-0 animate-pulse w-[66px] sm:w-[74px]"
          >
            <div class="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-slate-200 dark:bg-white/10"></div>
            <div class="w-10 h-2 bg-slate-200 dark:bg-white/10 rounded mt-1"></div>
          </div>
        </template>

        <!-- Dynamic Category Items from API -->
        <button
          v-for="cat in displayCategories"
          :key="cat.id"
          type="button"
          @click="handleSelect(cat.id)"
          class="group flex flex-col items-center gap-1 shrink-0 transition-all duration-200 cursor-pointer active:scale-95 w-[66px] sm:w-[74px]"
        >
          <!-- Thumbnail Container with Active Ring -->
          <div
            class="relative w-12 h-12 sm:w-13 sm:h-13 rounded-2xl overflow-hidden p-0.5 transition-all duration-300 shadow-xs"
            :class="
              selectedId === cat.id
                ? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-[#111318] shadow-md shadow-emerald-600/20 scale-105 bg-white dark:bg-[#111318]'
                : 'bg-slate-100 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 hover:border-emerald-300'
            "
          >
            <img
              v-if="cat.imageUrl"
              :src="cat.imageUrl"
              :alt="cat.name"
              class="w-full h-full object-cover rounded-[14px]"
              loading="lazy"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-950/60 dark:to-teal-950/60 text-emerald-800 dark:text-emerald-300 font-bold text-xs rounded-[14px]"
            >
              {{ cat.name.slice(0, 2).toUpperCase() }}
            </div>

            <!-- Active Check Badge -->
            <span
              v-if="selectedId === cat.id"
              class="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs"
            >
              <Check :size="10" stroke-width="3" />
            </span>
          </div>

          <!-- Label -->
          <span
            class="text-[11px] sm:text-xs tracking-tight transition-colors truncate w-full text-center px-0.5"
            :class="
              selectedId === cat.id
                ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                : 'text-slate-700 dark:text-slate-300 font-medium group-hover:text-emerald-600'
            "
            :title="cat.name"
          >
            {{ cat.name }}
          </span>
        </button>

        <!-- 'View All' Modal Trigger Button -->
        <button
          type="button"
          @click="openModal"
          class="group flex flex-col items-center gap-1 shrink-0 transition-all duration-200 cursor-pointer active:scale-95 w-[66px] sm:w-[74px]"
          title="Open all categories"
        >
          <div
            class="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 transition-colors shadow-xs"
          >
            <LayoutGrid :size="20" class="transition-transform group-hover:scale-110" />
          </div>
          <span
            class="text-[11px] sm:text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-tight truncate w-full text-center px-0.5"
          >
            View All
          </span>
        </button>
      </div>
    </div>

    <!-- Top-Up Style Modal / Bottom Sheet Popup (Teleported to body with high z-index & slow under-to-top animation) -->
    <Teleport to="body">
      <Transition name="sheet-slide-up">
        <div
          v-if="isModalOpen"
          class="modal modal-open modal-bottom sm:modal-middle z-[9999]"
          role="dialog"
          aria-modal="true"
        >
          <div
            class="modal-box w-full max-sm:max-w-full max-sm:rounded-t-[32px] max-sm:rounded-b-none sm:rounded-3xl sm:max-w-lg bg-white dark:bg-[#111318] p-0 overflow-hidden shadow-2xl border border-emerald-100/60 dark:border-white/10"
            @touchstart.passive="onTouchStart"
            @touchmove.passive="onTouchMove"
            @touchend="onTouchEnd"
          >
            <!-- Mobile Swipe/Drag Handle at Top (Slide down to close) -->
            <div
              class="sm:hidden pt-2.5 pb-1 flex justify-center bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 cursor-grab active:cursor-grabbing"
              title="Swipe down to close"
            >
              <div class="w-12 h-1.5 rounded-full bg-white/40"></div>
            </div>

            <!-- TopUp Style Gradient Header Banner -->
          <div
            class="rounded-b-3xl sm:rounded-b-none bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-5 sm:p-6 text-white shadow-lg shadow-emerald-900/10 relative overflow-hidden"
          >
            <!-- Decorative scattered shapes -->
            <span
              class="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-white/10 pointer-events-none"
            ></span>
            <span
              class="absolute left-1/3 -top-10 w-20 h-20 rounded-full bg-white/5 pointer-events-none"
            ></span>

            <!-- Header Bar -->
            <div class="flex items-center justify-between relative z-10">
              <div class="flex items-center gap-2.5">
                <div
                  class="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-xs"
                >
                  <LayoutGrid :size="20" class="text-white" />
                </div>
                <div>
                  <h3 class="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                    All Categories
                  </h3>
                  <p class="text-emerald-100 text-xs">
                    Filter skincare catalog by formula & category
                  </p>
                </div>
              </div>

              <!-- Close Button -->
              <button
                type="button"
                @click="closeModal"
                class="btn btn-sm btn-circle bg-white/15 hover:bg-white/25 text-white border-0 backdrop-blur-md transition-colors"
                aria-label="Close"
              >
                <X :size="16" />
              </button>
            </div>

            <!-- Total Categories Pill -->
            <div class="flex items-center justify-between mt-4 relative z-10">
              <div
                class="badge bg-emerald-400/20 text-emerald-100 border border-emerald-300/30 text-xs font-semibold py-1 px-2.5 rounded-full"
              >
                {{ displayCategories.length }} Categories Available
              </div>

              <button
                type="button"
                @click="selectFromModal('')"
                class="text-xs font-bold text-white hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Reset to All</span>
              </button>
            </div>
          </div>

          <!-- Modal Body Content -->
          <div class="p-4 sm:p-6 space-y-4 max-h-[60vh] overflow-y-auto">
            <!-- Search Bar inside modal -->
            <div class="relative">
              <span
                class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none"
              >
                <Search :size="15" />
              </span>
              <input
                v-model="modalSearchQuery"
                type="text"
                placeholder="Search categories (e.g. Cleanser, Sunscreen)..."
                class="input input-sm w-full pl-9 pr-8 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 dark:text-slate-100 focus:border-[#14A44D] focus:ring-1 focus:ring-[#14A44D] text-xs"
              />
              <button
                v-if="modalSearchQuery"
                type="button"
                @click="modalSearchQuery = ''"
                class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                <X :size="13" />
              </button>
            </div>

            <!-- 'All Products' Option Card -->
            <button
              type="button"
              @click="selectFromModal('')"
              class="w-full text-left p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer"
              :class="
                !selectedId || selectedId === 'all'
                  ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-400'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#161a23] hover:border-emerald-300'
              "
            >
              <div class="flex items-center gap-3">
                <div
                  class="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-xs"
                >
                  <Sparkles :size="20" />
                </div>
                <div>
                  <p class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    All Products
                  </p>
                  <p class="text-[11px] text-slate-400 dark:text-slate-500">
                    Display entire inventory without category filter
                  </p>
                </div>
              </div>

              <CheckCircle2
                v-if="!selectedId || selectedId === 'all'"
                :size="18"
                class="text-emerald-600 dark:text-emerald-400 shrink-0"
              />
            </button>

            <!-- Grid of Categories (2 Columns on all devices) -->
            <div class="grid grid-cols-2 gap-2 sm:gap-2.5">
              <button
                v-for="cat in filteredModalCategories"
                :key="'modal-' + cat.id"
                type="button"
                @click="selectFromModal(cat.id)"
                class="text-left p-2 sm:p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-1.5 sm:gap-2.5 cursor-pointer"
                :class="
                  selectedId === cat.id
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-400 shadow-xs'
                    : 'border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161a23] hover:border-emerald-300'
                "
              >
                <div class="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div
                    class="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 shrink-0 shadow-2xs"
                  >
                    <img
                      v-if="cat.imageUrl"
                      :src="cat.imageUrl"
                      :alt="cat.name"
                      class="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div
                      v-else
                      class="w-full h-full flex items-center justify-center text-slate-400 font-bold text-xs"
                    >
                      {{ cat.name.slice(0, 2).toUpperCase() }}
                    </div>
                  </div>

                  <div class="min-w-0">
                    <p
                      class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate"
                    >
                      {{ cat.name }}
                    </p>
                    <p
                      class="text-[10px] text-slate-400 dark:text-slate-500 line-clamp-1 mt-0.5"
                    >
                      {{ cat.description || cat.slug || 'Skincare' }}
                    </p>
                  </div>
                </div>

                <CheckCircle2
                  v-if="selectedId === cat.id"
                  :size="16"
                  class="text-emerald-600 dark:text-emerald-400 shrink-0"
                />
              </button>
            </div>
          </div>

          <!-- Footer -->
          <div
            class="p-4 bg-slate-50 dark:bg-white/5 border-t border-slate-100 dark:border-white/10 flex items-center justify-end"
          >
            <button
              type="button"
              @click="closeModal"
              class="btn bg-[#14A44D] hover:bg-[#118c41] text-white btn-sm rounded-xl px-5 text-xs border-0"
            >
              Done
            </button>
          </div>
        </div>

        <form method="dialog" class="modal-backdrop bg-black/60 backdrop-blur-xs">
          <button type="button" @click="closeModal">close</button>
        </form>
      </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* Under to Top (Slide-up) Slow Animation */
.sheet-slide-up-enter-active {
  transition: opacity 0.45s ease;
}
.sheet-slide-up-leave-active {
  transition: opacity 0.35s ease;
}

.sheet-slide-up-enter-active .modal-box {
  transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.45s ease;
}
.sheet-slide-up-leave-active .modal-box {
  transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease;
}

.sheet-slide-up-enter-from {
  opacity: 0;
}
.sheet-slide-up-leave-to {
  opacity: 0;
}

.sheet-slide-up-enter-from .modal-box {
  transform: translateY(100%);
  opacity: 0.6;
}
.sheet-slide-up-leave-to .modal-box {
  transform: translateY(100%);
  opacity: 0;
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>