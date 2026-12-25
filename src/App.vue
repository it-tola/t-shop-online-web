<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, defineAsyncComponent } from 'vue'
import {
  IonContent,
  IonRefresher,
  IonRefresherContent,
  type RefresherCustomEvent,
} from '@ionic/vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Capacitor } from '@capacitor/core'
import { useCartStore } from './stores/cartStore'
import { useAuthStore } from './stores/auth.store'
import { useTheme } from './composables/useTheme'
import { useAdminNavigation } from './composables/useAdminNavigation'
import AdminHeader from './components/AdminHeader.vue'
import SearchModal from './components/SearchModal.vue'

const DashboardSidebar = defineAsyncComponent(() => import('./components/DashboardSidebar.vue'))
const MotionTransition = defineAsyncComponent(() => import('./components/MotionTransition.vue'))

const { isDark } = useTheme()
const { t } = useI18n()
const { sidebarNavGroups } = useAdminNavigation()

const authSession = useAuthStore()
const cartStore = useCartStore()
const route = useRoute()
const router = useRouter()

const initialRouteReady = ref(false)
void router.isReady().then(() => { initialRouteReady.value = true })

const isSidebarOpen = ref(false)
const isDesktopCollapsed = ref(false)
const searchQuery = ref('')
const searchModalRef = ref<InstanceType<typeof SearchModal> | null>(null)
const refreshKey = ref(0)

const userName = computed(() =>
  [authSession.user?.firstName, authSession.user?.lastName].filter(Boolean).join(' ')
  || authSession.user?.email
  || '',
)

function toggleDesktopCollapse() {
  isDesktopCollapsed.value = !isDesktopCollapsed.value
}

//  Notifications 
let notificationService: typeof import('./services/orderNotificationService').orderNotificationService | null = null
let pushRegistered = false

function scheduleAuthenticatedNotifications() {
  const start = () => {
    if (!authSession.isAuthenticated || !authSession.isAdmin || !(route.path === '/dashboard' || route.path.startsWith('/dashboard/'))) return
    void initAdminNotifications()
  }
  const idleWindow = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }
  if (idleWindow.requestIdleCallback) idleWindow.requestIdleCallback(start, { timeout: 5000 })
  else setTimeout(start, 1500)
}

async function initAdminNotifications() {
  if (!authSession.isAdmin) return
  const [{ orderNotificationService }] = await Promise.all([import('./services/orderNotificationService')])
  notificationService = orderNotificationService
  notificationService.init()
  if (!pushRegistered) {
    pushRegistered = true
    import('./composables/usePushNotifications')
      .then(({ registerPush }) => registerPush(router))
      .catch((e) => console.warn('Push registration error caught:', e))
  }
}

onMounted(scheduleAuthenticatedNotifications)

watch(() => [authSession.isAdmin, route.path] as const, ([isAdmin, path]) => {
  if (isAdmin && (path === '/dashboard' || path.startsWith('/dashboard/'))) {
    scheduleAuthenticatedNotifications()
  }
})

watch(() => authSession.canUseSupportChat, (enabled) => {
  notificationService?.syncSupportChatSubscriptions()
  if (!enabled && route.path === '/chart') router.replace('/dashboard')
})

//  Search 
let debounceTimer: ReturnType<typeof setTimeout>

function navigateToSearch(search: string) {
  const keyword = search.trim()
  if (!keyword) return
  searchModalRef.value?.close()
  router.push({ name: 'search-product', query: { search: keyword } })
}

function onSearchInput() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => navigateToSearch(searchQuery.value), 300)
}

function handleSearchSubmit() {
  clearTimeout(debounceTimer)
  navigateToSearch(searchQuery.value)
}

//  Pull-to-refresh & Cart Sync 
async function refreshCurrentPage() {
  const userId = authSession.userId || authSession.user?.id || (authSession.user as any)?.userId
  if (userId) {
    try {
      await cartStore.fetchCart(userId)
    } catch (e) {
      console.warn('Cart refresh failed', e)
    }
  }
  refreshKey.value++
  await new Promise((r) => setTimeout(r, 400))
}

async function handleRefresh(event: CustomEvent | RefresherCustomEvent) {
  try {
    await refreshCurrentPage()
  } finally {
    const target = (event as any).target
    if (target && typeof target.complete === 'function') {
      target.complete()
    }
  }
}

watch(() => authSession.userId, async (newId) => {
  if (!newId) return
  await cartStore.fetchCart(newId)
}, { immediate: true })

//  Android Back Button 
let lastBackPress = 0
let backListener: { remove: () => Promise<void> } | undefined

onMounted(async () => {
  if (!Capacitor.isNativePlatform()) return
  const [{ App: CapacitorApp }, { Toast }] = await Promise.all([
    import('@capacitor/app'),
    import('@capacitor/toast'),
  ])
  backListener = await CapacitorApp.addListener('backButton', async () => {
    if (route.path !== '/') {
      router.back()
      return
    }
    const now = Date.now()
    if (now - lastBackPress < 2000) {
      await CapacitorApp.exitApp()
    } else {
      lastBackPress = now
      await Toast.show({ text: 'Press back again to exit', duration: 'short' })
    }
  })
})

onUnmounted(async () => {
  clearTimeout(debounceTimer)
  await backListener?.remove()
})
</script>

<template>
  <!-- Wait for initial route + auth guard before rendering any layout shell (prevents dashboard flash on refresh) -->
  <div v-if="!initialRouteReady"
    class="min-h-dvh w-full flex flex-col items-center justify-center gap-3 bg-gray-50 text-slate-500"
    role="status" aria-live="polite">
    <span class="loading loading-spinner loading-md text-green-600" />
    <p class="text-sm font-medium">Loading…</p>
  </div>

  <div v-else-if="route.meta.hideLayout"
    class="min-h-screen w-full p-0 flex items-center justify-center overflow-x-hidden overflow-y-auto bg-gray-50">
    <router-view />
  </div>

  <div v-else :class="[
    'admin-layout flex h-screen overflow-hidden no-scrollbar transition-colors duration-300',
    isDark ? 'dark bg-[#0d1017]' : 'bg-gray-50',
  ]" :data-theme="isDark ? 'dark' : 'light'">
    <!-- Mobile overlay -->
    <div v-if="isSidebarOpen"
      class="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
      @click="isSidebarOpen = false" />

    <!-- Sidebar drawer -->
    <div id="admin-sidebar-drawer" :class="[
      'fixed inset-y-0 left-0 z-50 md:static md:flex transition-transform duration-300 ease-in-out shrink-0',
      isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
    ]">
      <DashboardSidebar :nav-groups="sidebarNavGroups" workspace-name="TLK Beauty Store" :user-name="userName"
        :user-avatar="authSession.userAvatar || authSession.user?.avatar || null"
        :workspace-plan="authSession.role ?? 'Admin'" :is-open="!isDesktopCollapsed" @toggle="toggleDesktopCollapse"
        @close="isSidebarOpen = false" />
    </div>

    <div class="flex-1 flex flex-col overflow-hidden no-scrollbar">
      <AdminHeader v-model:search-query="searchQuery" :is-sidebar-open="isSidebarOpen"
        :is-desktop-collapsed="isDesktopCollapsed" @open-sidebar="isSidebarOpen = true"
        @expand-sidebar="toggleDesktopCollapse" @open-search="searchModalRef?.open()" @search-input="onSearchInput"
        @search-submit="handleSearchSubmit" />

      <ion-content class="flex-1 h-full min-h-0" :scroll-y="!route.meta.lockViewport"
        :style="isDark ? '--background: #0d1017;' : '--background: transparent;'">
        <ion-refresher v-if="!route.meta.lockViewport" slot="fixed" @ionRefresh="handleRefresh($event)">
          <ion-refresher-content />
        </ion-refresher>

        <div :class="[
          'px-0 md:px-4 lg:px-0 py-6 space-y-6 animate-fade-in no-scrollbar dark:text-slate-100',
          route.meta.lockViewport && 'h-full min-h-0 overflow-hidden p-0! space-y-0!',
        ]">
          <router-view v-slot="{ Component, route: viewRoute }">
            <div v-if="!initialRouteReady || (viewRoute.meta.requiresAuth && !authSession.authReady)"
              class="min-h-[45vh] flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400"
              role="status" aria-live="polite">
              <span class="loading loading-spinner loading-md text-green-500" />
              <p class="text-sm font-medium">Restoring your session…</p>
            </div>
            <MotionTransition v-else>
              <keep-alive :include="['UserInventory']">
                <component :is="Component" :key="viewRoute.fullPath + ':' + refreshKey" />
              </keep-alive>
            </MotionTransition>
          </router-view>
        </div>
      </ion-content>
    </div>
  </div>

  <SearchModal ref="searchModalRef" v-model="searchQuery" aria-label="Search admin pages and products"
    :placeholder="t('admin.header.searchPlaceholder')" @input="onSearchInput" @submit="handleSearchSubmit" />
</template>
