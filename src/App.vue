<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import type { AddToCartResponse } from './types/addToCart.ts'
import * as AddToCartService from "./services/addToCartService.js"
import { useRouter, useRoute } from 'vue-router'
import Logo from "../src/assets/LogoStore.png"
import SplashScreen from './utils/SplashScreen.vue'
import { Menu, X, ChartColumnIncreasing, Logs, Tag, LayoutGrid, Package, DollarSign, TrendingUp, Bell, Settings, User, Users, Search, ScanBarcode, RefreshCw, BadgePercent, ChevronsLeft, ChevronsRight, MessageSquare } from 'lucide-vue-next'
import UserDropdown from "./composables/UserDropDown.vue"
import type { UserStatus } from "@/types/UserDropDown.ts"
import { useAuthStore } from "./stores/auth.store.ts"
import { App as CapacitorApp } from "@capacitor/app"
import { Toast } from "@capacitor/toast"
import type { Product, ProductFilterResponse } from './types/ProductFilter.ts'
import type { NavItem } from './types/types.ts'
import { useProductStore } from './stores/product.store.ts'
import NavSkeleton from './utils/NavSkeleton.vue'
import { orderNotificationService } from './services/orderNotificationService'
import { registerPush } from './composables/usePushNotifications'

function toggleDesktopCollapse() {
  isDesktopCollapsed.value = !isDesktopCollapsed.value
}

const authSession = useAuthStore()
const route = useRoute()
const router = useRouter()
const isSidebarOpen = ref(false)
const productStore = useProductStore()
const openMenu = ref(null)
const addToCartResponse = ref<AddToCartResponse[]>([]);
const count = ref(0)
const navReady = ref(false)
const loading = ref(true)
const searchQuery = ref('')
const adminSearchModal = ref<HTMLDialogElement | null>(null)
let debounceTimer: ReturnType<typeof setTimeout>
const mql = window.matchMedia('(min-width: 768px)')
const isMdUp = ref(mql.matches)
const onMqChange = (e: MediaQueryListEvent) => { isMdUp.value = e.matches }
const openAdminSearch = () => {
  adminSearchModal.value?.showModal()
}

onMounted(() => {
  orderNotificationService.init()
  registerPush(router).catch((e) => {
    console.warn('Push registration error caught:', e)
  })
  setTimeout(() => { navReady.value = true }, 500)
})
const isNavLoading = computed(() => !authSession.user || !navReady.value)
onMounted(() => mql.addEventListener('change', onMqChange))
onUnmounted(() => mql.removeEventListener('change', onMqChange))
const isDesktopCollapsed = ref(false)
const isCollapsed = computed(() => isMdUp.value && isDesktopCollapsed.value)
const closeAdminSearch = () => {
  adminSearchModal.value?.close()
}

const navigateToSearch = (search: string) => {
  const keyword = search.trim()
  if (!keyword) return
  closeAdminSearch()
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

const mainEl = ref<HTMLElement | null>(null)
const pullDistance = ref(0)
const refreshing = ref(false)
const pulling = ref(false)
const threshold = 70
const refreshKey = ref(0)

let startY = 0

function onTouchStart(e: TouchEvent) {
  if (mainEl.value && mainEl.value.scrollTop === 0 && !refreshing.value) {
    startY = e.touches[0].clientY
    pulling.value = true
  }
}

function onTouchMove(e: TouchEvent) {
  if (!pulling.value) return
  const delta = e.touches[0].clientY - startY
  if (delta > 0) {
    pullDistance.value = Math.min(delta * 0.5, 100)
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

onMounted(() => {
  const hasLoaded = localStorage.getItem("app_loaded")
  if (!hasLoaded) {
    loading.value = true
    setTimeout(() => {
      loading.value = false
      localStorage.setItem("app_loaded", "true")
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



const navItems: NavItem[] = [
  { icon: ChartColumnIncreasing, label: 'ការគ្រប់គ្រងទូទៅ', route: '/dashboard' },
  { icon: Users, label: 'ការគ្រប់គ្រងអ្នកប្រើប្រាស់', route: '/control-user' },
  { icon: User, label: 'ការគ្រប់គ្រងអ្នកផ្គត់ផ្គង់', route: '/suppliers' },
  { icon: Tag, label: 'ការគ្រប់គ្រងក្រុមហ៊ុន', route: '/brands' },

  {
    icon: Package,
    label: 'ការគ្រប់គ្រងផលិតផល',
    children: [
      { label: 'ការគ្រប់គ្រងប្រភេទផលិតផល', route: '/categories' },
      { label: 'ការបង្កើតពណ័ផលិតផល', route: '/colours' },
      { label: 'ការគ្រប់គ្រងផលិតផល', route: '/products/create' },
      { label: 'ការនាំចូលផលិតផល', route: '/products/import' },
      { label: 'ការដាក់រូបភាពផលិតផល', route: '/product-images' }
    ]
  },
  { icon: ScanBarcode, label: 'ការស្កេនបាកូដនាំចូលផលិតផល', route: '/scan-barcode' },
  { icon: BadgePercent, label: 'ការលក់រហ័ស', route: '/sales', roles: ['ROLE_SALE', 'ROLE_ADMIN'] },
  { icon: LayoutGrid, label: 'ការបញ្ជាទិញពីអតិថិជន', route: '/report-order-prodcut' },
  { icon: MessageSquare, label: 'ការជជែកផ្ទាល់', route: '/chart' },
  { icon: DollarSign, label: 'ការទូទាត់ប្រាក់', route: '/pricing' },
  { icon: TrendingUp, label: 'ការរាយការណ៍', route: '/reports' },
  { icon: Logs, label: 'រដ្ឋបាលប្រព័ន្ធ', route: '/audit' }

]
const userRole = computed(() => authSession.user?.role ?? 'ROE_USER')
function canView(item: { roles?: string[] }) {
  if (!item.roles?.length) return true
  const role = String(userRole.value).toUpperCase()
  return role === 'ROLE_ADMIN' || item.roles.includes(role)
}

const filteredNavItems = computed(() => {
  return navItems
    .filter(canView)
    .map(item => {
      if (!item.children) return item
      const children = item.children.filter(canView)
      return {
        ...item,
        children
      }
    })
    .filter(item => !item.children || item.children.length > 0)
})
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
      class="fixed inset-y-0 left-0 z-50 bg-color text-success-content flex flex-col shrink-0 transition-all duration-300 md:static"
      :class="[
        isSidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0',
        isDesktopCollapsed ? 'md:w-20' : 'md:w-64'
      ]">
      <div class="px-3 py-3 flex items-center" :class="isDesktopCollapsed ? 'justify-center' : 'justify-between'">
        <router-link to="/dashboard" @click="isSidebarOpen = false"
          class="flex items-center gap-3 border-white/10 hover:cursor-pointer transition-all"
          :title="'TLK Beauty Store'">
          <div
            class="w-11 h-11 shrink-0 rounded-full overflow-hidden object-cover border-2 border-white/20 shadow-sm flex items-center justify-center bg-white">
            <img fetchpriority="high" :src="Logo" alt="Logo Store" class="w-full h-full object-cover">
          </div>
          <div v-if="!isDesktopCollapsed" class="overflow-hidden transition-all duration-300">
            <h3 class="text-md truncate font-bold leading-tight animated-heading">
              ធីអិលខេប៊ីយូធីស្ទ័រ
            </h3>
            <h3 class="text-xs truncate text-neutral-100 font-medium leading-tight">TLK Beauty Store</h3>
          </div>
        </router-link>

        <!-- Close button on mobile drawer -->
        <button @click="isSidebarOpen = false" aria-label="sidebar" aira-label="mobile"
          class="md:hidden p-1.5 text-neutral-50 hover:text-white rounded-lg hover:bg-black/10 focus:outline-none transition-colors">
          <X class="w-5 h-5" />
        </button>

        <!-- Collapse toggle button on desktop/iPad (when expanded) -->
        <button v-if="!isDesktopCollapsed" @click="toggleDesktopCollapse" aria-label="toggle-sidebar"
          title="Collapse sidebar"
          class="hidden md:flex p-1.5 text-neutral-50 hover:bg-[#0f8a3f] rounded-lg focus:outline-none transition-colors cursor-pointer">
          <ChevronsLeft class="w-5 h-5" />
        </button>
      </div>

      <!-- Expand toggle button on desktop/iPad (when collapsed) -->
      <div v-if="isDesktopCollapsed" class="hidden md:flex justify-center pb-2 border-b border-white/10">
        <button @click="toggleDesktopCollapse" aria-label="expand-sidebar" title="Expand sidebar"
          class="p-2 text-neutral-100 hover:text-white hover:bg-[#0f8a3f] rounded-xl transition-colors cursor-pointer">
          <ChevronsRight class="w-5 h-5" />
        </button>
      </div>

      <nav class="flex-1 py-4 px-2 space-y-1.5 overflow-y-auto no-scrollbar">
        <NavSkeleton v-if="isNavLoading" :collapsed="isCollapsed" :count="9" />
        <div v-else class="space-y-1.5">
          <template v-for="item in filteredNavItems" :key="item.label">
            <router-link v-if="!item.children" :to="item.route ?? '#'" @click="isSidebarOpen = false"
              :title="item.label"
              class="flex items-center gap-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative"
              :class="[
                isDesktopCollapsed ? 'justify-center px-0' : 'px-3',
                route.path === item.route
                  ? 'bg-white text-[#14A44D] shadow-sm font-semibold'
                  : 'text-neutral-50 hover:bg-[#0f8a3f] hover:text-white'
              ]">
              <component :is="item.icon" class="w-5 h-5 shrink-0" />

              <span v-if="!isDesktopCollapsed" class="truncate">
                {{ item.label }}
              </span>

              <!-- Tooltip on collapsed desktop hover -->
              <div v-if="isDesktopCollapsed"
                class="hidden md:group-hover:block absolute left-full ml-3 px-3 py-1.5 bg-slate-800 text-white text-xs font-medium rounded-lg whitespace-nowrap shadow-lg z-50 pointer-events-none">
                {{ item.label }}
              </div>
            </router-link>

            <!-- Parent menu with dropdown children -->
            <div v-else class="relative group">
              <button @click="isDesktopCollapsed ? toggleDesktopCollapse() : toggleMenu(item.label)"
                aria-label="toggleMenu" :title="item.label"
                class="w-full flex items-center gap-3 py-2.5 rounded-xl text-sm font-medium text-neutral-50 hover:bg-color hover:text-white transition-all cursor-pointer"
                :class="isDesktopCollapsed ? 'justify-center px-0' : 'justify-between px-3'">
                <span class="flex items-center gap-3">
                  <component :is="item.icon" class="w-5 h-5 shrink-0 text-neutral-50" />
                  <span v-if="!isDesktopCollapsed" class="truncate">{{ item.label }}</span>
                </span>
                <svg v-if="!isDesktopCollapsed" class="w-4 h-4 transition-transform duration-200 shrink-0"
                  :class="openMenu === item.label ? 'rotate-90' : ''" fill="none" stroke="currentColor"
                  viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                </svg>

                <!-- Tooltip on collapsed desktop hover -->
                <div v-if="isDesktopCollapsed"
                  class="hidden md:group-hover:block absolute left-full ml-3 px-3 py-1.5 bg-slate-800 text-white text-xs font-medium rounded-lg whitespace-nowrap shadow-lg z-50 pointer-events-none">
                  {{ item.label }}
                </div>
              </button>

              <!-- Expanded sub-menu -->
              <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 -translate-y-1"
                enter-to-class="opacity-100 translate-y-0" leave-active-class="transition duration-150"
                leave-from-class="opacity-100" leave-to-class="opacity-0">
                <div v-if="openMenu === item.label && !isDesktopCollapsed"
                  class="ml-6 mt-1 space-y-1 border-l border-white/20 pl-3">
                  <router-link v-for="child in item.children" :key="child.route" :to="child.route ?? '/'"
                    @click="isSidebarOpen = false" class="block px-3 py-2 rounded-lg text-xs transition truncate"
                    :class="route.path === child.route
                      ? 'bg-white text-[#14A44D] font-bold'
                      : 'text-neutral-100 hover:bg-color hover:text-white'">
                    {{ child.label }}
                  </router-link>
                </div>
              </Transition>
            </div>
          </template>
        </div>
      </nav>
    </aside>

    <div class="flex-1 flex flex-col overflow-hidden no-scrollbar">

      <header class="bg-white px-4 md:px-6 py-3 flex items-center gap-4 shrink-0 shadow-sm z-30">
        <button @click="isSidebarOpen = true" aria-label="sidebar"
          class="md:hidden p-1.5 -ml-2 text-slate-500 hover:text-teal-600 hover:bg-slate-50 rounded-lg focus:outline-none transition-colors">
          <Menu class="w-5 h-5" />
        </button>
        <div class="flex-1 hidden md:block">
          <form @submit.prevent="handleSearchSubmit" class="relative w-72 max-w-full">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input aria-label="search" v-model="searchQuery" type="search" enterkeyhint="search"
              placeholder="ស្វែងរកផលិតផល..." id="site-search" @input="onSearchInput"
              class="w-full pl-10 pr-10 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent" />
            <button type="submit" aria-label="Submit search" aria-describedby="search-button"
              class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-teal-600 transition-colors">
              <Search class="w-4 h-4" />
            </button>
          </form>
        </div>

        <div class="flex-1 flex justify-end">
          <button class="md:hidden text-slate-400 hover:text-slate-600 transition-colors p-1" aria-label="Search"
            aria-describedby="search-button" @click="openAdminSearch">
            <Search class="w-5 h-5" />
          </button>
        </div>
        <button @click="router.push('/chart')" aria-label="chat" title="ការជជែកផ្ទាល់ (Chat)"
          class="relative text-slate-400 hover:text-slate-600 transition-colors cursor-pointer p-1">
          <MessageSquare class="w-5 h-5" />
        </button>
        <button @click="router.push('/reports')" aria-label="router"
          class="relative text-slate-400 hover:text-slate-600 transition-colors cursor-pointer p-1">
          <Bell class="w-5 h-5" />
          <span class="absolute top-0 right-0 w-2 h-2 bg-teal-500 rounded-full"></span>
        </button>
        <button @click="router.push('/delivery-setting')"
          class="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer p-1"
          aria-label="delivery-setting">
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
          <router-view v-slot="{ Component, route }">
            <keep-alive :include="['UserInventory']">
              <component :is="Component" :key="refreshKey" />
            </keep-alive>
          </router-view>
        </div>
      </main>
    </div>
  </div>
  <dialog ref="adminSearchModal" class="modal modal-top sm:modal-middle">
    <div class="modal-box w-full md:w-2xl relative bg-white">
      <form @submit.prevent="handleSearchSubmit">
        <div class="relative w-full">
          <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input aria-label="search" v-model="searchQuery" type="search" enterkeyhint="search"
            placeholder="ស្វែងរកផលិតផល..."
            class="w-full pl-10 pr-16 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-500 text-slate-800 bg-transparent"
            @input="onSearchInput" />
          <button type="submit" aria-label="Search" aria-describedby="search-button"
            class="btn btn-sm btn-circle btn-ghost absolute right-10 top-1/2 -translate-y-1/2">
            <Search class="w-4 h-4" />
          </button>
          <button type="button" aria-label="Close"
            class="btn btn-sm btn-circle btn-ghost absolute right-0 top-1/2 -translate-y-1/2"
            @click="closeAdminSearch">✕</button>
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