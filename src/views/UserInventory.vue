<script setup lang="ts">
import { shallowRef, ref, computed, onMounted, onActivated, onBeforeUnmount, nextTick, watch } from 'vue'
import { ShoppingCart, Check, Heart, X, LayoutGrid, LogIn } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { ProductResponse } from '../types/Product'
import CategoryList from '../utils/CategoryList.vue'
import HeroBanner from '../utils/HeroBanner.vue'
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

const props = defineProps<{ categories?: Category[] }>()
const router = useRouter()

defineOptions({ name: 'UserInventory' })
const cartStore = useCartStore()
const authStore = useAuthStore()

// --- state -----------------------------------------------------------
const addedToCart = ref<Set<string>>(new Set())
const wishlisted = ref<Set<string>>(new Set())
const productResponse = shallowRef<ProductResponse[]>([])
const categoryResponse = ref<CategoryResponse[]>([])
const userId = ref<string>('')
const isLoading = ref(true)
const isLoadingMore = ref(false)
const loadError = ref<string | null>(null)
const requiresSignIn = ref(false)
const filtersOpen = ref(false)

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
const colorPalette = [
    { name: 'Black', hex: '#1a1a1a' },
    { name: 'Charcoal', hex: '#6b6b6b' },
    { name: 'Ivory', hex: '#f4f1ea' },
    { name: 'Navy', hex: '#2c4a7c' },
    { name: 'Tan', hex: '#a9794f' },
]

const selectedColor = ref<string | null>(null)

// Auto-hide category rail on scroll down, show on scroll up
const categoryListRef = ref<InstanceType<typeof CategoryList> | null>(null)
const inventoryWrapperRef = ref<HTMLElement | null>(null)
const isCategoryHidden = ref(false)
let lastScrollTop = 0

function onScrollInventory(e: Event) {
    const el = (e.target as HTMLElement) || inventoryWrapperRef.value
    if (!el) return
    const current = el.scrollTop

    if (current > 60) {
        if (current > lastScrollTop + 8) {
            // Scrolling down -> hide category bar
            isCategoryHidden.value = true
        } else if (current < lastScrollTop - 12) {
            // Scrolling up -> show category bar
            isCategoryHidden.value = false
        }
    } else {
        isCategoryHidden.value = false
    }
    lastScrollTop = Math.max(0, current)
}

function onGlobalScroll() {
    const current = window.scrollY || document.documentElement.scrollTop || 0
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

function openCategoryModal() {
    categoryListRef.value?.openModal()
}

async function notify(icon: 'success' | 'error', title: string) {
    const { default: Swal } = await import('sweetalert2')
    Swal.fire({
        toast: true,
        position: 'top-end',
        icon,
        title,
        timer: 3000,
        showConfirmButton: false,
    })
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
        if (currentPage.value === 0) {
            isLoading.value = true
        } else {
            isLoadingMore.value = true
        }

        const response = await retrievedProduct(currentPage.value, pageSize.value)
        const pageData = response
        const content = pageData?.content || []

        // If no content or fewer items than pageSize returned, we reached the end
        if (content.length === 0 || content.length < pageSize.value) {
            hasNextPage.value = false
        } else {
            hasNextPage.value = pageData.hasNext ?? false
        }

        // De-duplicate products by id before appending
        const existingIds = new Set(productResponse.value.map((p) => p.id))
        const newItems = content.filter((p) => !existingIds.has(p.id))
        if (newItems.length > 0) {
            productResponse.value = [...productResponse.value, ...newItems]
        } else if (content.length > 0) {
            // Received items were all already present -> stop pagination to prevent infinite loops
            hasNextPage.value = false
        }

        currentPage.value++
    } catch (err: any) {
        if (err?.status === 401) {
            requiresSignIn.value = true
            hasNextPage.value = false
            return
        }
        loadError.value = err.message ?? 'Could not load products.'
        hasNextPage.value = false
    } finally {
        isLoading.value = false
        isLoadingMore.value = false
        isFetching = false
    }
}

function setupObserver() {
    if (observer) {
        observer.disconnect()
        observer = null
    }

    if (typeof IntersectionObserver === 'undefined') return

    observer = new IntersectionObserver(
        (entries) => {
            const [entry] = entries
            if (entry && entry.isIntersecting && hasNextPage.value && !isFetching && !isLoading.value && !isLoadingMore.value) {
                loadProducts()
            }
        },
        {
            root: null,
            rootMargin: '200px 0px',
            threshold: 0.05
        }
    )

    if (sentinelRef.value) {
        observer.observe(sentinelRef.value)
    }
}

watch(sentinelRef, (newEl) => {
    if (observer) {
        observer.disconnect()
        if (newEl && hasNextPage.value) observer.observe(newEl)
    }
})

watch(hasNextPage, (hasNext) => {
    if (!hasNext && observer) {
        observer.disconnect()
    }
})

async function loadAll() {
    isLoading.value = true
    loadError.value = null
    requiresSignIn.value = false

    await Promise.allSettled([
        authStore.initAuth(),
        getCategory(),
        loadProducts(true),
    ])

    const resolvedUserId = authStore.userId || authStore.user?.id || (authStore.user as any)?.userId || ''
    if (authStore.isLoggedIn && resolvedUserId) {
        userId.value = resolvedUserId
    } else {
        userId.value = ''
    }
    isLoading.value = false

    await nextTick()
    setupObserver()
}

watch(
    () => authStore.isLoggedIn,
    async (loggedIn) => {
        if (loggedIn) {
            const resolvedUserId = authStore.userId || authStore.user?.id || (authStore.user as any)?.userId || ''
            if (resolvedUserId) {
                userId.value = resolvedUserId
            }
            if (productResponse.value.length === 0 || requiresSignIn.value) {
                loadAll()
            }
        } else {
            userId.value = ''
        }
    }
)

onMounted(() => {
    loadAll()
    window.addEventListener('scroll', onGlobalScroll, { passive: true })
})

onActivated(() => {
    if (productResponse.value.length === 0) {
        loadAll()
    }
})

onBeforeUnmount(() => {
    if (observer) {
        observer.disconnect()
        observer = null
    }
    window.removeEventListener('scroll', onGlobalScroll)
})

const firstProductId = computed<string | null>(() => productResponse.value[0]?.id ?? null)
const filteredProducts = computed<ProductResponse[]>(() => {
    const categories = new Set(selectedCategories.value)
    const maxPrice = priceMax.value
    return productResponse.value.filter((product) =>
        product.salePrice != null &&
        (categories.size === 0 || categories.has(product.categoryId)) &&
        (product.salePrice ?? 0) <= maxPrice
    )
})

function toggleCategory(id: string) {
    const idx = selectedCategories.value.indexOf(id)
    if (idx === -1) selectedCategories.value.push(id)
    else selectedCategories.value.splice(idx, 1)
}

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
    selectedColor.value = null
}

async function addToCart(id: string) {
    const currentUserId = userId.value || authStore.userId || authStore.user?.id || (authStore.user as any)?.userId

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
    <!-- Main wrapper -->
    <div ref="inventoryWrapperRef" @scroll.passive="onScrollInventory"
        class="mx-auto max-w-7xl lg:flex lg:gap-12 w-full h-full overflow-y-auto px-1 py-2 no-scrollbar">
        <!-- Sidebar Filter Deck Wrapper -->
        <aside class="w-full lg:w-64 shrink-0 space-y-8" :class="filtersOpen
            ? 'fixed inset-0 z-100 overflow-y-auto p-6 flex flex-col justify-between bg-white'
            : 'hidden lg:block'">
            <div class="space-y-8">
                <div class="flex items-center justify-between lg:hidden border-b border-stone-100 pb-4">
                    <h2 class="text-sm font-bold uppercase tracking-widest text-stone-800">Filters</h2>
                    <button type="button" aria-label="Close filters" @click="filtersOpen = false"
                        class="p-1 rounded-full hover:bg-stone-100">
                        <X :size="20" aria-hidden="true" />
                    </button>
                </div>

                <div>
                    <h3 class="text-xs font-semibold tracking-widest text-stone-500 uppercase mb-4">Categories</h3>
                    <ul class="space-y-3">
                        <li v-for="cat in categoryResponse" :key="cat.id" class="flex items-center gap-3">
                            <input aria-label="Category" :id="`cat-${cat.id}`" type="checkbox"
                                class="h-4 w-4 rounded-sm border-stone-300 text-blue-700 focus:ring-blue-700"
                                :checked="selectedCategories.includes(cat.id)" @change="toggleCategory(cat.id)" />
                            <label :for="`cat-${cat.id}`" class="text-sm text-stone-700 cursor-pointer select-none">{{
                                cat.name }}</label>
                        </li>
                    </ul>
                </div>

                <div>
                    <h3 class="text-xs font-semibold tracking-widest text-stone-500 uppercase mb-4">Price range</h3>
                    <input aria-label="Price Range" type="range" min="0" max="1000" step="10" v-model.number="priceMax"
                        class="w-full accent-blue-700" />
                    <div class="flex justify-between text-xs text-stone-500 mt-2">
                        <span>$0</span>
                        <span>${{ priceMax >= 1000 ? '1,000+' : priceMax }}</span>
                    </div>
                </div>

                <div>
                    <h3 class="text-xs font-semibold tracking-widest text-stone-500 uppercase mb-4">Color palette</h3>
                    <div class="flex flex-wrap gap-3">
                        <button v-for="c in colorPalette" :key="c.name" type="button" :aria-label="c.name"
                            :aria-pressed="selectedColor === c.name"
                            @click="selectedColor = selectedColor === c.name ? null : c.name"
                            class="h-7 w-7 rounded-full border-2 transition"
                            :class="selectedColor === c.name ? 'border-blue-700 scale-110' : 'border-transparent'"
                            :style="{ backgroundColor: c.hex }" />
                    </div>
                </div>
            </div>

            <div class="space-y-3 pt-6 lg:pt-0">
                <button type="button" @click="clearFilters" aria-label="clear filter"
                    class="w-full border border-stone-300 text-sm font-medium py-2.5 rounded-md hover:bg-stone-50 transition">
                    Clear filters
                </button>
            </div>
        </aside>

        <!-- Products Main Feed Container -->
        <main class="flex-1 min-w-0">
            <div class="sticky top-0 z-20 bg-white/95 dark:bg-[#111318]/95 backdrop-blur-md pb-1 border-b border-stone-100 dark:border-white/5 transition-all duration-300 ease-in-out"
                :class="isCategoryHidden ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100 pointer-events-auto'">
                <CategoryList ref="categoryListRef" :categories="categoryResponse"
                    :selectedId="selectedCategories.length === 1 ? selectedCategories[0] : ''"
                    @select="handleCategorySelect" />
            </div>

            <transition name="toast">
                <div v-if="loadError"
                    class="fixed inset-x-3 z-50 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 mt-15 shadow-lg"
                    style="top: max(env(safe-area-inset-top), 12px);" role="alert">
                    <svg class="mt-0.5 h-5 w-5 shrink-0 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd"
                            d="M18 10A8 8 0 11 2 10a8 8 0 0116 0zm-7-4a1 1 0 10-2 0v4a1 1 0 002 0V6zm-1 8a1.25 1.25 0 100-2.5A1.25 1.25 0 0010 14z"
                            clip-rule="evenodd" />
                    </svg>

                    <div class="flex-1 min-w-0">
                        <p class="text-sm font-medium text-red-800 leading-snug">{{ loadError }}</p>
                        <button type="button" aria-label="load all" class="mt-1 text-sm font-semibold text-red-700 active:text-red-900"
                            @click="loadAll">
                            Tap to retry
                        </button>
                    </div>

                    <button type="button" class="-mr-1 -mt-1 p-2 text-red-400 active:text-red-600"
                        @click="loadError = null" aria-label="Dismiss">
                        <svg aria-hidden="true" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path
                                d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                        </svg>
                    </button>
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
                <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600">
                    <LogIn aria-hidden="true" :size="24" />
                </div>
                <h3 class="text-lg font-semibold text-stone-900">Sign in to browse the catalog</h3>
                <p class="mt-2 text-base text-stone-600">
                    Sign in to view live skincare products, categories, prices, and your shopping cart.
                </p>
                <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button type="button" aria-label="loogin" @click="router.push({ name: 'register', query: { redirect: '/inventory' } })"
                        class="inline-flex items-center gap-2 rounded-xl bg-green-500 px-5 py-2.5 text-base font-semibold text-white hover:bg-green-600 transition cursor-pointer">
                        <LogIn :size="18" aria-hidden="true" />
                        Sign In
                    </button>
                    <button type="button" @click="loadAll" aria-label="refresh"
                        class="rounded-xl border border-stone-300 px-4 py-2.5 text-base font-medium text-stone-700 hover:bg-stone-50 transition cursor-pointer">
                        Refresh
                    </button>
                </div>
            </div>

            <p v-else-if="filteredProducts.length === 0" class="py-16 text-center text-sm text-stone-500">
                No products match your filters. <button type="button" class="underline text-blue-700" aria-label="clear flter"
                    @click="clearFilters">Clear filters</button>
            </p>

            <div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pb-8 mt-4 no-scrollbar">
                <article v-for="p in filteredProducts" :key="p.id"
                    class="bg-gray-50 rounded-md p-2 border border-stone-200 text-[14px] cursor-pointer group flex flex-col justify-between"
                    @click="goToProductDetail(p.id)">
                    <div class="flex flex-col h-full justify-between">
                        <div class="space-y-1.5 grow">
                            <div class="relative aspect-4/3 w-full rounded overflow-hidden bg-stone-100 no-scrollbar">
                                <img :loading="p.id === firstProductId ? 'eager' : 'lazy'"
                                    :src="getOptimizedCloudinaryImageUrl(p.thumbnail, 360)" :alt="p.name"
                                    :fetchpriority="p.id === firstProductId ? 'high' : 'auto'"
                                    :decoding="p.id === firstProductId ? 'sync' : 'async'" width="360" height="270"
                                    class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                                <span v-if="p.availableStock <= 0"
                                    class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
                                    Sold out
                                </span>
                                <span v-else
                                    class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">
                                    Sale
                                </span>

                                <button type="button" @click.stop="handleAddFavourite(p.id)"
                                    :aria-label="wishlisted.has(p.id) ? 'Remove from wishlist' : 'Add to wishlist'"
                                    :aria-pressed="wishlisted.has(p.id)"
                                    class="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white transition z-10">
                                    <Heart :size="12" aria-hidden="true" :fill="wishlisted.has(p.id) ? 'currentColor' : 'none'"
                                        class="text-stone-900" />
                                </button>
                            </div>

                            <p class="text-[14px] font-semibold tracking-wide text-stone-500 uppercase truncate">{{
                                p.categoryName }}</p>
                            <div class="flex items-start justify-between gap-2">
                                <p class="text-[14px] font-semibold text-stone-900 truncate flex-1">{{ p.name }}</p>
                                <span class="font-bold text-blue-800 shrink-0">${{ p.salePrice }}</span>
                            </div>
                        </div>

                        <div class="mt-2">
                            <button aria-label="add to cart" v-if="p.isActive && p.availableStock > 0" type="button"
                                @click.stop="addToCart(p.id)"
                                class="w-full flex items-center justify-center gap-1 bg-green-500 text-white text-[14px] font-semibold uppercase px-2 py-1.5 rounded hover:bg-green-700 hover:cursor-pointer transition-colors disabled:opacity-60"
                                :disabled="addedToCart.has(p.id)">
                                <template v-if="addedToCart.has(p.id)">
                                    <Check :size="12" aria-hidden="true" /> Added
                                </template>
                                <template v-else>
                                    <ShoppingCart :size="12" aria-hidden="true"/> Add to cart
                                </template>
                            </button>
                            <button v-else type="button" disabled aria-label="sold out"
                                class="w-full flex items-center justify-center gap-1 bg-stone-200 text-stone-400 text-[10px] font-semibold uppercase px-2 py-1.5 rounded cursor-not-allowed">
                                Sold out
                            </button>
                        </div>
                    </div>
                </article>
            </div>

            <!-- True Zero-Action Infinite Scroll Sentinel -->
            <div v-if="hasNextPage || isLoadingMore" ref="sentinelRef"
                class="w-full py-8 flex flex-col items-center justify-center">
                <div v-if="isLoadingMore" class="flex items-center gap-2 text-stone-500 text-xs font-medium">
                    <!-- <span class="loading loading-spinner loading-sm text-[#14A44D]"></span>
                    <span>Loading more products...</span> -->
                    <div class="flex min-h-64 w-full items-center justify-center">
                        <LoadingPage class="size-10 text-primary" />
                    </div>
                </div>
            </div>
            <div v-else-if="!hasNextPage && filteredProducts.length > 0"
                class="text-xs text-stone-600 py-6 text-center font-medium">
                <span> You've reached the end of the collection</span>
                <!-- <LoadingPage/> -->

            </div>
        </main>

        <!-- Floating Categories Pill (Shows when category bar is hidden on scroll down) -->
        <Transition name="floating-cat-btn">
            <button v-if="isCategoryHidden" type="button" @click="openCategoryModal" aria-label="Open categories"
                class="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2.5 rounded-full bg-color hover:bg-green-600 text-white font-bold text-xs shadow-xl shadow-black/20 backdrop-blur-md transition-all active:scale-95 cursor-pointer border border-white/20"
                title="Open categories">
                <LayoutGrid :size="15" aria-hidden="true"/>
                <span>Categories</span>
                <span v-if="selectedCategories.length > 0"
                    class="badge badge-xs bg-white text-green-500 font-extrabold px-1.5">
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

.floating-cat-btn-enter-to,
.floating-cat-btn-leave-from {
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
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
