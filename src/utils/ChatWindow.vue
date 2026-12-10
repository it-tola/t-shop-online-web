<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onBeforeUnmount, computed } from 'vue'
import MessageBubble from './MessageBubble.vue'
import type { SupportMessageResponse } from '../types/chat'
import { useChatStore } from '../stores/chat.store'
import { useAuthStore } from '../stores/auth.store'
import { orderNotificationService } from '../services/orderNotificationService'
import Logo from '../assets/tola-store.png'
import { ArrowLeft, User, Send, X, CornerUpLeft } from 'lucide-vue-next'

const chatStore = useChatStore()
const authStore = useAuthStore()

const props = withDefaults(defineProps<{
  showRightToggle?: boolean
  isRightOpen?: boolean
}>(), {
  showRightToggle: true,
  isRightOpen: true
})

const emit = defineEmits<{
  toggleRight: []
  back: []
}>()

const draft = ref('')
const messageContainer = ref<HTMLDivElement | null>(null)
let unsubscribeChat: (() => void) | null = null

const messages = computed(() => chatStore.messages)
const currentConvo = computed(() => chatStore.conversation)

const initials = computed(() => {
  const name = currentConvo.value?.requesterName || 'Customer'
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0]?.toUpperCase() ?? '')
    .join('') || 'C'
})

function scrollToBottom() {
  nextTick(() => {
    if (messageContainer.value) {
      messageContainer.value.scrollTop = messageContainer.value.scrollHeight
    }
  })
}

watch(() => messages.value.length, scrollToBottom)

const replyTarget = ref<SupportMessageResponse | null>(null)

function handleReply(message: SupportMessageResponse) {
  replyTarget.value = message
}

function clearReply() {
  replyTarget.value = null
}

async function handleSendMessage() {
  const text = draft.value.trim()
  if (!text) return

  draft.value = ''

  if (authStore.isAdmin) {
    if (chatStore.conversation?.conversationId) {
      await chatStore.sendAdminReply({
        conversationId: chatStore.conversation.conversationId,
        message: text
      })
    } else {
      console.warn('Cannot send admin reply: No active conversation ID set.')
    }
  } else {
    await chatStore.sendUserMessage(text)
  }

  clearReply()
  scrollToBottom()
}

function getStatusBadgeClass(status: string | undefined) {
  switch (status?.toUpperCase()) {
    case 'OPEN':
      return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'CLAIMED':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    case 'CLOSED':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}

onMounted(async () => {
  if (authStore.user?.id && authStore.isAuthenticated) {
    orderNotificationService.connect(authStore.user.id)
  }

  unsubscribeChat = orderNotificationService.onChatMessage(() => {
    scrollToBottom()
  })

  if (!authStore.isAdmin) {
    await chatStore.loadMyConversation()
  }
  scrollToBottom()
})

onBeforeUnmount(() => {
  if (unsubscribeChat) {
    unsubscribeChat()
    unsubscribeChat = null
  }
})
</script>

<template>
  <section class="flex flex-col h-full w-full min-h-0 overflow-hidden bg-slate-50/60 flex-1">
    <!-- Header Frame Bar -->
    <header class="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shrink-0 shadow-xs">
      <!-- Left: Identity Profile -->
      <div class="flex min-w-0 items-center gap-3">
        <!-- Back button on mobile to return to list -->
        <button
          type="button"
          @click="emit('back')"
          class="lg:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
          aria-label="Back to conversations"
        >
          <ArrowLeft class="w-5 h-5" />
        </button>

        <div class="relative shrink-0">
          <div
            v-if="authStore.isAdmin"
            class="h-10 w-10 rounded-full flex items-center justify-center text-xs font-bold text-white bg-gradient-to-tr from-[#14A44D] to-teal-600 shadow-xs"
          >
            {{ initials }}
          </div>
          <img
            v-else
            :src="Logo"
            alt="Store Logo"
            class="h-10 w-10 rounded-full object-cover ring-1 ring-slate-200 shadow-xs"
          />
          <span class="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
        </div>

        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <p class="truncate font-bold text-sm text-slate-800">
              {{ authStore.isAdmin ? (currentConvo?.requesterName || 'អតិថិជន (Customer)') : 'ផ្នែកសេវាកម្មអតិថិជន (TLK Support)' }}
            </p>
            <span
              v-if="authStore.isAdmin && currentConvo?.status"
              class="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border"
              :class="getStatusBadgeClass(currentConvo.status)"
            >
              {{ currentConvo.status }}
            </span>
          </div>
          <p class="truncate text-xs text-slate-400">
            {{ authStore.isAdmin ? `Ticket #${currentConvo?.conversationId?.slice(0, 8) || 'Active'} • ${messages.length} messages` : 'ឆ្លើយតបភ្លាមៗ • Online' }}
          </p>
        </div>
      </div>

      <!-- Right: Action / Toggle Panel -->
      <div class="flex items-center gap-1.5">
        <button
          v-if="props.showRightToggle"
          type="button"
          @click="emit('toggleRight')"
          :title="props.isRightOpen ? 'Hide Details' : 'Show Details'"
          class="btn btn-sm btn-ghost gap-1.5 text-xs text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          :class="props.isRightOpen ? 'bg-slate-100 text-[#14A44D]' : ''"
        >
          <User class="w-4 h-4 text-[#14A44D]" />
          <span class="hidden sm:inline">{{ authStore.isAdmin ? 'ព័ត៌មានអតិថិជន' : 'ព័ត៌មានជំនួយ' }}</span>
        </button>
      </div>
    </header>

    <!-- Messages Container Area -->
    <div ref="messageContainer" class="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-4 overscroll-contain no-scrollbar">
      <div class="flex justify-center">
        <span class="rounded-full bg-slate-200/60 px-3 py-0.5 text-[10px] font-medium text-slate-500 uppercase tracking-wide">
          {{ new Date().toLocaleDateString('km-KH', { weekday: 'short', month: 'short', day: 'numeric' }) }}
        </span>
      </div>

      <!-- Empty Messages State -->
      <div v-if="messages.length === 0" class="flex flex-col items-center justify-center py-16 text-center text-slate-400 space-y-2">
        <div class="h-12 w-12 rounded-full bg-emerald-50 text-[#14A44D] flex items-center justify-center">
          <CornerUpLeft class="w-6 h-6" />
        </div>
        <p class="text-sm font-semibold text-slate-600">ចាប់ផ្តើមការសន្ទនា</p>
        <p class="text-xs max-w-xs">ផ្ញើសារខាងក្រោមដើម្បីជជែកផ្ទាល់</p>
      </div>

      <MessageBubble
        v-for="m in messages"
        :key="m.messageId"
        :support-message-response="m"
        @reply="handleReply"
      />
    </div>

    <!-- Reply Banner Preview (if replyTarget is active) -->
    <div v-if="replyTarget" class="shrink-0 flex items-center justify-between border-t border-slate-200 bg-emerald-50/70 px-4 py-2 text-xs">
      <div class="flex items-center gap-2 truncate">
        <CornerUpLeft class="w-3.5 h-3.5 text-[#14A44D] shrink-0" />
        <span class="font-bold text-[#14A44D]">ឆ្លើយតបទៅ {{ replyTarget.senderName }}:</span>
        <span class="truncate text-slate-600 italic">"{{ replyTarget.message }}"</span>
      </div>
      <button @click="clearReply" class="text-slate-400 hover:text-slate-600 p-1" title="Cancel reply">
        <X class="w-3.5 h-3.5" />
      </button>
    </div>

    <!-- Pinned Typing Controller Deck Bar -->
    <form
      class="sticky bottom-0 z-10 shrink-0 flex items-center gap-2 border-t border-slate-200 bg-white px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
      @submit.prevent="handleSendMessage"
    >
      <input
        aria-label="Message"
        v-model="draft"
        type="text"
        placeholder="សរសេរសារនៅទីនេះ... (Type a message...)"
        class="input input-bordered h-11 flex-1 rounded-full border-slate-200 bg-slate-50 text-sm focus:border-[#14A44D] focus:bg-white focus:outline-none text-slate-800 placeholder:text-slate-400 px-4"
      />
      <button
        type="submit"
        class="btn btn-circle btn-sm border-none bg-[#14A44D] hover:bg-[#0f8a3f] text-white h-11 w-11 shrink-0 shadow-sm transition-transform active:scale-95"
        :disabled="!draft.trim() || chatStore.loading"
        aria-label="Send message"
      >
        <Send class="w-4 h-4 ml-0.5" />
      </button>
    </form>
  </section>
</template>
