<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, ArrowLeft } from 'lucide-vue-next'
import type { Product, ProductFilterResponse } from '../types/ProductFilter.ts'
import { useProductStore } from '../stores/product.store.ts'

const route = useRoute()
const router = useRouter()
const productStore = useProductStore()

const productFilterResponse = ref<Product[]>([])
const isLoading = ref(false)
const hasSearched = ref(false)
const currentKeyword = ref((route.query.search as string) ?? '')

// ---------------------------------------------------------
// This page OWNS the actual API call. It reacts to route.query.search
// so it works whether the user navigated here from the header search,
// the mobile search modal, a shared link, or a page refresh.
// ---------------------------------------------------------
const runSearch = async (keyword: string) => {
  currentKeyword.value = keyword

  if (!keyword.trim()) {
    productFilterResponse.value = []
    hasSearched.value = false
    return
  }

  isLoading.value = true
  hasSearched.value = true

  try {
    // this is the actual API call — productStore.handleFilterProducts
    // -> filterProducts(search) -> GET /product/search?search=...
    const response = await productStore.handleFilterProducts(keyword) as ProductFilterResponse
    productFilterResponse.value = response?.content ?? []
  } catch (error) {
    console.error('Error filtering products:', error)
    productFilterResponse.value = []
  } finally {
    isLoading.value = false
  }
}

// Fire the API call as soon as this page mounts (covers direct nav / refresh)
onMounted(() => {
  runSearch((route.query.search as string) ?? '')
})

// Fire the API call again any time the search query in the URL changes
// (covers typing a new search while already on this page)
watch(
  () => route.query.search,
  (newSearch) => {
    runSearch((newSearch as string) ?? '')
  }
)

const goToProduct = (id: string) => {
  router.push({ path: `/product-detail/${id}` })
}

const goBack = () => {
  router.back()
}
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 md:px-0">
    <div class="flex items-center gap-3 mb-6">
      <button @click="goBack"
        class="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
        <ArrowLeft class="w-5 h-5" />
      </button>
      <div>
        <h1 class="text-lg font-semibold text-slate-800">
          លទ្ធផលស្វែងរក
        </h1>
        <p v-if="currentKeyword" class="text-sm text-slate-500">
          "{{ currentKeyword }}" — {{ productFilterResponse.length }} ផលិតផលរកឃើញ
        </p>
      </div>
    </div>

    <!-- Loading state -->
    <div v-if="isLoading" class="flex justify-center py-16">
      <span class="loading loading-spinner loading-lg text-[#14A44D]"></span>
    </div>

    <!-- Empty state: no keyword at all -->
    <div v-else-if="!hasSearched" class="flex flex-col items-center justify-center py-16 text-slate-400">
      <Search class="w-10 h-10 mb-3" />
      <p class="text-sm">សូមវាយបញ្ចូលពាក្យស្វែងរក</p>
    </div>

    <!-- Empty state: searched but no results -->
    <div v-else-if="!productFilterResponse.length" class="flex flex-col items-center justify-center py-16 text-slate-400">
      <Search class="w-10 h-10 mb-3" />
      <p class="text-sm">រកមិនឃើញផលិតផលដែលត្រូវនឹង "{{ currentKeyword }}" ទេ</p>
    </div>

    <!-- Results grid -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
      <div v-for="product in productFilterResponse" :key="product.id" @click="goToProduct(product.id)"
        class="cursor-pointer bg-white border border-slate-100 rounded-xl overflow-hidden hover:shadow-md transition-shadow">
        <div class="aspect-square bg-slate-50">
          <img :src="product.thumbnail" :alt="product.name" loading="lazy" class="w-full h-full object-cover" />
        </div>
        <div class="p-3">
          <p class="text-sm font-medium text-slate-800 truncate">{{ product.name }}</p>
          <p class="text-xs text-slate-400 truncate">{{ product.brandName }}</p>
          <div class="flex items-center justify-between mt-1">
            <span class="text-sm font-semibold text-[#14A44D]">
              ${{ product.discountPrice ?? product.salePrice }}
            </span>
            <span v-if="product.discountPrice" class="text-xs text-slate-400 line-through">
              ${{ product.salePrice }}
            </span>
          </div>
          <p class="text-xs mt-1" :class="product.availableStock > 0 ? 'text-slate-400' : 'text-red-400'">
            {{ product.availableStock > 0 ? `នៅសល់ ${product.availableStock}` : 'អស់ស្តុក' }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>