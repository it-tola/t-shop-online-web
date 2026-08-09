<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import type { AddToCartResponse } from './types/addToCart.ts'
import * as AddToCartService from "./services/addToCartService.js"
import { useRouter, useRoute } from 'vue-router'
import Logo from "../src/assets/LogoStore.png"
import SplashScreen from './utils/SplashScreen.vue'
import { Menu, X, ChartColumnIncreasing, ListCheck, Logs, Tag, LayoutGrid, Package, DollarSign, TrendingUp, Bell, Settings, User, Users, Search, ScanBarcode, RefreshCw, BadgePercent } from 'lucide-vue-next'
import UserDropdown from "./composables/UserDropDown.vue"
import type { UserStatus } from "@/types/UserDropDown.ts"
import { useAuthStore } from "./stores/auth.store.ts"
import { App as CapacitorApp } from "@capacitor/app"
import { Toast } from "@capacitor/toast"
import type { Product, ProductFilterResponse } from './types/ProductFilter.ts'
import { useProductStore } from './stores/product.store.ts'

const authSession = useAuthStore()
const route = useRoute()
const router = useRouter()
const isSidebarOpen = ref(false)
const productStore = useProductStore()
const openMenu = ref(null)
const addToCartResponse = ref<AddToCartResponse[]>([]);
 const count = ref(0)
const loading = ref(true)
const searchQuery = ref('')
let debounceTimer: ReturnType<typeof setTimeout>

const navigateToSearch = (search: string) => {
  const keyword = search.trim()
  if (!keyword) return
  router.push({ name: 'search-product', query: { search: keyword } })
}

const onSearchInput = () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    navigateToSearch(searchQuery.value)
  }, 300) // wait 300ms after user stops typing
}

const handleSearchSubmit = () => {
  clearTimeout(debounceTimer)
  navigateToSearch(searchQuery.value)
}

// ---------------------------------------------------------
// Pull-to-refresh state
// ---------------------------------------------------------
const mainEl = ref<HTMLElement | null>(null)
const pullDistance = ref(0)
const refreshing = ref(false)
const pulling = ref(false)
const threshold = 70 
const refreshKey = ref(0) 

let startY = 0

function onTouchStart(e: TouchEvent) {
  // Only start tracking a pull if we're already scrolled to the very top
  // and not already mid-refresh — otherwise this would hijack normal scrolling.
  if (mainEl.value && mainEl.value.scrollTop === 0 && !refreshing.value) {
    startY = e.touches[0].clientY
    pulling.value = true
  }
}

function onTouchMove(e: TouchEvent) {
  if (!pulling.value) return
  const delta = e.touches[0].clientY - startY
  if (delta > 0) {
    // Damped drag (0.5x) so it feels resistant like native iOS/Android pull-to-refresh
    pullDistance.value = Math.min(delta * 0.5, 100)
    // Prevent the page's native overscroll/bounce from fighting our custom pull.
    // IMPORTANT: this only works because the listener below is registered as
    // { passive: false }. A @touchmove="" binding in the template is passive
    // by default in Vue, which silently makes preventDefault() a no-op.
    if (pullDistance.value > 5 && e.cancelable) e.preventDefault()
  }
}

async function onTouchEnd() {
  if (!pulling.value) return
  pulling.value = false

  if (pullDistance.value > threshold) {
    refreshing.value = true
    pullDistance.value = threshold // hold the indicator in place while loading
    await refreshCurrentPage()
    refreshing.value = false
  }
  pullDistance.value = 0
}

async function refreshCurrentPage() {
  // Re-fetch shared layout data (cart badge, etc.)
  const userId = authSession.user?.id
  if (userId) {
    try {
      const response = await AddToCartService.retrievedData(userId)
      addToCartResponse.value = response.data
      count.value = response.data.length
    } catch (e) {
      console.warn('Cart refresh failed', e)
    }
  }
  refreshKey.value++

  await new Promise((r) => setTimeout(r, 300))
}

// ---------------------------------------------------------
// Splash screen on first load
// ---------------------------------------------------------
onMounted(() => {
  const hasLoaded = sessionStorage.getItem("app_loaded")
  if (!hasLoaded) {
    loading.value = true
    setTimeout(() => {
      loading.value = false
      sessionStorage.setItem("app_loaded", "true")
    }, 1500)
  } else {
    loading.value = false
  }
})

onMounted(() => {
  mainEl.value?.addEventListener('touchmove', onTouchMove, { passive: false })
})
onUnmounted(() => {
  mainEl.value?.removeEventListener('touchmove', onTouchMove)
})

// ---------------------------------------------------------
// Initial cart fetch
// ---------------------------------------------------------
onMounted(async () => {
  const userId = authSession.user?.id
  if (!userId) {
    console.warn("No userId yet — skipping cart fetch")
    return
  }
  const response = await AddToCartService.retrievedData(userId);
  addToCartResponse.value = response.data;
  count.value = response.data.length;
});

let lastBackPress = 0
let listener: any

onMounted(async () => {
  listener = await CapacitorApp.addListener("backButton", async () => {
    if (route.path !== "/") {
      router.back()
      return
    }

    const now = Date.now()

    if (now - lastBackPress < 2000) {
      await CapacitorApp.exitApp()
    } else {
      lastBackPress = now

      await Toast.show({
        text: "Press back again to exit",
        duration: "short",
      })
    }
  })
})

onUnmounted(async () => {
  await listener?.remove()
})

const toggleMenu = (label: any) => {
  openMenu.value =
    openMenu.value === label
      ? null
      : label
}

const navItems = [
  { icon: ChartColumnIncreasing, label: 'ការគ្រប់គ្រងទូទៅ', route: '/dashboard' },
  { icon: Users, label: 'ការគ្រប់គ្រងអ្នកប្រើប្រាស់', route: '/control-user' },
  { icon: User, label: 'ការគ្រប់គ្រងអ្នកផ្គត់ផ្គង់', route: '/suppliers' },
  { icon: Tag, label: 'ការគ្រប់គ្រងក្រុមហ៊ុន', route: '/brands' },

  {
    icon: Package,
    label: 'ការគ្រប់គ្រងផលិតផល',
    children: [
      {
        label: 'ការគ្រប់គ្រងប្រភេទផលិតផល',
        route: '/categories'
      },
      {
        label: 'ការបង្កើតពណ័ផលិតផល',
        route: '/colours'
      },
      {
        label: 'ការគ្រប់គ្រងផលិតផល',
        route: '/products/create'
      },
      {
        label: 'ការនាំចូលផលិតផល',
        route: '/products/import'
      },
      {
        label: 'ការដាក់រូបភាពផលិតផល',
        route: '/product-images'
      }
    ]
  },

  { icon: ScanBarcode, label: 'ការស្កេនបាកូដនាំចូលផលិតផល', route: '/scan-barcode' },
    { icon: BadgePercent, label: 'ការលក់រហ័ស', route: '/scan-barcode' },
  { icon: LayoutGrid, label: 'ការបញ្ជាទិញពីអតិថិជន', route: '/report-order-prodcut' },
  { icon: DollarSign, label: 'ការទូទាត់ប្រាក់', route: '/pricing' },
  { icon: TrendingUp, label: 'ការរាយការណ៍', route: '/reports' },
  { icon: Logs, label: 'រដ្ឋបាលប្រព័ន្ធ', route: '/audit' }

]
const status = ref<UserStatus>("online")

function handleStatusChange(newStatus: string) {
  status.value = newStatus as UserStatus
}
</script>

<template>
  <SplashScreen v-if="loading" />
  <div v-else-if="route.meta.hideLayout" class="flex h-screen font-sans overflow-hidden">
    <router-view />
  </div>

  <div v-else class="flex h-screen font-sans overflow-hidden no-scrollbar">
    <div v-if="isSidebarOpen" @click="isSidebarOpen = false"
      class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"></div>

    <aside
      class="fixed inset-y-0 left-0 z-50 w-60 bg-[#14A44D] text-success-content flex flex-col shrink-0 transition-transform duration-300 md:static md:translate-x-0"
      :class="isSidebarOpen ? 'translate-x-0' : '-translate-x-full'">
      <div class="px-2 py-2 flex items-center justify-between">
        <router-link to="/dashboard" class="flex items-center gap-3 px-4 py-2 border-white/10 hover:cursor-pointer">
          <div class="w-12 h-12 shrink-0 rounded-full overflow-hidden object-cover">
            <img loading="lazy" :src="Logo" alt="Logo Store" style="width: 50px; height: 50px; object-fit: cover;">
          </div>
          <div class="overflow-hidden transition-all duration-300">
            <h3 class="text-md truncate font-bold leading-tight animated-heading">
              ធីអិលខេប៊ីយូធីស្ទ័រ
            </h3>
            <h3 class="text-sm truncate text-neutral-50 font-bold leading-tight">TLK Beauty Store</h3>
          </div>
        </router-link>
        <button @click="isSidebarOpen = false"
          class="md:hidden p-1 text-neutral-50 hover:text-neutral-50 rounded-lg hover:bg-success/80 focus:outline-none transition-colors">
          <X class="w-5 h-5" />
        </button>
      </div>

      <nav class="flex-1 py-4 px-3 space-y-1 mt-2">
        <template v-for="item in navItems" :key="item.label">
          <!-- Normal menu -->
          <router-link v-if="!item.children" :to="item.route"
            class="flex items-center gap-3 px-3 py-2 rounded-xl text-base transition" :class="route.path === item.route
              ? 'bg-gray-50 text-[#14A44D] font-medium'
              : 'text-neutral-50 hover:bg-[#0f8a3f] hover:text-neutral-50'">
            <component :is="item.icon" class="w-4 h-4 shrink-0" />

            <span class="truncate">
              {{ item.label }}
            </span>
          </router-link>
          <!-- Parent menu -->
          <div v-else>
            <button @click="toggleMenu(item.label)"
              class="w-full flex items-center justify-between px-3 py-2 rounded-xl text-base text-neutral-50 transition">
              <span class="flex items-center gap-3">
                <component :is="item.icon" class="w-4 h-4 text-neutral-50" />
                {{ item.label }}
              </span>
              <svg class="w-4 h-4 transition-transform duration-200" :class="openMenu === item.label ? 'rotate-90' : ''"
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 -translate-y-1"
              enter-to-class="opacity-100 translate-y-0" leave-active-class="transition duration-150"
              leave-from-class="opacity-100" leave-to-class="opacity-0">
              <div v-if="openMenu === item.label" class="ml-6 mt-1 space-y-1 border-l border-slate-200 pl-3">
                <router-link v-for="child in item.children" :key="child.route" :to="child.route"
                  class="block px-3 py-2 rounded-lg text-sm transition truncate" :class="route.path === child.route
                    ? 'bg-gray-50 text-green-600 font-medium'
                    : 'text-white hover:bg-[#0f8a3f] hover:text-white'">
                  {{ child.label }}
                </router-link>
              </div>
            </Transition>
          </div>
        </template>
      </nav>
    </aside>

    <div class="flex-1 flex flex-col overflow-hidden no-scrollbar">

      <header class="bg-white px-4 md:px-6 py-3 flex items-center gap-4 shrink-0">
        <button @click="isSidebarOpen = true"
          class="md:hidden p-1.5 -ml-2 text-slate-500 hover:text-teal-600 hover:bg-slate-50 rounded-lg focus:outline-none transition-colors">
          <Menu class="w-5 h-5" />
        </button>

        <!-- Desktop / tablet search: form + submit handles Enter reliably
             (mobile WebView keyboards often don't fire keydown.enter) -->
        <div class="flex-1 hidden md:block">
          <form @submit.prevent="handleSearchSubmit" class="relative w-72 max-w-full">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input v-model="searchQuery" type="search" enterkeyhint="search" placeholder="ស្វែងរកផលិតផល..."
              @input="onSearchInput"
              class="w-full pl-10 pr-10 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" />
            <button type="submit" aria-label="Search"
              class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-teal-600 transition-colors">
              <Search class="w-4 h-4" />
            </button>
          </form>
        </div>

        <!-- Mobile Search Icon -->
        <div class="flex-1 flex justify-end">
          <button class="md:hidden text-slate-400 hover:text-slate-600 transition-colors"
            onclick="my_modal_4.showModal()">
            <Search class="w-5 h-5" />
          </button>
        </div>
        <button class="relative text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
          <Bell class="w-5 h-5" />
          <span class="absolute -top-0.5 -right-1 w-2 h-2 bg-teal-500 rounded-full"></span>
        </button>
        <button class="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
          <Settings class="w-5 h-5" />
        </button>
        <UserDropdown :user="{
          name: 'Ayman Echakar',
          username: '@aymanch-03',
          avatar: Logo,
          status,
        }" :selected-status="status" promo-discount="20% off" @status-change="handleStatusChange" />
      </header>

      <main ref="mainEl"
        class="relative flex-1 overflow-y-auto px-0 md:px-4 lg:px-0 py-6 space-y-6 animate-fade-in no-scrollbar"
        @touchstart="onTouchStart" @touchend="onTouchEnd">
        <div
          class="absolute left-0 right-0 top-0 flex justify-center items-center transition-transform pointer-events-none z-10"
          :style="{ transform: `translateY(${pullDistance - 40}px)` }">
          <RefreshCw class="w-5 h-5 text-[#14A44D]" :class="refreshing ? 'animate-spin' : ''"
            :style="{ transform: refreshing ? '' : `rotate(${pullDistance * 3}deg)` }" />
        </div>

        <div :style="{ transform: `translateY(${pullDistance}px)` }" class="transition-transform">
          <router-view :key="refreshKey"></router-view>
        </div>
      </main>
    </div>
  </div>
  <dialog id="my_modal_4" class="modal modal-top sm:modal-middle">
    <div class="modal-box w-full md:w-2xl relative">
      <form @submit.prevent="handleSearchSubmit">
        <div class="relative w-full">
          <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input v-model="searchQuery" type="search" enterkeyhint="search" placeholder="ស្វែងរកផលិតផល..."
            class="w-full pl-10 pr-16 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-500"
            @input="onSearchInput" />
          <button type="submit" aria-label="Search"
            class="btn btn-sm btn-circle btn-ghost absolute right-10 top-1/2 -translate-y-1/2">
            <Search class="w-4 h-4" />
          </button>
          <button type="button" formmethod="dialog" aria-label="Close"
            class="btn btn-sm btn-circle btn-ghost absolute right-0 top-1/2 -translate-y-1/2"
            onclick="my_modal_4.close()">✕</button>
        </div>
      </form>
    </div>
  </dialog>
</template>

<style scoped>
@keyframes rainbow-cycle {
  0% {
    color: #ff4e4e;
  }

  16% {
    color: #ff9f1c;
  }

  33% {
    color: #f9f871;
  }

  50% {
    color: #2ec4b6;
  }

  66% {
    color: #4361ee;
  }

  83% {
    color: #c77dff;
  }

  100% {
    color: #ff4e4e;
  }
}

.animated-heading {
  animation: rainbow-cycle 3s linear normal infinite;
}
</style>