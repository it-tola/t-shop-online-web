<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
  Command,
  Moon,
  Sun,
} from 'lucide-vue-next'
import type { Component } from 'vue'
import { useTheme } from '../composables/useTheme'

// ─── Types ───────────────────────────────────────────────────────────────────
export type NavChild = {
  label: string
  route: string
  roles?: string[]
}

export type NavItem = {
  id: string
  label: string
  icon: Component
  route?: string
  roles?: string[]
  badge?: number | string
  shortcut?: string
  children?: NavChild[]
}

export type NavGroup = {
  heading?: string
  items: NavItem[]
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface Props {
  navGroups: NavGroup[]
  workspaceName?: string
  workspacePlan?: string
  userName?: string
  userAvatar?: string | null
  isOpen?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  workspaceName: 'TLK Beauty Store',
  workspacePlan: 'Admin',
  userName: '',
  userAvatar: null,
  isOpen: true,
})

const emit = defineEmits<{
  (e: 'toggle'): void
  (e: 'close'): void
}>()

// ─── State ────────────────────────────────────────────────────────────────────
const router = useRouter()
const route = useRoute()
const { isDark, toggle: toggleTheme } = useTheme()

const expandedMenus = ref<Set<string>>(new Set())
const isSearchOpen = ref(false)
const searchQuery = ref('')
const workspaceDropdownOpen = ref(false)
const avatarFailed = ref(false)
watch(() => props.userAvatar, () => { avatarFailed.value = false })

// ─── Helpers ──────────────────────────────────────────────────────────────────
function isActive(itemRoute?: string): boolean {
  if (!itemRoute) return false
  return route.path === itemRoute || route.path.startsWith(itemRoute + '/')
}

function isChildActive(children?: NavChild[]): boolean {
  return children?.some(c => isActive(c.route)) ?? false
}

function toggleExpand(id: string) {
  if (expandedMenus.value.has(id)) {
    expandedMenus.value.delete(id)
  } else {
    expandedMenus.value.add(id)
  }
}

function handleItemClick(item: NavItem) {
  if (item.id === 'search') {
    isSearchOpen.value = true
    return
  }
  if (item.children?.length) {
    toggleExpand(item.id)
    return
  }
  if (item.route) {
    router.push(item.route)
    emit('close')
  }
}

function handleChildClick(child: NavChild) {
  router.push(child.route)
  emit('close')
}

function handleSearchSubmit() {
  const q = searchQuery.value.trim()
  if (!q) return
  isSearchOpen.value = false
  router.push({ name: 'search-product', query: { search: q } })
  searchQuery.value = ''
}

const workspaces = ['TLK Beauty Store', 'Admin Panel', 'Reports Hub']
const currentWorkspace = ref(props.workspaceName)

function selectWorkspace(ws: string) {
  currentWorkspace.value = ws
  workspaceDropdownOpen.value = false
}

// Auto-expand parent when child route is active
computed(() => {
  props.navGroups.forEach(group => {
    group.items.forEach(item => {
      if (item.children && isChildActive(item.children)) {
        expandedMenus.value.add(item.id)
      }
    })
  })
})
</script>

<template>
  <!-- Sidebar Wrapper -->
  <aside :class="[
    'flex flex-col h-full transition-all duration-300 ease-in-out shrink-0 overflow-hidden',
    'bg-white dark:bg-[#111318] border-r border-slate-100 dark:border-white/5',
    isOpen ? 'w-65 opacity-100' : 'w-0 opacity-0 border-none'
  ]">
    <div class="flex flex-col h-full w-65">

      <!-- Workspace Switcher -->
      <div class="relative px-3 pt-3">
        <button type="button" @click="workspaceDropdownOpen = !workspaceDropdownOpen"
          class="w-full text-left flex items-center justify-between px-2 py-2 mb-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors select-none group"
          :aria-expanded="workspaceDropdownOpen" aria-controls="workspace-dropdown">
          <div class="flex items-center gap-3">
            <img v-if="userAvatar && !avatarFailed" :src="userAvatar" :alt="userName || 'User profile'"
              class="w-8 h-8 rounded-full object-cover shrink-0" @error="avatarFailed = true" />
            <div v-else
              class="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0" aria-hidden="true">
              {{ userName ? userName.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase() : currentWorkspace.charAt(0) }}
            </div>
            <div class="flex flex-col overflow-hidden">
              <span
                class="text-[13px] font-semibold leading-none mb-1 text-slate-800 dark:text-slate-100 truncate max-w-32.5">
                {{ userName || currentWorkspace }}
              </span>
              <span class="text-[11px] text-slate-400 dark:text-slate-500 leading-none">{{ workspacePlan }}</span>
            </div>
          </div>
          <ChevronDown aria-hidden="true"
            class="w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors shrink-0"
            :class="workspaceDropdownOpen ? 'rotate-180' : ''" :stroke-width="1.5" />
        </button>

        <!-- Dropdown -->
        <Transition enter-active-class="transition duration-100 ease-out" enter-from-class="opacity-0 scale-95"
          enter-to-class="opacity-100 scale-100" leave-active-class="transition duration-75 ease-in"
          leave-from-class="opacity-100 scale-100" leave-to-class="opacity-0 scale-95">
          <div v-if="workspaceDropdownOpen" id="workspace-dropdown"
            class="absolute top-17.5 left-3 right-3 bg-white dark:bg-[#1a1f2e] border border-slate-200 dark:border-white/10 rounded-lg shadow-lg z-50 py-1 flex flex-col gap-0.5">
            <div v-for="ws in workspaces" :key="ws" @click="selectWorkspace(ws)" :class="[
              'px-3 py-2 mx-1 text-[13px] rounded-md cursor-pointer transition-colors',
              currentWorkspace === ws
                ? 'bg-green-50 dark:bg-green-900/20 text-green-500 dark:text-green-400 font-medium'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
            ]">
              {{ ws }}
            </div>
            <div class="h-px bg-slate-100 dark:bg-white/5 my-1 mx-2" />
            <div
              class="px-3 py-2 mx-1 text-[13px] text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5 rounded-md cursor-pointer flex items-center gap-2 transition-colors">
              <span class="text-base leading-none">+</span> Create Workspace
            </div>
          </div>
        </Transition>

        <!-- Click-away -->
        <div v-if="workspaceDropdownOpen" class="fixed inset-0 z-40" @click="workspaceDropdownOpen = false" />
      </div>

      <!-- Nav Scroll Area -->
      <div class="flex-1 overflow-y-auto no-scrollbar px-3 mt-1 flex flex-col gap-3">
        <div v-for="(group, gIdx) in navGroups" :key="gIdx" class="flex flex-col gap-0.5">
          <!-- Group Heading -->
          <span v-if="group.heading"
            class="px-2.5 mb-1 mt-1 text-[10px] font-bold tracking-widest text-slate-400 dark:text-slate-600 uppercase">
            {{ group.heading }}
          </span>

          <!-- Nav Items -->
          <div v-for="item in group.items" :key="item.id" class="flex flex-col w-full">
            <!-- Item Row -->
            <div @click="handleItemClick(item)" :class="[
              'group flex items-center justify-between px-2.5 py-1.75 rounded-[8px] cursor-pointer transition-all duration-150 select-none',
              (isActive(item.route) || isChildActive(item.children))
                ? 'bg-green-50 dark:bg-green-900/15 text-green-500 dark:text-green-400'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-slate-200'
            ]">
              <div class="flex items-center gap-2.5">
                <component :is="item.icon" :class="[
                  'w-4 h-4 shrink-0 transition-colors',
                  (isActive(item.route) || isChildActive(item.children))
                    ? 'text-green-500 dark:text-green-400'
                    : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                ]" :stroke-width="1.5" aria-hidden="true" />
                <span class="text-[14px] font-medium truncate">{{ item.label }}</span>
              </div>

              <div class="flex items-center gap-1.5">
                <!-- Shortcut badge -->
                <kbd v-if="item.shortcut"
                  class="hidden group-hover:inline-flex items-center justify-center h-5 px-1.5 text-[10px] font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-md">
                  {{ item.shortcut }}
                </kbd>
                <!-- Badge count -->
                <span v-if="item.badge"
                  class="flex items-center justify-center min-w-5 h-5 px-1.5 text-[10px] font-semibold rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
                  {{ item.badge }}
                </span>
                <!-- Chevron for children -->
                <ChevronRight aria-hidden="true" v-if="item.children?.length" :class="[
                  'w-3.5 h-3.5 text-slate-300 dark:text-slate-600 transition-transform duration-200',
                  expandedMenus.has(item.id) ? 'rotate-90' : ''
                ]" :stroke-width="2" />
              </div>
            </div>

            <!-- Children (animated accordion) -->
            <div v-if="item.children?.length" :class="[
              'grid transition-[grid-template-rows,opacity] duration-300 ease-in-out',
              expandedMenus.has(item.id) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            ]">
              <div
                class="overflow-hidden min-h-0 relative flex flex-col gap-0.5 mt-0.5 ml-6 pl-3 border-l border-slate-100 dark:border-white/5">
                <div v-for="child in item.children" :key="child.route" @click="handleChildClick(child)" :class="[
                  'flex items-center gap-2 px-2 py-1.5 rounded-[6px] cursor-pointer transition-all text-[12.5px] font-medium select-none',
                  isActive(child.route)
                    ? 'text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/15'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                ]">
                  {{ child.label }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Section -->
      <div class="shrink-0 px-3 pb-3 pt-3 border-t border-slate-100 dark:border-white/5">
        <!-- Dark Mode Toggle -->
        <button @click="toggleTheme" type="button" aria-label="toggle-theme"
          class="w-full flex items-center gap-2.5 px-2.5 py-1.75 rounded-[8px] cursor-pointer transition-all duration-150 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-slate-200 mb-1">
          <component :is="isDark ? Sun : Moon" class="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500"
            :stroke-width="1.5" aria-hidden="true"/>
          <span class="text-[13px] font-medium">{{ isDark ? 'Light Mode' : 'Dark Mode' }}</span>
        </button>

        <!-- Sidebar Toggle (collapse) -->
        <button @click="emit('toggle')" type="button" aria-label="Collapse sidebar"
          class="w-full flex items-center gap-2.5 px-2.5 py-1.75 rounded-[8px] cursor-pointer transition-all duration-150 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-slate-200">
          <PanelLeftClose aria-hidden="true" class="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" :stroke-width="1.5" />
          <span class="text-[13px] font-medium">Collapse</span>
        </button>
      </div>
    </div>
  </aside>

  <!-- Search Modal (Cmd+K) -->
  <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0"
    enter-to-class="opacity-100" leave-active-class="transition duration-150 ease-in" leave-from-class="opacity-100"
    leave-to-class="opacity-0">
    <div v-if="isSearchOpen"
      class="fixed inset-0 z-200 flex items-start justify-center pt-[15vh] bg-black/20 dark:bg-black/40 backdrop-blur-sm px-4">
      <div class="absolute inset-0" @click="isSearchOpen = false" />
      <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100">
        <div v-if="isSearchOpen"
          class="relative w-full max-w-xl bg-white dark:bg-[#1a1f2e] border border-slate-200 dark:border-white/10 rounded-xl shadow-lg overflow-hidden">
          <form @submit.prevent="handleSearchSubmit">
            <div class="flex items-center px-4 border-b border-slate-100 dark:border-white/5">
              <Search aria-hidden="true" class="w-4.5 h-4.5 text-slate-400 mr-3 shrink-0" :stroke-width="1.5" />
              <input v-model="searchQuery" autofocus aria-label="Search products, pages, or actions"
                class="flex-1 bg-transparent py-4 outline-none text-[14px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600"
                placeholder="Search products, pages, or actions..." />
              <kbd @click="isSearchOpen = false"
                class="hidden sm:inline-flex items-center justify-center h-5 px-1.5 ml-2 text-[10px] font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-md cursor-pointer hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                ESC
              </kbd>
              <button type="button" @click="isSearchOpen = false" aria-label="Close search"
                class="ml-3 p-1 rounded-md text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                <X class="w-4.5 h-4.5" :stroke-width="1.5" aria-hidden="true" />
              </button>
            </div>
          </form>
          <div class="p-2 py-8 flex flex-col items-center justify-center">
            <Command aria-hidden="true" class="w-6 h-6 text-slate-300 dark:text-slate-600 mb-2" :stroke-width="1.5" />
            <p class="text-[13px] text-slate-400 dark:text-slate-500 font-medium">Type to search products or pages...
            </p>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
