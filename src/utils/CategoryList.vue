<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import type { CategoryResponse } from '../types/category'
import * as categoryService from '../services/categoryService'
import { LayoutGrid, Search, X } from 'lucide-vue-next'
import { getOptimizedCloudinaryImageUrl } from './cloudinaryImage'

const props = withDefaults(
  defineProps<{
    categories?: CategoryResponse[]
    selectedId?: string
    limit?: number
  }>(),
  { categories: undefined, selectedId: '', limit: 8 }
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
  <section class="w-full border border-slate-200 rounded-md bg-gray-50">
    <!-- Header -->
    <header class="flex items-center justify-between px-4 pb-4">
      <h2 v-if="props.categories?.length || apiCategories.length" class="text-[16px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">Shop by category</h2>
      <button type="button"
        class="text-[14px] font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors py-2"
        @click="openModal">
        See all
      </button>
    </header>

    <!-- Clean icon grid — no boxes, no borders, no radius -->
    <div class="grid grid-cols-4 gap-y-6 gap-x-2 px-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
      <!-- All products -->
      <button type="button" class="cat" :class="{ 'cat-active': isAll }" :aria-pressed="isAll"
        @click="emit('select', '')">
        <span class="icon">
          <LayoutGrid aria-hidden="true" :size="28" stroke-width="1.5" class="text-green-500" />
        </span>
        <span class="label font-[16px]">All</span>
      </button>

      <!-- Skeletons -->
      <template v-if="isLoading && !displayCategories.length">
        <div v-for="n in 7" :key="n" class="flex flex-col items-center gap-2.5">
          <div class="h-11 w-11 rounded-md bg-neutral-100 dark:bg-white/5 animate-pulse" />
          <div class="h-3 w-10 rounded bg-neutral-100 dark:bg-white/5 animate-pulse" />
        </div>
      </template>

      <!-- Categories -->
      <button v-for="cat in visibleCategories" :key="cat.id" type="button" class="cat"
        :class="{ 'cat-active': selectedId === cat.id }" :aria-pressed="selectedId === cat.id" :title="cat.name"
        @click="emit('select', cat.id)">
        <span class="icon">
          <img v-if="cat.imageUrl" :src="getOptimizedCloudinaryImageUrl(cat.imageUrl, 96)" :alt="cat.name"
            loading="lazy" fetchpriority="low" decoding="async" width="96" height="96"
            class="h-11 w-11 object-contain" />
          <span v-else class="flex h-11 w-11 items-center justify-center text-[16px] font-semibold text-neutral-400">
            {{ cat.name.charAt(0).toUpperCase() }}
          </span>
        </span>
        <span class="label">{{ cat.name }}</span>
      </button>
    </div>

    <!-- Modal -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="isModalOpen" class="fixed inset-0 z-9999 flex items-end sm:items-center justify-center bg-black/40"
          @click.self="closeModal">
          <div role="dialog" aria-modal="true" aria-label="All categories"
            class="panel flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-gray-50 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 sm:max-w-md sm:rounded-2xl sm:border sm:border-neutral-200/70 sm:shadow-xl sm:shadow-black/10 dark:sm:border-white/10">
            <div class="px-4 pt-3 pb-3 sm:px-5 sm:pt-5" @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
              <div class="mx-auto mb-3 h-1 w-9 rounded-md bg-neutral-300 dark:bg-neutral-700 sm:hidden" />
              <div class="flex items-center justify-between gap-3">
                <h3 class="text-lg font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
                  All categories
                </h3>
                <button type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10"
                  aria-label="Close" @click="closeModal">
                  <X aria-hidden="true" :size="18" stroke-width="2" />
                </button>
              </div>
            </div>

            <label
              class="mx-4 sm:mx-5 flex items-center gap-2.5 rounded-md border border-neutral-200/80 bg-neutral-50 px-3.5 focus-within:border-neutral-300 focus-within:ring-2 focus-within:ring-green-600 dark:border-white/10 dark:bg-white/4">
              <Search aria-hidden="true" :size="16" class="shrink-0 text-neutral-400" stroke-width="2" />
              <input v-model="query" type="search" placeholder="Search categories" aria-label="Search categories"
                class="h-11 w-full bg-transparent text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-neutral-100 sm:text-sm" />
            </label>

            <div class="overflow-y-auto px-3 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div class="grid grid-cols-4 gap-y-6 gap-x-2">
                <button v-if="!query" type="button" class="cat" :class="{ 'cat-active': isAll }"
                  @click="selectFromModal('')">
                  <span class="icon">
                    <LayoutGrid aria-hidden="true" :size="28" stroke-width="1.5" class="text-green-500" />
                  </span>
                  <span class="label text-[16px]">All</span>
                </button>

                <button v-for="cat in results" :key="cat.id" type="button" class="cat"
                  :class="{ 'cat-active': selectedId === cat.id }" @click="selectFromModal(cat.id)">
                  <span class="icon">
                    <img v-if="cat.imageUrl" :src="getOptimizedCloudinaryImageUrl(cat.imageUrl, 96)" :alt="cat.name"
                      loading="lazy" fetchpriority="low" decoding="async"
                      class="h-11 w-11 object-contain" />
                    <span v-else
                      class="flex h-11 w-11 items-center justify-center text-[16px] font-semibold text-neutral-400">
                      {{ cat.name.charAt(0).toUpperCase() }}
                    </span>
                  </span>
                  <span class="label">{{ cat.name }}</span>
                </button>
              </div>

              <p v-if="query && !results.length" class="px-3 py-10 text-center text-sm text-neutral-500">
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
/* Cell: pure vertical stack, zero chrome */
.cat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 0.15rem;
  background: transparent;
  border: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.cat:active .icon {
  transform: scale(0.92);
}

/* Icon — no background, no border, no radius */
.icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  transition: transform 0.12s ease;
}

/* Label */
.label {
  max-width: 4.5rem;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: rgb(64 64 64);
  text-align: center;
  line-height: 1.25;
}

:global(.dark) .label {
  color: rgb(212 212 212);
}

/* Selected: only the text gets a soft accent */
.cat-active .label {
  font-weight: 600;
}

:global(.dark) .cat-active .label {
  color: rgb(52 211 153);
}

/* Sheet transition */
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
  transform: translateY(1.25rem);
}

@media (min-width: 640px) {

  .sheet-enter-from .panel,
  .sheet-leave-to .panel {
    transform: translateY(0.5rem) scale(0.98);
  }
}

@media (prefers-reduced-motion: reduce) {

  .sheet-enter-active .panel,
  .sheet-leave-active .panel {
    transition: none;
  }
}
</style>
