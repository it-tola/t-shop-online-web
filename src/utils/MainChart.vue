<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import ChatSidebar from './ChatSidebar.vue'
import ChatWindow from './ChatWindow.vue'
import CustomerDetailPanel from './CustomerDetailPanel.vue'
import { useChatStore } from '../stores/chat.store'
import { useAuthStore } from '../stores/auth.store'

const chatStore = useChatStore()
const authStore = useAuthStore()

const activeId = ref('')
const mobilePane = ref<'list' | 'chat' | 'info'>('chat')
const isRightPanelOpen = ref(true)

const mappedConversations = computed(() => {
  if (!authStore.isAdmin) {
    if (chatStore.conversation) {
      const c = chatStore.conversation
      return [{
        id: c.conversationId,
        name: c.assignedAdminName || 'ផ្នែកសេវាកម្ម (Support Team)',
        avatar: '',
        lastMessage: c.lastMessage || 'ចាប់ផ្តើមជជែកជាមួយផ្នែកជំនួយ...',
        createdAt: c.lastMessageAt ?? '',
        unread: false,
        icon: 'user' as const
      }]
    }
    return [{
      id: 'support',
      name: 'ផ្នែកសេវាកម្ម (Support Team)',
      avatar: '',
      lastMessage: 'កំពុងតភ្ជាប់ទៅផ្នែកជំនួយ...',
      createdAt: '',
      unread: false,
      icon: 'user' as const
    }]
  }

  return chatStore.adminConversations.map(c => ({
    id: c.conversationId,
    name: c.requesterName || `អតិថិជន #${c.requesterId?.slice(0, 4) || ''}`,
    avatar: '',
    lastMessage: c.lastMessage || 'មិនទាន់មានសារនៅឡើយ',
    createdAt: c.lastMessageAt ?? '',
    unread: c.status === 'OPEN',
    icon: 'user' as const
  }))
})

async function selectConversation(id: string) {
  activeId.value = id
  mobilePane.value = 'chat'
  if (authStore.isAdmin) {
    await chatStore.selectConversation(id)
  }
}

function toggleRightPanel() {
  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
    mobilePane.value = mobilePane.value === 'info' ? 'chat' : 'info'
  } else {
    isRightPanelOpen.value = !isRightPanelOpen.value
  }
}

function handleMobileBack() {
  mobilePane.value = 'list'
}

onMounted(async () => {
  if (authStore.isAdmin) {
    await chatStore.loadAdminConversations()
    if (chatStore.adminConversations.length > 0) {
      const firstConvoId = chatStore.adminConversations[0].conversationId
      await selectConversation(firstConvoId)
    }
  } else {
    await chatStore.loadMyConversation()
    if (chatStore.conversation) {
      activeId.value = chatStore.conversation.conversationId
    } else {
      activeId.value = 'support'
    }
  }
})
</script>

<template>
  <!-- Outer container: fully fills the content viewport cleanly -->
  <div class="flex flex-col h-full w-full min-h-0 overflow-hidden bg-white flex-1">
    <!-- Mobile Tab Switcher (Visible only on screens < lg) -->
    <div class="flex border-b border-slate-200 bg-white lg:hidden shrink-0">
      <button
        v-for="tab in (['list', 'chat', 'info'] as const)"
        :key="tab"
        class="flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors border-b-2"
        :class="mobilePane === tab ? 'border-[#14A44D] text-[#14A44D]' : 'border-transparent text-slate-400 hover:text-slate-600'"
        @click="mobilePane = tab"
      >
        {{ tab === 'list' ? 'ការសន្ទនា (Chats)' : tab === 'chat' ? 'សារជជែក (Chat)' : (authStore.isAdmin ? 'អតិថិជន (User)' : 'ជំនួយ (Help)') }}
      </button>
    </div>

    <!-- 3-Column Clean Layout Matrix -->
    <div class="flex flex-1 min-h-0 w-full overflow-hidden relative">
      <!-- 1. Left Sidebar: Conversations List -->
      <div
        class="w-full lg:w-[320px] shrink-0 h-full flex flex-col min-h-0"
        :class="mobilePane === 'list' ? 'flex' : 'hidden lg:flex'"
      >
        <ChatSidebar
          :conversations="mappedConversations"
          :active-id="activeId"
          @select="selectConversation"
        />
      </div>

      <!-- 2. Middle: Live Messaging Column Window -->
      <div
        class="w-full min-w-0 flex-1 h-full flex flex-col min-h-0 no-scrollbar"
        :class="mobilePane === 'chat' ? 'flex' : 'hidden lg:flex'"
      >
        <ChatWindow
          :show-right-toggle="true"
          :is-right-open="isRightPanelOpen"
          @toggle-right="toggleRightPanel"
          @back="handleMobileBack"
        />
      </div>

      <!-- 3. Right: Clean Customer Detail & Ticket Info Panel (Collapsible) -->
      <div
        v-show="isRightPanelOpen"
        class="w-full lg:w-auto h-full flex flex-col min-h-0 transition-all duration-200"
        :class="mobilePane === 'info' ? 'flex' : 'hidden lg:flex'"
      >
        <CustomerDetailPanel
          :conversation="chatStore.conversation"
          :is-admin="authStore.isAdmin"
          @close="toggleRightPanel"
        />
      </div>
    </div>
  </div>
</template>