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
import Logo from "../src/assets/tola-store.webp"
import SplashScreen from './utils/SplashScreen.vue'
import { Menu, X, ChartColumnIncreasing, Logs, Tag, LayoutGrid, Package, DollarSign, TrendingUp, Bell, Settings, User, Users, Search, ScanBarcode, RefreshCw, BadgePercent, ChevronsLeft, ChevronsRight, MessageSquare, Globe, PanelLeftOpen, Moon, Sun } from 'lucide-vue-next'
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
import { hasAnyRole } from './utils/security'
import { registerPush } from './composables/usePushNotifications'
import DashboardSidebar from './components/DashboardSidebar.vue'
import type { NavGroup } from './components/DashboardSidebar.vue'
import { useTheme } from './composables/useTheme'
import MotionTransition from './components/MotionTransition.vue'

function toggleDesktopCollapse() {
  isDesktopCollapsed.value = !isDesktopCollapsed.value
}

const { isDark, toggle: toggleTheme } = useTheme()

const authSession = useAuthStore()
const cartStore = useCartStore()
const languageStore = useLanguageStore()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const initialRouteReady = ref(false)
void router.isReady().then(() => { initialRouteReady.value = true })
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

function scheduleAuthenticatedNotifications() {
  const start = () => {
    if (!authSession.isAuthenticated || !authSession.isAdmin || !(route.path === '/dashboard' || route.path.startsWith('/dashboard/'))) return
    void initAdminNotifications()
  }
  const idleWindow = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }
  if (idleWindow.requestIdleCallback) idleWindow.requestIdleCallback(start, { timeout: 5000 })
  else setTimeout(start, 1500)
}

onMounted(() => {
  scheduleAuthenticatedNotifications()
  setTimeout(() => { navReady.value = true }, 500)
})

let notificationService: typeof import('./services/orderNotificationService').orderNotificationService | null = null
let pushRegistered = false
async function initAdminNotifications() {
  if (!authSession.isAdmin) return
  const [{ orderNotificationService }] = await Promise.all([import('./services/orderNotificationService')])
  notificationService = orderNotificationService
  notificationService.init()
  if (!pushRegistered) {
    pushRegistered = true
    registerPush(router).catch((e) => console.warn('Push registration error caught:', e))
  }
}
watch(() => [authSession.isAdmin, route.path] as const, ([isAdmin, path]) => {
  if (isAdmin && (path === '/dashboard' || path.startsWith('/dashboard/'))) scheduleAuthenticatedNotifications()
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

watch(() => authSession.userId, async (newId) => {
  if (!newId) return
  await cartStore.fetchCart(newId)
  addToCartResponse.value = cartStore.items
  count.value = cartStore.items.length
}, { immediate: true })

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
  { icon: ChartColumnIncreasing, label: t('admin.nav.dashboard'), route: '/dashboard', roles: ['ROLE_ADMIN', 'ROLE_SUPERVISOR', 'ROLE_MANAGER', 'ROLE_DBA'] },
  { icon: Users, label: t('admin.nav.userControl'), route: '/control-user', roles: ['ROLE_ADMIN', 'ROLE_DBA'] },
  { icon: User, label: t('admin.nav.suppliers'), route: '/suppliers', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
  { icon: Tag, label: t('admin.nav.brands'), route: '/brands', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
  {
    icon: Package,
    label: t('admin.nav.products'),
    roles: ['ROLE_ADMIN', 'ROLE_MANAGER'],
    children: [
      { label: t('admin.nav.categories'), route: '/categories', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
      { label: t('admin.nav.colours'), route: '/colours', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
      { label: t('admin.nav.createProduct'), route: '/products/create', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
      { label: t('admin.nav.importProduct'), route: '/products/import', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
      { label: t('admin.nav.productImages'), route: '/product-images', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] }
    ]
  },
  { icon: ScanBarcode, label: t('admin.nav.scanBarcode'), route: '/scan-barcode', roles: ['ROLE_ADMIN', 'ROLE_SALE', 'ROLE_MANAGER'] },
  { icon: BadgePercent, label: t('admin.nav.quickSales'), route: '/sales', roles: ['ROLE_ADMIN', 'ROLE_SALE', 'ROLE_SUPERVISOR', 'ROLE_MANAGER'] },
  { icon: LayoutGrid, label: t('admin.nav.customerOrders'), route: '/report-order-product', roles: ['ROLE_ADMIN', 'ROLE_SUPERVISOR', 'ROLE_MANAGER', 'ROLE_AUDIT'] },
  { icon: MessageSquare, label: t('admin.nav.liveChat'), route: '/chart', roles: ['ROLE_SUPER_ADMIN', 'ROLE_ADMIN'] },
  { icon: DollarSign, label: t('admin.nav.historyTransaction'), route: '/history-transaction', roles: ['ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_SUPERVISOR', 'ROLE_MANAGER'] },
  { icon: TrendingUp, label: t('admin.nav.reports'), route: '/reports', roles: ['ROLE_ADMIN', 'ROLE_SUPERVISOR', 'ROLE_MANAGER', 'ROLE_AUDIT'] },
  { icon: Logs, label: t('admin.nav.audit'), route: '/audit', roles: ['ROLE_ADMIN', 'ROLE_AUDIT', 'ROLE_DBA'] },
])

function canView(item: { roles?: string[] }) {
  if (!item.roles?.length) return true
  // Match the route guard: honor every role on the restored /auth/me profile,
  // not only its primary role field.
  return hasAnyRole(authSession.roles, item.roles, true)
}

const filteredNavItems = computed(() => {
  return navItems.value
    .filter(canView)
    .filter(item => item.route !== '/chart' || authSession.canUseSupportChat)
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

watch(() => authSession.canUseSupportChat, (enabled) => {
  notificationService?.syncSupportChatSubscriptions()
  if (!enabled && route.path === '/chart') router.replace('/dashboard')
})

// ─── New sidebar nav groups ──────────────────────────────────────────────────
const sidebarNavGroups = computed<NavGroup[]>(() => {
  const all = filteredNavItems.value
  const main = all.filter(i => !['reports', 'audit'].includes((i as any).route?.replace('/', '') ?? ''))
  const dev = all.filter(i => ['reports', 'audit'].includes((i as any).route?.replace('/', '') ?? ''))

  const toNavItem = (item: any) => ({
    id: item.route ?? item.label,
    label: item.label,
    icon: item.icon,
    route: item.route,
    roles: item.roles,
    children: item.children?.map((c: any) => ({
      label: c.label,
      route: c.route ?? '/',
      roles: c.roles,
    })),
  })

  const groups: NavGroup[] = [
    { items: main.slice(0, 3).map(toNavItem) },
    { heading: t('admin.nav.products') || 'Management', items: main.slice(3).map(toNavItem) },
  ]
  if (dev.length) {
    groups.push({ heading: 'Reports & Audit', items: dev.map(toNavItem) })
  }
  return groups
})
</script>

<template>
  <SplashScreen v-if="loading" />
  <div v-else-if="route.meta.hideLayout"
    class="min-h-screen w-full p-0 flex items-center justify-center overflow-x-hidden overflow-y-auto">
    <router-view />
  </div>

  <div v-else
    :class="['admin-layout flex h-screen overflow-hidden no-scrollbar transition-colors duration-300', isDark ? 'dark bg-[#0d1017]' : 'bg-white']"
    :data-theme="isDark ? 'dark' : 'light'">
    <!-- Mobile overlay -->
    <div v-if="isSidebarOpen" @click="isSidebarOpen = false"
      class="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300" />

    <!-- NEW smooth sidebar — desktop always visible, mobile slide-in -->
    <div id="admin-sidebar-drawer" :class="[
      'fixed inset-y-0 left-0 z-50 md:static md:flex transition-transform duration-300 ease-in-out shrink-0',
      isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
    ]">
      <DashboardSidebar :nav-groups="sidebarNavGroups" :workspace-name="'TLK Beauty Store'"
        :user-name="[authSession.user?.firstName, authSession.user?.lastName].filter(Boolean).join(' ') || authSession.user?.email || ''"
        :user-avatar="authSession.userAvatar || authSession.user?.avatar || null"
        :workspace-plan="authSession.role ?? 'Admin'" :is-open="isDesktopCollapsed ? false : true"
        @toggle="toggleDesktopCollapse" @close="isSidebarOpen = false" />
    </div>

    <div class="flex-1 flex flex-col overflow-hidden no-scrollbar">

      <!-- Top Navbar -->
      <header
        class="bg-white/95 dark:bg-[#111318]/95 backdrop-blur-md px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 shrink-0 border-b border-slate-100 dark:border-white/5 z-30 transition-colors duration-300">
        <!-- Mobile hamburger drawer toggle -->
        <button @click="isSidebarOpen = true" aria-label="Open navigation menu" type="button"
          :aria-expanded="isSidebarOpen" aria-controls="admin-sidebar-drawer"
          class="md:hidden p-2 -ml-1 text-slate-600 dark:text-slate-400 hover:text-green-600 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-all active:scale-95 touch-manipulation cursor-pointer">
          <Menu class="w-5 h-5" aria-hidden="true" />
        </button>
        <!-- Desktop: show expand button when sidebar is collapsed -->
        <button v-if="isDesktopCollapsed" @click="toggleDesktopCollapse" type="button" aria-label="Expand Sidebar"
          class="hidden md:flex p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition-all cursor-pointer">
          <PanelLeftOpen class="w-5 h-5" aria-hidden="true"  />
        </button>

        <!-- Desktop Search Bar -->
        <div class="flex-1 hidden md:block">
          <form @submit.prevent="handleSearchSubmit" class="relative w-72 lg:w-80 max-w-full">
            <Search aria-hidden="true" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input aria-label="Search admin pages and products" v-model="searchQuery" type="search" enterkeyhint="search"
              :placeholder="t('admin.header.searchPlaceholder')" id="site-search" @input="onSearchInput"
              class="w-full pl-9 pr-8 py-2 text-[16px] font-medium dark:bg-white/5 dark:hover:bg-white/8 focus:bg-white dark:focus:bg-white/10 border border-slate-200/90 dark:border-white/10 rounded-md text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-green-500 focus:border-green-500 transition-all" />
            <button type="submit" aria-label="Submit search"
              class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-green-600 transition-colors">
              <Search class="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>

        <!-- Right Action Items (Search on mobile, Chat, Notifications, Language, Dark Mode, Profile) -->
        <div class="flex items-center gap-1 sm:gap-2 ml-auto">
          <!-- Mobile Search Trigger -->
          <button type="button"
            class="md:hidden text-slate-500 dark:text-slate-400 hover:text-green-600 p-2 rounded-md hover:bg-slate-100 dark:hover:bg-white/5 transition active:scale-95 touch-manipulation"
            aria-label="Search" @click="openAdminSearch">
            <Search class="w-5 h-5" aria-hidden="true" />
          </button>

          <!-- Chat -->
          <button type="button" v-if="authSession.canUseSupportChat" @click="router.push('/chart')" aria-label="Live Chat"
            :title="t('admin.header.chat')"
            class="p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition active:scale-95 cursor-pointer touch-manipulation">
            <MessageSquare class="w-5 h-5" aria-hidden="true" />
          </button>

          <!-- Notifications -->
          <button type="button" @click="router.push('/reports')" aria-label="Reports & Notifications"
            :title="t('admin.header.notifications')"
            class="relative p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition active:scale-95 cursor-pointer touch-manipulation">
            <Bell class="w-5 h-5" aria-hidden="true" />
            <span
              class="absolute top-1.5 right-1.5 w-2 h-2 bg-green-500 rounded-full ring-2 ring-white dark:ring-[#111318]"></span>
          </button>

          <!-- Dark Mode Toggle -->
          <button @click="toggleTheme" aria-label="Toggle dark mode" type="button" :aria-pressed="isDark"
            class="p-2 text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-md transition active:scale-95 cursor-pointer">
            <component :is="isDark ? Sun : Moon" class="w-5 h-5" aria-hidden="true" />
          </button>

          <!-- Language Switcher Toggle Pill (Khmer <-> English) -->
          <button @click="languageStore.toggleLocale()" type="button"
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border-none dark:border-white/10 dark:bg-white/5 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-400 text-xs text-slate-700 dark:text-slate-300 transition-all cursor-pointer active:scale-95 touch-manipulation"
            :title="languageStore.currentLocale === 'km' ? 'ប្ដូរទៅជាភាសា English' : 'Switch to Khmer (ភាសាខ្មែរ)'"
            aria-label="Toggle language">
            <Globe class="w-3.5 h-3.5 text-green-500 dark:text-green-400" aria-hidden="true" />
            <span class="font-bold tracking-tight text-slate-800 dark:text-slate-200 text-[11px]">
              {{ languageStore.currentLocale === 'km' ? 'ខ្មែរ' : 'EN' }}
            </span>
          </button>

          <!-- Clean Profile Avatar Dropdown in Navbar -->
          <UserDropdown placement="bottom-end" />
        </div>
      </header>

      <ion-content class="flex-1 h-full min-h-0" :scroll-y="!route.meta.lockViewport"
        :style="isDark ? '--background: #0d1017;' : '--background: transparent;'">
        <ion-refresher v-if="!route.meta.lockViewport" slot="fixed" @ionRefresh="handleRefresh($event)">
          <ion-refresher-content></ion-refresher-content>
        </ion-refresher>

        <div :class="[
          'px-0 md:px-4 lg:px-0 py-6 space-y-6 animate-fade-in no-scrollbar dark:text-slate-100',
          route.meta.lockViewport && 'h-full min-h-0 overflow-hidden p-0! space-y-0!'
        ]">
          <router-view v-slot="{ Component, route }">
            <div v-if="!initialRouteReady || (route.meta.requiresAuth && !authSession.authReady)"
              class="min-h-[45vh] flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400"
              role="status" aria-live="polite">
              <span class="loading loading-spinner loading-md text-green-600"></span>
              <p class="text-sm font-medium">Restoring your session…</p>
            </div>
            <MotionTransition v-else>
              <keep-alive :include="['UserInventory']">
                <component :is="Component" :key="route.fullPath + ':' + refreshKey" />
              </keep-alive>
            </MotionTransition>
          </router-view>
        </div>
      </ion-content>
    </div>
  </div>
  <dialog ref="adminSearchModal" class="modal modal-top sm:modal-middle">
    <div class="modal-box w-full md:w-2xl relative bg-white">
      <form @submit.prevent="handleSearchSubmit">
        <div class="relative w-full">
          <Search aria-hidden="true" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input aria-label="Search admin pages and products" v-model="searchQuery" type="search" enterkeyhint="search"
            :placeholder="t('admin.header.searchPlaceholder')"
            class="w-full pl-10 pr-16 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-500 text-slate-800 bg-transparent"
            @input="onSearchInput" />
          <button type="submit" aria-label="Search" aria-describedby="search-button"
            class="btn btn-sm btn-circle btn-ghost absolute right-10 top-1/2 -translate-y-1/2">
            <Search class="w-4 h-4" aria-hidden="true" />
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
