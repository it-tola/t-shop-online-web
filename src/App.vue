<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import {
  IonContent,
  IonRefresher,
  IonRefresherContent,
  type RefresherCustomEvent,
} from '@ionic/vue';
import type { AddToCartResponse } from './types/addToCart.ts'
import { useCartStore } from './stores/cartStore'
import { useRouter, useRoute } from 'vue-router'
import Logo from "../src/assets/LogoStore.png"
import SplashScreen from './utils/SplashScreen.vue'
import { Menu, X, ChartColumnIncreasing, Logs, Tag, LayoutGrid, Package, DollarSign, TrendingUp, Bell, Settings, User, Users, Search, ScanBarcode, RefreshCw, BadgePercent, ChevronsLeft, ChevronsRight, MessageSquare, Globe } from 'lucide-vue-next'
import UserDropdown from "./composables/UserDropDown.vue"
import { useAuthStore } from "./stores/auth.store.ts"
import { useLanguageStore } from "./stores/language.store"
import { useI18n } from 'vue-i18n'
import { App as CapacitorApp } from "@capacitor/app"
import { Toast } from "@capacitor/toast"
import type { Product, ProductFilterResponse } from './types/ProductFilter.ts'
import type { NavItem } from './types/types.ts'
import { useProductStore } from './stores/product.store.ts'
import NavSkeleton from './utils/NavSkeleton.vue'
import { orderNotificationService } from './services/orderNotificationService'
import { hasAnyRole } from './utils/security'
import { registerPush } from './composables/usePushNotifications'

function toggleDesktopCollapse() {
  isDesktopCollapsed.value = !isDesktopCollapsed.value
}

const authSession = useAuthStore()
const cartStore = useCartStore()
const languageStore = useLanguageStore()
const { t } = useI18n()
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

const refreshKey = ref(0)

async function refreshCurrentPage() {
  const userId = authSession.userId || authSession.user?.id || (authSession.user as any)?.userId
  if (userId) {
    try {
      await cartStore.fetchCart(userId)
      addToCartResponse.value = cartStore.items
      count.value = cartStore.items.length
    } catch (e) {
      console.warn('Cart refresh failed', e)
    }
  }
  refreshKey.value++

  await new Promise((r) => setTimeout(r, 400))
}

const handleRefresh = async (event: CustomEvent | RefresherCustomEvent) => {
  try {
    await refreshCurrentPage()
  } finally {
    const target = (event as any).target
    if (target && typeof target.complete === 'function') {
      target.complete()
    }
  }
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

onMounted(async () => {
  const userId = authSession.userId || authSession.user?.id || (authSession.user as any)?.userId
  if (!userId) {
    console.warn("No userId yet — skipping cart fetch")
    return
  }
  await cartStore.fetchCart(userId)
  addToCartResponse.value = cartStore.items
  count.value = cartStore.items.length
});

watch(
  () => authSession.userId || authSession.user?.id || (authSession.user as any)?.userId,
  async (newId) => {
    if (newId) {
      await cartStore.fetchCart(newId)
      addToCartResponse.value = cartStore.items
      count.value = cartStore.items.length
    }
  }
)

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



const navItems = computed<NavItem[]>(() => [
  { icon: ChartColumnIncreasing, label: t('admin.nav.dashboard'), route: '/dashboard', roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'DBA'] },
  { icon: Users, label: t('admin.nav.userControl'), route: '/control-user', roles: ['ADMIN', 'DBA'] },
  { icon: User, label: t('admin.nav.suppliers'), route: '/suppliers', roles: ['ADMIN', 'MANAGER'] },
  { icon: Tag, label: t('admin.nav.brands'), route: '/brands', roles: ['ADMIN', 'MANAGER'] },

  {
    icon: Package,
    label: t('admin.nav.products'),
    roles: ['ADMIN', 'MANAGER'],
    children: [
      { label: t('admin.nav.categories'), route: '/categories', roles: ['ADMIN', 'MANAGER'] },
      { label: t('admin.nav.colours'), route: '/colours', roles: ['ADMIN', 'MANAGER'] },
      { label: t('admin.nav.createProduct'), route: '/products/create', roles: ['ADMIN', 'MANAGER'] },
      { label: t('admin.nav.importProduct'), route: '/products/import', roles: ['ADMIN', 'MANAGER'] },
      { label: t('admin.nav.productImages'), route: '/product-images', roles: ['ADMIN', 'MANAGER'] }
    ]
  },
  { icon: ScanBarcode, label: t('admin.nav.scanBarcode'), route: '/scan-barcode', roles: ['ADMIN', 'SALE', 'MANAGER'] },
  { icon: BadgePercent, label: t('admin.nav.quickSales'), route: '/sales', roles: ['ADMIN', 'SALE', 'SUPERVISOR', 'MANAGER'] },
  { icon: LayoutGrid, label: t('admin.nav.customerOrders'), route: '/report-order-prodcut', roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'AUDIT'] },
  { icon: MessageSquare, label: t('admin.nav.liveChat'), route: '/chart' },
  { icon: DollarSign, label: t('admin.nav.pricing'), route: '/pricing', roles: ['ADMIN', 'SUPERVISOR', 'MANAGER'] },
  { icon: TrendingUp, label: t('admin.nav.reports'), route: '/reports', roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'AUDIT'] },
  { icon: Logs, label: t('admin.nav.audit'), route: '/audit', roles: ['ADMIN', 'AUDIT', 'DBA'] }
])

function canView(item: { roles?: string[] }) {
  if (!item.roles?.length) return true
  return hasAnyRole(authSession.role, item.roles, true)
}

const filteredNavItems = computed(() => {
  return navItems.value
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
</script>

<template>
  <SplashScreen v-if="loading" />
  <div v-else-if="route.meta.hideLayout" class="min-h-screen w-full flex items-center justify-center font-sans bg-slate-50 overflow-x-hidden overflow-y-auto">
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

      <!-- Bottom Pinned Section in Sidebar: Settings & Profile -->
      <div class="p-2 border-t border-white/10 space-y-1.5 shrink-0 bg-black/10">
        <!-- Settings Link (Moved from Navbar to Sidebar) -->
        <router-link
          to="/delivery-setting"
          @click="isSidebarOpen = false"
          :title="t('admin.header.settings')"
          class="flex items-center gap-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative cursor-pointer"
          :class="[
            isDesktopCollapsed ? 'justify-center px-0' : 'px-3',
            route.path === '/delivery-setting'
              ? 'bg-white text-[#14A44D] shadow-sm font-semibold'
              : 'text-neutral-50 hover:bg-[#0f8a3f] hover:text-white'
          ]"
        >
          <Settings class="w-5 h-5 shrink-0" />
          <span v-if="!isDesktopCollapsed" class="truncate">
            {{ t('admin.header.settings') }}
          </span>

          <!-- Tooltip on collapsed desktop hover -->
          <div
            v-if="isDesktopCollapsed"
            class="hidden md:group-hover:block absolute left-full ml-3 px-3 py-1.5 bg-slate-800 text-white text-xs font-medium rounded-lg whitespace-nowrap shadow-lg z-50 pointer-events-none"
          >
            {{ t('admin.header.settings') }}
          </div>
        </router-link>

        <!-- User Profile Trigger & Modal in Sidebar -->
        <UserDropdown
          is-sidebar-bottom
          :collapsed="isDesktopCollapsed"
          @close-sidebar="isSidebarOpen = false"
        />
      </div>
    </aside>

    <div class="flex-1 flex flex-col overflow-hidden no-scrollbar">

      <!-- Top Navbar (Ultra-clean, Modern & Mobile-Responsive) -->
      <header class="bg-white/95 backdrop-blur-md px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 shrink-0 border-b border-slate-100 shadow-xs z-30">
        <!-- Mobile hamburger drawer toggle -->
        <button
          @click="isSidebarOpen = true"
          aria-label="Toggle Sidebar"
          class="md:hidden p-2 -ml-1 text-slate-600 hover:text-emerald-600 hover:bg-slate-100 rounded-xl transition-all active:scale-95 touch-manipulation cursor-pointer"
        >
          <Menu class="w-5 h-5" />
        </button>

        <!-- Desktop Search Bar -->
        <div class="flex-1 hidden md:block">
          <form @submit.prevent="handleSearchSubmit" class="relative w-72 lg:w-80 max-w-full">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              aria-label="search"
              v-model="searchQuery"
              type="search"
              enterkeyhint="search"
              :placeholder="t('admin.header.searchPlaceholder')"
              id="site-search"
              @input="onSearchInput"
              class="w-full pl-9 pr-8 py-2 text-xs font-medium bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200/90 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
            <button
              type="submit"
              aria-label="Submit search"
              class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-emerald-600 transition-colors"
            >
              <Search class="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        <!-- Right Action Items (Search on mobile, Chat, Notifications, Language, Profile) -->
        <div class="flex items-center gap-1 sm:gap-2 ml-auto">
          <!-- Mobile Search Trigger -->
          <button
            class="md:hidden text-slate-500 hover:text-emerald-600 p-2 rounded-xl hover:bg-slate-100 transition active:scale-95 touch-manipulation"
            aria-label="Search"
            @click="openAdminSearch"
          >
            <Search class="w-5 h-5" />
          </button>

          <!-- Chat -->
          <button
            @click="router.push('/chart')"
            aria-label="Live Chat"
            :title="t('admin.header.chat')"
            class="p-2 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 rounded-xl transition active:scale-95 cursor-pointer touch-manipulation"
          >
            <MessageSquare class="w-5 h-5" />
          </button>

          <!-- Notifications -->
          <button
            @click="router.push('/reports')"
            aria-label="Reports & Notifications"
            :title="t('admin.header.notifications')"
            class="relative p-2 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 rounded-xl transition active:scale-95 cursor-pointer touch-manipulation"
          >
            <Bell class="w-5 h-5" />
            <span class="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white"></span>
          </button>

          <!-- Language Switcher Toggle Pill (Khmer <-> English) -->
          <button
            @click="languageStore.toggleLocale()"
            type="button"
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-400 text-xs font-semibold text-slate-700 transition-all cursor-pointer shadow-xs active:scale-95 touch-manipulation"
            :title="languageStore.currentLocale === 'km' ? 'ប្ដូរទៅជាភាសា English' : 'Switch to Khmer (ភាសាខ្មែរ)'"
            aria-label="Toggle language"
          >
            <Globe class="w-3.5 h-3.5 text-emerald-600" />
            <span class="font-bold tracking-tight text-slate-800 text-[11px]">
              {{ languageStore.currentLocale === 'km' ? 'ខ្មែរ' : 'EN' }}
            </span>
          </button>

          <!-- Clean Profile Avatar Dropdown in Navbar -->
          <UserDropdown placement="bottom-end" />
        </div>
      </header>

      <ion-content class="flex-1 h-full" :scroll-y="true" style="--background: transparent;">
        <ion-refresher slot="fixed" @ionRefresh="handleRefresh($event)">
          <ion-refresher-content></ion-refresher-content>
        </ion-refresher>

        <div class="px-0 md:px-4 lg:px-0 py-6 space-y-6 animate-fade-in no-scrollbar">
          <router-view v-slot="{ Component, route }">
            <keep-alive :include="['UserInventory']">
              <component :is="Component" :key="refreshKey" />
            </keep-alive>
          </router-view>
        </div>
      </ion-content>
    </div>
  </div>
  <dialog ref="adminSearchModal" class="modal modal-top sm:modal-middle">
    <div class="modal-box w-full md:w-2xl relative bg-white">
      <form @submit.prevent="handleSearchSubmit">
        <div class="relative w-full">
          <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input aria-label="search" v-model="searchQuery" type="search" enterkeyhint="search"
            :placeholder="t('admin.header.searchPlaceholder')"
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