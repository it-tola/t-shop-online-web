<script setup lang="ts">
import { shallowRef, ref, computed, onMounted, onActivated, onBeforeUnmount, nextTick, watch } from 'vue'
import { ShoppingCart, Check, Heart, LayoutGrid, LogIn, RefreshCw, WifiOff, X } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { ProductResponse } from '../types/Product'
import { useCartStore } from '../stores/cartStore'
import { useAuthStore } from '../stores/auth.store'
import { retrievedProduct } from '../services/productService'
import type { AddFavouriteRequest } from '@/types/AddFavourite'
import * as AddFavouriteService from '../services/addFavouriteService'
import type { CategoryResponse } from '../types/category'
import * as CategoryService from '../services/categoryService'
import type { Category } from '../types/types'
import LoadingPage from '../utils/LoadingPage.vue'
import { getOptimizedCloudinaryImageUrl } from '../utils/cloudinaryImage'
import DeskTopCategoryBar from '@/utils/DeskTopCategoryBar.vue'
import MobileCategoryList from '../utils/MobileCategoryList.vue'

const props = defineProps<{ categories?: Category[] }>()
const router = useRouter()

defineOptions({ name: 'UserInventory' })
const cartStore = useCartStore()
const authStore = useAuthStore()

//  state
const addedToCart = ref<Set<string>>(new Set())
const wishlisted = ref<Set<string>>(new Set())
const productResponse = shallowRef<ProductResponse[]>([])
const categoryResponse = ref<CategoryResponse[]>([])
const userId = ref<string>('')
const isLoading = ref(true)
const isLoadingMore = ref(false)
const loadError = ref<string | null>(null)
const requiresSignIn = ref(false)

// Pagination & Infinite Scroll State
const currentPage = ref(0)
const pageSize = ref(12)
const hasNextPage = ref(true)
const sentinelRef = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
let isFetching = false
let lastFetchTime = 0

const selectedCategories = ref<string[]>([])
const priceMax = ref(1000)

// Auto-hide category rail on scroll down, show on scroll up (mobile)
const categoryListRef = ref<InstanceType<typeof MobileCategoryList> | null>(null)
const inventoryWrapperRef = ref<HTMLElement | null>(null)
const isCategoryHidden = ref(false)
let lastScrollTop = 0

function updateCategoryVisibility(current: number) {
    if (current > 60) {
        if (current > lastScrollTop + 8) {
            isCategoryHidden.value = true
        } else if (current < lastScrollTop - 12) {
            isCategoryHidden.value = false
        }
    } else {
        isCategoryHidden.value = false
    }
    lastScrollTop = Math.max(0, current)
}

function onScrollInventory(e: Event) {
    const el = (e.target as HTMLElement) || inventoryWrapperRef.value
    if (el) updateCategoryVisibility(el.scrollTop)
}

function onGlobalScroll() {
    updateCategoryVisibility(window.scrollY || document.documentElement.scrollTop || 0)
}

function openCategoryModal() {
    categoryListRef.value?.openModal()
}

async function notify(icon: 'success' | 'error', title: string) {
    const { default: Swal } = await import('sweetalert2')
    Swal.fire({ toast: true, position: 'top-end', icon, title, timer: 3000, showConfirmButton: false })
}

async function getCategory() {
    try {
        const response = await CategoryService.getCategory()
        categoryResponse.value = response.data
    } catch (err: any) {
        if (err?.status === 401) {
            if (!authStore.isLoggedIn && productResponse.value.length === 0) {
                requiresSignIn.value = true
            }
            return
        }
        loadError.value = err.message ?? 'Could not load categories.'
    }
}

async function loadProducts(reset = false) {
    if (reset) {
        currentPage.value = 0
        productResponse.value = []
        hasNextPage.value = true
        isFetching = false
    }

    const now = Date.now()
    // Prevent overlapping calls or rapid firing
    if (isFetching || (!reset && !hasNextPage.value) || (now - lastFetchTime < 600)) {
        return
    }

    isFetching = true
    lastFetchTime = now

    try {
        if (currentPage.value === 0) isLoading.value = true
        else isLoadingMore.value = true

        const response = await retrievedProduct(currentPage.value, pageSize.value)
        const content = response?.content || []

        // Fewer items than pageSize means we reached the end
        if (content.length === 0 || content.length < pageSize.value) {
            hasNextPage.value = false
        } else {
            hasNextPage.value = response.hasNext ?? false
        }

        // De-duplicate products by id before appending
        const existingIds = new Set(productResponse.value.map((p) => p.id))
        const newItems = content.filter((p) => !existingIds.has(p.id))
        if (newItems.length > 0) {
            productResponse.value = [...productResponse.value, ...newItems]
        } else if (content.length > 0) {
            hasNextPage.value = false
        }

        currentPage.value++
    } catch (err: any) {
        if (err?.status === 401) {
            requiresSignIn.value = true
            hasNextPage.value = false
            return
        }
        const rawMsg = typeof err?.message === 'string' ? err.message.trim() : ''
        const isTimeout =
            !rawMsg ||
            rawMsg === '[object Object]' ||
            err?.status === 0 ||
            err?.status === 408 ||
            err?.status === 502 ||
            err?.status === 503 ||
            err?.status === 504 ||
            /fetch|network|timeout|upstream|unavailable/i.test(rawMsg)
        loadError.value = isTimeout
            ? 'Connection timed out. Please try again in a moment.'
            : rawMsg
        hasNextPage.value = false
    } finally {
        isLoading.value = false
        isLoadingMore.value = false
        isFetching = false
    }
}

function setupObserver() {
    observer?.disconnect()
    observer = null

    if (typeof IntersectionObserver === 'undefined') return

    observer = new IntersectionObserver(
        (entries) => {
            const [entry] = entries
            if (entry && entry.isIntersecting && hasNextPage.value && !isFetching && !isLoading.value && !isLoadingMore.value) {
                loadProducts()
            }
        },
        { root: null, rootMargin: '200px 0px', threshold: 0.05 }
    )

    if (sentinelRef.value) observer.observe(sentinelRef.value)
}

watch(sentinelRef, (newEl) => {
    if (observer) {
        observer.disconnect()
        if (newEl && hasNextPage.value) observer.observe(newEl)
    }
})

watch(hasNextPage, (hasNext) => {
    if (!hasNext) observer?.disconnect()
})

function resolveUserId(): string {
    return authStore.userId || authStore.user?.id || (authStore.user as any)?.userId || ''
}

async function loadAll() {
    isLoading.value = true
    loadError.value = null
    requiresSignIn.value = false

    await Promise.allSettled([authStore.initAuth(), getCategory(), loadProducts(true)])

    userId.value = authStore.isLoggedIn ? resolveUserId() : ''
    isLoading.value = false

    await nextTick()
    setupObserver()
}

watch(
    () => authStore.isLoggedIn,
    (loggedIn) => {
        if (!loggedIn) {
            userId.value = ''
            return
        }
        const id = resolveUserId()
        if (id) userId.value = id
        if (productResponse.value.length === 0 || requiresSignIn.value) loadAll()
    }
)

onMounted(() => {
    loadAll()
    window.addEventListener('scroll', onGlobalScroll, { passive: true })
})

onActivated(() => {
    if (productResponse.value.length === 0) loadAll()
})

onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
    window.removeEventListener('scroll', onGlobalScroll)
})

const firstProductId = computed<string | null>(() => productResponse.value[0]?.id ?? null)
const filteredProducts = computed<ProductResponse[]>(() => {
    const categories = new Set(selectedCategories.value)
    const maxPrice = priceMax.value
    return productResponse.value.filter((product) =>
        product.salePrice != null &&
        (categories.size === 0 || categories.has(product.categoryId)) &&
        product.salePrice <= maxPrice
    )
})

function handleCategorySelect(id: string) {
    if (!id || id === 'all') {
        selectedCategories.value = []
    } else if (selectedCategories.value.length === 1 && selectedCategories.value[0] === id) {
        selectedCategories.value = []
    } else {
        selectedCategories.value = [id]
    }
}

function clearFilters() {
    selectedCategories.value = []
    priceMax.value = 1000
}

async function addToCart(id: string) {
    const currentUserId = userId.value || resolveUserId()
    if (!currentUserId) {
        notify('error', 'Please sign in to add items to your cart.')
        return
    }
    userId.value = currentUserId

    try {
        addedToCart.value.add(id)
        const response = await cartStore.addToCart(id, 1, currentUserId)
        notify('success', response?.message ?? 'Item added to cart successfully.')
        setTimeout(() => addedToCart.value.delete(id), 1500)
    } catch (err: any) {
        addedToCart.value.delete(id)
        notify('error', err.message ?? 'Could not add item to cart.')
    }
}

async function handleAddFavourite(id: string) {
    if (!userId.value) {
        notify('error', 'Please sign in to save favourites.')
        return
    }
    const isFav = wishlisted.value.has(id)
    if (isFav) wishlisted.value.delete(id)
    else wishlisted.value.add(id)

    try {
        const payload: AddFavouriteRequest = { userId: userId.value, productId: id }
        const response = await AddFavouriteService.addFavourite(payload)
        notify('success', response?.message ?? 'Item added to favourites successfully.')
    } catch (err: any) {
        if (isFav) wishlisted.value.add(id)
        else wishlisted.value.delete(id)
        notify('error', err.message ?? 'Could not update favourites.')
    }
}

function goToProductDetail(id: string) {
    router.push({ name: 'product-detail', params: { id } })
}
</script>

<template>
    <!-- Mobile: scrolls inside this box. Desktop (md+): the whole page scrolls -->
    <div ref="inventoryWrapperRef" @scroll.passive="onScrollInventory"
        class="mx-auto max-w-7xl lg:flex lg:gap-12 w-full h-full overflow-y-auto md:h-auto md:min-h-dvh md:overflow-visible px-1 py-2 no-scrollbar">
        <main class="flex-1 min-w-0">
            <div class="block md:hidden sticky top-0 z-20 bg-white/95 dark:bg-[#111318]/95 backdrop-blur-md pb-1 border-b border-stone-100 dark:border-white/5 transition-all duration-300 ease-in-out"
                :class="isCategoryHidden ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100 pointer-events-auto'">
                <MobileCategoryList ref="categoryListRef" :categories="categoryResponse"
                    :selectedId="selectedCategories.length === 1 ? selectedCategories[0] : ''"
                    @select="handleCategorySelect" />
            </div>

            <DeskTopCategoryBar :categories="categoryResponse"
                :selectedId="selectedCategories.length === 1 ? selectedCategories[0] : ''"
                @select="handleCategorySelect" />

            <transition name="toast">
                <div v-if="loadError" role="alert" aria-live="assertive"
                    class="fixed left-4 right-4 sm:left-auto sm:right-6 sm:w-full sm:max-w-md z-50 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md p-4 shadow-xl shadow-slate-900/10"
                    style="top: calc(max(env(safe-area-inset-top), 0px) + 76px);">
                    <div class="flex items-start gap-3.5">
                        <span
                            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-200/70">
                            <WifiOff :size="20" aria-hidden="true" />
                        </span>

                        <div class="flex-1 min-w-0">
                            <p class="text-base font-bold text-slate-900 leading-snug">
                                {{ loadError.toLowerCase().includes('timed out') ? 'Connection timed out' : 'Unable to load products' }}
                            </p>
                            <p class="mt-0.5 text-base text-slate-600 leading-relaxed wrap-break-words">
                                {{ loadError }}
                            </p>

                            <div class="mt-3 flex items-center gap-2.5">
                                <button type="button" :disabled="isLoading" @click="loadAll"
                                    class="inline-flex items-center justify-center gap-1.5 rounded-md bg-color hover-bg-color px-4 py-2 text-base font-semibold text-white transition-colors active:scale-95 disabled:opacity-60 cursor-pointer touch-manipulation">
                                    <RefreshCw :size="16" :class="isLoading && 'animate-spin'" aria-hidden="true" />
                                    <span>{{ isLoading ? 'Retrying…' : 'Retry' }}</span>
                                </button>

                                <button type="button" @click="loadError = null"
                                    class="rounded-md px-3 py-2 text-base font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer touch-manipulation">
                                    Dismiss
                                </button>
                            </div>
                        </div>

                        <button type="button" @click="loadError = null" aria-label="Dismiss error message"
                            class="-mr-1 -mt-1 shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer touch-manipulation">
                            <X :size="18" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </transition>

            <div v-if="isLoading" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
                <div v-for="n in 8" :key="n" class="animate-pulse rounded border border-gray-200 bg-white p-2">
                    <div class="aspect-4/3 w-full rounded bg-stone-200" />
                    <div class="mt-2 h-3 w-1/2 rounded bg-stone-200" />
                    <div class="mt-2 h-4 w-3/4 rounded bg-stone-200" />
                </div>
            </div>

            <div v-else-if="requiresSignIn && filteredProducts.length === 0"
                class="my-8 mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
                <div
                    class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600">
                    <LogIn aria-hidden="true" :size="24" />
                </div>
                <h3 class="text-lg font-semibold text-stone-900">Sign in to browse the catalog</h3>
                <p class="mt-2 text-base text-stone-600">
                    Sign in to view live skincare products, categories, prices, and your shopping cart.
                </p>
                <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button type="button" @click="router.push({ name: 'register', query: { redirect: '/inventory' } })"
                        class="inline-flex items-center gap-2 rounded-xl bg-green-500 px-5 py-2.5 text-base font-semibold text-white hover:bg-green-600 transition cursor-pointer">
                        <LogIn :size="18" aria-hidden="true" />
                        Sign In
                    </button>
                    <button type="button" @click="loadAll"
                        class="rounded-xl border border-stone-300 px-4 py-2.5 text-base font-medium text-stone-700 hover:bg-stone-50 transition cursor-pointer">
                        Refresh
                    </button>
                </div>
            </div>

            <p v-else-if="filteredProducts.length === 0" class="py-16 text-center text-sm text-stone-500">
                No products match your filters.
                <button type="button" class="underline text-blue-700" @click="clearFilters">Clear filters</button>
            </p>

            <div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pb-8 mt-4 no-scrollbar">
                <article v-for="p in filteredProducts" :key="p.id"
                    class="bg-gray-50 rounded-md p-2 border border-stone-200 text-base cursor-pointer group flex flex-col justify-between"
                    @click="goToProductDetail(p.id)">
                    <div class="space-y-1.5 grow">
                        <div class="relative aspect-4/3 w-full rounded overflow-hidden bg-stone-100">
                            <img :loading="p.id === firstProductId ? 'eager' : 'lazy'"
                                :src="getOptimizedCloudinaryImageUrl(p.thumbnail, 360)" :alt="p.name"
                                :fetchpriority="p.id === firstProductId ? 'high' : 'auto'"
                                :decoding="p.id === firstProductId ? 'sync' : 'async'" width="360" height="270"
                                class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                            <span
                                class="absolute top-1.5 left-1.5 text-white text-base font-semibold uppercase px-1.5 py-0.5 rounded-sm"
                                :class="p.availableStock <= 0 ? 'bg-stone-800' : 'bg-blue-800'">
                                {{ p.availableStock <= 0 ? 'Sold out' : 'Sale' }} </span>
                            <button type="button" @click.stop="handleAddFavourite(p.id)"
                                :aria-label="wishlisted.has(p.id) ? 'Remove from wishlist' : 'Add to wishlist'"
                                :aria-pressed="wishlisted.has(p.id)"
                                class="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white transition z-10">
                                <Heart :size="12" aria-hidden="true"
                                    :fill="wishlisted.has(p.id) ? 'currentColor' : 'none'" class="text-stone-900" />
                            </button>
                        </div>

                        <p class="text-base font-semibold tracking-wide text-stone-500 uppercase truncate">
                            {{ p.categoryName }}
                        </p>
                        <div class="flex items-start justify-between gap-2">
                            <p class="text-base font-semibold text-stone-900 truncate flex-1">{{ p.name }}</p>
                            <span class="font-bold text-blue-800 shrink-0">${{ p.salePrice }}</span>
                        </div>
                    </div>

                    <div class="mt-2">
                        <button v-if="p.isActive && p.availableStock > 0" type="button" @click.stop="addToCart(p.id)"
                            :disabled="addedToCart.has(p.id)"
                            class="w-full flex items-center justify-center gap-1 bg-green-500 text-white text-base font-semibold uppercase px-2 py-1.5 rounded hover:bg-green-700 hover:cursor-pointer transition-colors disabled:opacity-60">
                            <template v-if="addedToCart.has(p.id)">
                                <Check :size="12" aria-hidden="true" /> Added
                            </template>
                            <template v-else>
                                <ShoppingCart :size="12" aria-hidden="true" /> Add to cart
                            </template>
                        </button>
                        <button v-else type="button" disabled
                            class="w-full flex items-center justify-center gap-1 bg-stone-200 text-stone-400 text-base font-semibold uppercase px-2 py-1.5 rounded cursor-not-allowed">
                            Sold out
                        </button>
                    </div>
                </article>
            </div>

            <!-- Infinite scroll sentinel -->
            <div v-if="hasNextPage || isLoadingMore" ref="sentinelRef"
                class="w-full py-8 flex flex-col items-center justify-center">
                <div v-if="isLoadingMore" class="flex min-h-64 w-full items-center justify-center">
                    <LoadingPage class="size-10 text-primary" />
                </div>
            </div>
            <div v-else-if="filteredProducts.length > 0" class="text-xs text-stone-600 py-6 text-center font-medium">
                You've reached the end of the collection
            </div>
        </main>

        <!-- Floating categories button (mobile only) -->
        <Transition name="floating-cat-btn">
            <button v-if="isCategoryHidden" type="button" @click="openCategoryModal" aria-label="Open categories"
                class="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2.5 rounded-full bg-color hover-bg-color text-white font-semibold text-xs shadow-lg transition-colors active:scale-95 cursor-pointer">
                <LayoutGrid :size="15" aria-hidden="true" />
                <span>Categories</span>
                <span v-if="selectedCategories.length > 0" class="badge badge-xs bg-white text-color font-bold px-1.5">
                    {{ selectedCategories.length }}
                </span>
            </button>
        </Transition>
    </div>
</template>

<style scoped>
.floating-cat-btn-enter-active,
.floating-cat-btn-leave-active {
    transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

.floating-cat-btn-enter-from,
.floating-cat-btn-leave-to {
    opacity: 0;
    transform: translate(-50%, 20px) scale(0.9);
}

.toast-enter-active,
.toast-leave-active {
    transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
    opacity: 0;
    transform: translateY(-12px);
}
</style>