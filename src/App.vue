<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, X, ChartColumnIncreasing, Barcode, Tag, LayoutGrid, Package, DollarSign, TrendingUp, Bell,Settings, Plus ,User} from 'lucide-vue-next'

const route = useRoute()
const isSidebarOpen = ref(false)

const navItems = [
  { icon: ChartColumnIncreasing, label: 'Dashboard', route: '/dashboard' },
  { icon: User, label: 'Suppliers', route: '/suppliers' },
  { icon: Barcode, label: 'Scan Barcode', route: '/scan-barcode' },
  { icon: Tag, label: 'Brands', route: '/brands' },
  { icon: LayoutGrid, label: 'Categories', route: '/categories' },
  { icon: Package, label: 'Products', route: '/products' },
  { icon: DollarSign, label: 'Pricing', route: '/pricing' },
  { icon: TrendingUp, label: 'Reports', route: '/reports' },
]
</script>

<template>
  <div class="flex h-screen font-sans overflow-hidden">
    <!-- Sidebar Backdrop for mobile -->
    <div 
      v-if="isSidebarOpen" 
      @click="isSidebarOpen = false" 
      class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
    ></div>

    <!-- Sidebar -->
    <aside 
      class="fixed inset-y-0 left-0 z-50 w-56 bg-white border-r border-slate-200 flex flex-col shrink-0 transition-transform duration-300 md:static md:translate-x-0"
      :class="isSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Logo + Close button -->
      <div class="px-5 py-5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <p class="text-sm font-semibold text-slate-800 leading-tight">Skincare Admin</p>
          <p class="text-xs text-slate-400 mt-0.5">Management Portal</p>
        </div>
        <!-- Close button (Mobile only) -->
        <button 
          @click="isSidebarOpen = false"
          class="md:hidden p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 focus:outline-none transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Nav -->
      <nav class="flex-1 py-4 px-3 space-y-0.5">
        <router-link 
          v-for="item in navItems"
          :key="item.label"
          :to="item.route"
          @click="isSidebarOpen = false"
          class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors"
          :class="[
            route.path === item.route
              ? 'bg-teal-50 text-teal-700 font-medium'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
          ]"
        >
          <component :is="item.icon" class="w-4 h-4 text-center" />
          {{ item.label }}
        </router-link>
      </nav>

      <!-- Admin user -->
      <div class="p-4 border-t border-slate-100 flex items-center gap-3">
        <div class="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">AU</div>
        <div>
          <p class="text-xs font-medium text-slate-700 leading-tight">Admin User</p>
          <p class="text-[10px] text-slate-400 uppercase tracking-wide">Super Admin</p>
        </div>
      </div>
    </aside>

    <!-- Main -->
    <div class="flex-1 flex flex-col overflow-hidden">

      <!-- Top bar -->
      <header class="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex items-center gap-4 shrink-0">
        <!-- Sidebar Toggle (Mobile only) -->
        <button 
          @click="isSidebarOpen = true"
          class="md:hidden p-1.5 -ml-2 text-slate-500 hover:text-teal-600 hover:bg-slate-50 rounded-lg focus:outline-none transition-colors"
        >
          <Menu class="w-5 h-5" />
        </button>

        <div class="flex-1">
          <input
            type="text"
            placeholder="ស្វែងរកផលិតផល..."
            class="w-72 max-w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>
        <button class="relative text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
          <Bell class="w-5 h-5" />
          <span class="absolute -top-0.5 -right-1 w-2 h-2 bg-teal-500 rounded-full"></span>
        </button>
        <button class="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
          <Settings class="w-5 h-5" />
        </button>
        <button class="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shrink-0">
          <Plus class="w-4 h-4" />
          <span class="hidden sm:inline">បន្ថែមផលិតផល</span>
          <span class="sm:hidden">+</span>
        </button>
      </header>

      <!-- Content -->
      <main class="flex-1 overflow-y-auto px-0 lg:px-0 py-6 space-y-6 animate-fade-in">
        <router-view></router-view>
      </main>
    </div>
  </div>
</template>

<style scoped>
</style>