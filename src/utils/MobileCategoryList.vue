<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import type { CategoryResponse } from '../types/category'
import * as categoryService from '../services/categoryService'
import { LayoutGrid, Search, X, ChevronRight } from 'lucide-vue-next'
import { getOptimizedCloudinaryImageUrl } from './cloudinaryImage'

const props = withDefaults(
  defineProps<{
    categories?: CategoryResponse[]
    selectedId?: string
    limit?: number
  }>(),
  { categories: undefined, selectedId: '', limit: 7 } // 7 + "All" = 2 clean rows of 4 on phone
)

const emit = defineEmits<{
  (e: 'select', id: string): void
  (e: 'view-all'): void
}>()

const apiCategories = ref<CategoryResponse[]>([])
const isLoading = ref(false)
const isModalOpen = ref(false)
const query = ref('')

const displayCategories = computed(() => {
  const source = props.categories?.length ? props.categories : apiCategories.value
  return source.filter((c) => c.isActive !== false)
})

const visibleCategories = computed(() =>
  displayCategories.value.slice(0, props.limit)
)

const isAll = computed(() => !props.selectedId || props.selectedId === 'all')

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return displayCategories.value
  return displayCategories.value.filter((c) =>
    [c.name, c.slug, c.description].some((v) => v?.toLowerCase().includes(q))
  )
})

async function fetchCategories() {
  isLoading.value = true
  try {
    const res = await categoryService.getCategory()
    if (Array.isArray(res?.data)) apiCategories.value = res.data
  } catch (err: any) {
    if (err?.status === 401) return
    console.warn('CategoryList failed to fetch categories:', err)
    try {
      const fallback = await categoryService.getAllCategory()
      if (Array.isArray(fallback?.data)) apiCategories.value = fallback.data
    } catch (fallbackErr) {
      console.warn('CategoryList fallback failed:', fallbackErr)
    }
  } finally {
    isLoading.value = false
  }
}

function openModal() {
  query.value = ''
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

let touchStartY = 0
const onTouchStart = (e: TouchEvent) => (touchStartY = e.touches[0]?.clientY ?? 0)
function onTouchEnd(e: TouchEvent) {
  const endY = e.changedTouches[0]?.clientY ?? touchStartY
  if (endY - touchStartY > 60) closeModal()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') closeModal()
}

watch(isModalOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
  if (open) window.addEventListener('keydown', onKeydown)
  else window.removeEventListener('keydown', onKeydown)
})

onMounted(() => {
  if (props.categories === undefined) fetchCategories()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (isModalOpen.value) document.body.style.overflow = ''
})

defineExpose({ openModal, closeModal, isModalOpen })
</script>

<template>
  <section
    class="w-full rounded-2xl border border-neutral-200/70 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-neutral-900">
    <!-- Header -->
    <header class="mb-4 flex items-center justify-between">
      <h2 v-if="displayCategories.length || isLoading"
        class="text-[15px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
        Shop by category
      </h2>
      <span v-else />

      <button type="button"
        class="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1.5 -mr-2 text-[13px] font-medium text-green-600 active:bg-green-50 dark:text-emerald-400 dark:active:bg-emerald-500/10 transition-colors"
        @click="openModal">
        See all
        <ChevronRight aria-hidden="true" :size="15" stroke-width="2.2" />
      </button>
    </header>

    <!-- Mobile-first 4-column grid -->
    <div class="grid grid-cols-4 gap-x-2 gap-y-4">
      <!-- All products -->
      <button type="button" class="cat" :class="{ 'cat-active': isAll }" :aria-pressed="isAll"
        @click="emit('select', '')">
        <span class="icon-box">
          <LayoutGrid aria-hidden="true" :size="24" stroke-width="1.8"
            :class="isAll ? 'text-green-600 dark:text-emerald-400' : 'text-neutral-600 dark:text-neutral-300'" />
        </span>
        <span class="label">All</span>
      </button>

      <!-- Skeletons -->
      <template v-if="isLoading && !displayCategories.length">
        <div v-for="n in 7" :key="n" class="flex flex-col items-center gap-2">
          <div class="h-14 w-14 rounded-2xl bg-neutral-100 animate-pulse dark:bg-white/5" />
          <div class="h-2.5 w-11 rounded-full bg-neutral-100 animate-pulse dark:bg-white/5" />
        </div>
      </template>

      <!-- Categories -->
      <button v-for="cat in visibleCategories" :key="cat.id" type="button" class="cat"
        :class="{ 'cat-active': selectedId === cat.id }" :aria-pressed="selectedId === cat.id" :title="cat.name"
        @click="emit('select', cat.id)">
        <span class="icon-box">
          <img v-if="cat.imageUrl" :src="getOptimizedCloudinaryImageUrl(cat.imageUrl, 112)" :alt="cat.name"
            loading="lazy" fetchpriority="low" decoding="async" width="56" height="56"
            class="h-10 w-10 object-contain" />
          <span v-else
            class="flex h-10 w-10 items-center justify-center text-base font-semibold text-neutral-400 dark:text-neutral-500">
            {{ cat.name.charAt(0).toUpperCase() }}
          </span>
        </span>
        <span class="label">{{ cat.name }}</span>
      </button>
    </div>

    <!-- Bottom Sheet Modal (Phone-Optimized) -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="isModalOpen"
          class="fixed inset-0 z-[9999] flex items-end justify-center bg-black/50 backdrop-blur-[1px]"
          @click.self="closeModal">
          <div role="dialog" aria-modal="true" aria-label="All categories"
            class="panel flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl bg-white text-neutral-800 shadow-2xl dark:bg-neutral-900 dark:text-neutral-200">
            <!-- Drag handle + header -->
            <div class="px-5 pt-3 pb-3" @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
              <div class="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <div class="flex items-center justify-between gap-3">
                <h3 class="text-[17px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
                  All categories
                </h3>
                <button type="button"
                  class="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 active:scale-95 dark:bg-white/10 dark:text-neutral-300 transition-transform"
                  aria-label="Close" @click="closeModal">
                  <X aria-hidden="true" :size="18" stroke-width="2" />
                </button>
              </div>
            </div>

            <!-- Search bar -->
            <div class="px-5 pb-3">
              <label
                class="flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 focus-within:border-green-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-green-500/20 dark:border-white/10 dark:bg-white/5 dark:focus-within:bg-neutral-800 transition-all">
                <Search aria-hidden="true" :size="17" class="shrink-0 text-neutral-400" stroke-width="2" />
                <input v-model="query" type="search" placeholder="Search categories..." aria-label="Search categories"
                  class="h-11 w-full bg-transparent text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-neutral-100" />
                <button v-if="query" type="button"
                  class="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-200 text-neutral-600 dark:bg-white/15 dark:text-neutral-300"
                  aria-label="Clear search" @click="query = ''">
                  <X :size="13" stroke-width="2.5" />
                </button>
              </label>
            </div>

            <!-- Scrollable grid -->
            <div class="overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div class="grid grid-cols-4 gap-x-2 gap-y-5">
                <button v-if="!query" type="button" class="cat" :class="{ 'cat-active': isAll }"
                  @click="selectFromModal('')">
                  <span class="icon-box">
                    <LayoutGrid aria-hidden="true" :size="24" stroke-width="1.8"
                      :class="isAll ? 'text-green-600 dark:text-emerald-400' : 'text-neutral-600 dark:text-neutral-300'" />
                  </span>
                  <span class="label">All</span>
                </button>

                <button v-for="cat in results" :key="cat.id" type="button" class="cat"
                  :class="{ 'cat-active': selectedId === cat.id }" @click="selectFromModal(cat.id)">
                  <span class="icon-box">
                    <img v-if="cat.imageUrl" :src="getOptimizedCloudinaryImageUrl(cat.imageUrl, 112)" :alt="cat.name"
                      loading="lazy" fetchpriority="low" decoding="async" width="56" height="56"
                      class="h-10 w-10 object-contain" />
                    <span v-else
                      class="flex h-10 w-10 items-center justify-center text-base font-semibold text-neutral-400 dark:text-neutral-500">
                      {{ cat.name.charAt(0).toUpperCase() }}
                    </span>
                  </span>
                  <span class="label">{{ cat.name }}</span>
                </button>
              </div>

              <p v-if="query && !results.length"
                class="px-3 py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
                No category matches “{{ query }}”.
              </p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<style scoped>
.cat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  padding: 0.125rem;
  background: transparent;
  border: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.cat:active .icon-box {
  transform: scale(0.92);
}

/* Soft rounded tile for clean visual rhythm on mobile */
.icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 1rem;
  background-color: rgb(245 245 245);
  transition: transform 0.12s ease, background-color 0.15s ease, box-shadow 0.15s ease;
}

:global(.dark) .icon-box {
  background-color: rgb(255 255 255 / 0.06);
}

/* Active icon state */
.cat-active .icon-box {
  background-color: rgb(240 253 244);
  box-shadow: 0 0 0 1.5px rgb(34 197 94 / 0.45);
}

:global(.dark) .cat-active .icon-box {
  background-color: rgb(16 185 129 / 0.14);
  box-shadow: 0 0 0 1.5px rgb(52 211 153 / 0.5);
}

/* 2-line readable label for small screens */
.label {
  max-width: 4.75rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 0.75rem;
  /* 12px */
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: rgb(64 64 64);
  text-align: center;
  word-break: break-word;
}

:global(.dark) .label {
  color: rgb(212 212 212);
}

.cat-active .label {
  font-weight: 600;
  color: rgb(21 128 61);
}

:global(.dark) .cat-active .label {
  color: rgb(52 211 153);
}

/* Native-style bottom sheet transition */
.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.22s ease;
}

.sheet-enter-active .panel,
.sheet-leave-active .panel {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}

.sheet-enter-from .panel,
.sheet-leave-to .panel {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {

  .sheet-enter-active,
  .sheet-leave-active,
  .sheet-enter-active .panel,
  .sheet-leave-active .panel {
    transition: none;
  }
}
</style>