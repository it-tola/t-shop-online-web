<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Conversation } from '../types/types'
import { Search, MessageSquare, Clock } from 'lucide-vue-next'

const props = defineProps<{
  conversations: Conversation[]
  activeId: string
}>()

const emit = defineEmits<{ select: [ id: string ] }>()

const searchQuery = ref('')
const filterTab = ref<'all' | 'open' | 'closed'>('all')

const filteredConversations = computed(() => {
  return props.conversations.filter(c => {
    // Filter by tab
    if (filterTab.value === 'open' && !c.unread) return false
    if (filterTab.value === 'closed' && c.unread) return false

    // Filter by search query
    if (!searchQuery.value.trim()) return true
    const q = searchQuery.value.trim().toLowerCase()
    return (
      c.name.toLowerCase().includes(q) ||
      (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
    )
  })
})

function formatTime(date: string): string {
  if (!date) return ''
  try {
    const d = new Date(date)
    const now = new Date()
    // If today, return 10:42 AM
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    // Else return e.g. Oct 19
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
  } catch {
    return date
  }
}

function getInitials(name: string): string {
  if (!name) return '?'
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0]?.toUpperCase() ?? '')
    .join('') || '?'
}
</script>

<template>
  <aside class="flex h-full w-full flex-col border-r border-slate-200 bg-white select-none">
    <!-- Header title -->
    <div class="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <MessageSquare aria-hidden="true" class="w-4 h-4 text-green-500" />
        <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">
          ការសន្ទនា (Conversations)
        </h2>
      </div>
      <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-green-500">
        {{ conversations.length }}
      </span>
    </div>

    <!-- Search input -->
    <div class="p-3 border-b border-slate-100">
      <div class="relative">
        <Search aria-hidden="true" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          aria-label="Search customers"
          v-model="searchQuery"
          type="search"
          placeholder="ស្វែងរកអតិថិជន... (Search)"
          class="w-full pl-9 pr-3 py-1.5 text-[14px] bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-green-500 focus:bg-white transition-all"
        />
      </div>
    </div>

    <!-- Filter Pills for Admin -->
    <div class="flex gap-1 px-3 py-2 border-b border-slate-100 bg-slate-50/50 text-[11px]">
      <button aria-label="view all"
        type="button"
        @click="filterTab = 'all'"
        class="px-2.5 py-1 rounded-md font-medium transition-colors"
        :class="filterTab === 'all' ? 'bg-white text-slate-800 font-bold' : 'text-slate-500 hover:text-slate-700'"
      >
        ទាំងអស់ (All)
      </button>
      <button aria-label="open"
        type="button"
        @click="filterTab = 'open'"
        class="px-2.5 py-1 rounded-md font-medium transition-colors"
        :class="filterTab === 'open' ? 'bg-amber-100 text-amber-500 font-bold' : 'text-slate-500 hover:text-slate-700'"
      >
        បើក (Open)
      </button>
      <button aria-label="close"
        type="button"
        @click="filterTab = 'closed'"
        class="px-2.5 py-1 rounded-md font-medium transition-colors"
        :class="filterTab === 'closed' ? 'bg-emerald-100 text-green-500 font-bold' : 'text-slate-500 hover:text-slate-700'"
      >
        បានដោះស្រាយ (Closed)
      </button>
    </div>

    <!-- Conversation list -->
    <ul class="flex-1 overflow-y-auto divide-y divide-slate-100 no-scrollbar">
      <li v-for="c in filteredConversations" :key="c.id">
        <button
          type="button"
          aria-label="select conversation"
          class="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-all hover:bg-slate-50 cursor-pointer relative"
          :class="c.id === activeId ? 'bg-emerald-50/60 border-l-4 border-green-500' : 'border-l-4 border-transparent'"
          @click="emit('select', c.id)"
        >
          <!-- Avatar -->
          <div class="relative shrink-0">
            <div
              v-if="c.avatar"
              class="w-10 h-10 rounded-full overflow-hidden ring-1 ring-slate-200"
            >
              <img fetchpriority="high" :src="c.avatar" :alt="c.name" class="w-full h-full object-cover" />
            </div>
            <div
              v-else
              class="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
              :class="c.id === activeId ? 'bg-green-500' : 'bg-slate-400'"
            >
              {{ getInitials(c.name) }}
            </div>
            <span
              v-if="c.unread"
              class="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-amber-500 ring-2 ring-white"
            ></span>
          </div>

          <!-- Content preview -->
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-1">
              <p
                class="truncate text-xs font-bold text-slate-800"
                :class="c.id === activeId ? 'text-green-500' : ''"
              >
                {{ c.name }}
              </p>
              <span class="shrink-0 text-[10px] text-slate-400 font-mono">
                {{ formatTime(c.createdAt) }}
              </span>
            </div>
            <p
              class="mt-1 truncate text-xs"
              :class="c.unread ? 'font-semibold text-slate-800' : 'text-slate-400'"
            >
              {{ c.lastMessage || 'មិនទាន់មានសារនៅឡើយ' }}
            </p>
          </div>
        </button>
      </li>

      <!-- Empty state -->
      <li v-if="filteredConversations.length === 0" class="py-12 px-4 text-center text-slate-400 text-xs">
        មិនមានការសន្ទនាត្រូវគ្នាទេ
      </li>
    </ul>
  </aside>
</template>
