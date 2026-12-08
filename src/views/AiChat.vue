<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onUnmounted,
  h,
  type VNode,
  type Ref,
} from 'vue'
import { useRoute } from 'vue-router'
import logo from '../assets/LogoStore.png'
import { useAuthStore } from '../stores/auth.store'
import { useAiChatStore } from '../stores/aiChat.store'
import { streamAiChatMessage } from '../services/AiChat'
import type { ChatMessageDto, ChatSession } from '../types/AiChat'

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

type MessageRole = 'user' | 'assistant'

interface Message {
  id: string
  role: MessageRole
  content: string
  timestamp: Date
  isStreaming?: boolean
}

interface AttachedFile {
  name: string
  size: number
}

interface NavItem {
  id: string
  label: string
  icon: () => VNode
}

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const TYPING_SPEED_MS = 12
const TEXTAREA_MAX_HEIGHT = 192

const WRITING_STYLES = [
  'Writing Styles',
  'Professional',
  'Casual',
  'Academic',
  'Creative',
] as const

type WritingStyle = (typeof WRITING_STYLES)[number]

const EXAMPLE_PROMPTS = [
  'Recommend a moisturizer for dry, sensitive skin',
  'What products are best for reducing dark spots?',
  'Where is my order #1234?',
  'Compare two products and their key ingredients',
] as const
/* ------------------------------------------------------------------ */
/*  Icon builder (static, so we define outside setup when possible)  */
/* ------------------------------------------------------------------ */

const createIcon = (
  paths: { tag: string; attrs: Record<string, string> }[]
): (() => VNode) => {
  return () =>
    h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        class: 'w-5 h-5',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      },
      paths.map((p) => h(p.tag, p.attrs))
    )
}

/* ------------------------------------------------------------------ */
/*  Navigation config                                                 */
/* ------------------------------------------------------------------ */

const topNavItems: NavItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: createIcon([
      { tag: 'path', attrs: { d: 'm3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' } },
      { tag: 'polyline', attrs: { points: '9 22 9 12 15 12 15 22' } },
    ]),
  },
  {
    id: 'chat',
    label: 'Chat',
    icon: createIcon([
      { tag: 'path', attrs: { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' } },
    ]),
  },
  {
    id: 'history',
    label: 'History',
    icon: createIcon([
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
      { tag: 'polyline', attrs: { points: '12 6 12 12 16 14' } },
    ]),
  },
  {
    id: 'agent',
    label: 'Agents',
    icon: createIcon([
      { tag: 'rect', attrs: { width: '18', height: '12', x: '3', y: '6', rx: '2' } },
      { tag: 'circle', attrs: { cx: '9', cy: '12', r: '1' } },
      { tag: 'circle', attrs: { cx: '15', cy: '12', r: '1' } },
      { tag: 'path', attrs: { d: 'M12 2v4' } },
      { tag: 'path', attrs: { d: 'M12 18v4' } },
    ]),
  },
  {
    id: 'folder',
    label: 'Projects',
    icon: createIcon([
      {
        tag: 'path',
        attrs: {
          d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L8.6 3.3A2 2 0 0 0 6.93 2H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2z',
        },
      },
    ]),
  },
  {
    id: 'share',
    label: 'Shared',
    icon: createIcon([
      { tag: 'circle', attrs: { cx: '18', cy: '5', r: '3' } },
      { tag: 'circle', attrs: { cx: '6', cy: '12', r: '3' } },
      { tag: 'circle', attrs: { cx: '18', cy: '19', r: '3' } },
      { tag: 'line', attrs: { x1: '8.59', x2: '15.42', y1: '13.51', y2: '17.49' } },
      { tag: 'line', attrs: { x1: '15.41', x2: '8.59', y1: '6.51', y2: '10.49' } },
    ]),
  },
  {
    id: 'database',
    label: 'Knowledge Base',
    icon: createIcon([
      { tag: 'ellipse', attrs: { cx: '12', cy: '5', rx: '9', ry: '3' } },
      { tag: 'path', attrs: { d: 'M3 5V19A9 3 0 0 0 21 19V5' } },
      { tag: 'path', attrs: { d: 'M3 12A9 3 0 0 0 21 12' } },
    ]),
  },
]

const bottomNavItems: NavItem[] = [
  {
    id: 'support',
    label: 'Support',
    icon: createIcon([
      {
        tag: 'path',
        attrs: {
          d: 'M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3',
        },
      },
    ]),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: createIcon([
      { tag: 'path', attrs: { d: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z' } },
      { tag: 'path', attrs: { d: 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z' } },
    ]),
  },
]

/* ------------------------------------------------------------------ */
/*  Composable: useTimeOfDay                                          */
/* ------------------------------------------------------------------ */

function useTimeOfDay() {
  return computed(() => {
    const hour = new Date().getHours()
    if (hour < 4 || hour >= 22) return 'Night'
    if (hour < 12) return 'Morning'
    if (hour < 17) return 'Afternoon'
    return 'Evening'
  })
}

/* ------------------------------------------------------------------ */
/*  Composable: useAutoScroll                                         */
/* ------------------------------------------------------------------ */

function useAutoScroll(containerRef: Ref<HTMLDivElement | null>) {
  const shouldScroll = ref(true)

  const scroll = () => {
    nextTick(() => {
      const el = containerRef.value
      if (!el || !shouldScroll.value) return
      el.scrollTop = el.scrollHeight
    })
  }

  const handleScroll = () => {
    const el = containerRef.value
    if (!el) return
    const threshold = 50
    shouldScroll.value = el.scrollTop + el.clientHeight >= el.scrollHeight - threshold
  }

  return { scroll, handleScroll }
}

/* ------------------------------------------------------------------ */
/*  Composable: useTypewriter                                         */
/* ------------------------------------------------------------------ */

function useTypewriter() {
  const activeMessageId = ref<string | null>(null)
  const displayedContent = ref('')
  let intervalId: ReturnType<typeof setInterval> | null = null
  let abortController: AbortController | null = null

  const cleanup = () => {
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
    abortController = null
  }

  const type = async (
    fullText: string,
    messageId: string,
    onUpdate: (text: string) => void,
    speed = TYPING_SPEED_MS
  ): Promise<void> => {
    cleanup()
    abortController = new AbortController()
    const signal = abortController.signal

    return new Promise((resolve) => {
      activeMessageId.value = messageId
      displayedContent.value = ''
      let index = 0

      intervalId = setInterval(() => {
        if (signal.aborted) {
          cleanup()
          resolve()
          return
        }

        if (index < fullText.length) {
          displayedContent.value += fullText[index]
          onUpdate(displayedContent.value)
          index++
        } else {
          cleanup()
          activeMessageId.value = null
          resolve()
        }
      }, speed)
    })
  }

  const abort = () => {
    abortController?.abort()
    cleanup()
    activeMessageId.value = null
  }

  onUnmounted(cleanup)

  return { activeMessageId, type, abort }
}

/* ------------------------------------------------------------------ */
/*  Setup                                                             */
/* ------------------------------------------------------------------ */

const route = useRoute()
const userStore = useAuthStore()
const aiChatStore = useAiChatStore()

const isMobileMenuOpen = ref(false)
const activeNav = ref('chat')
const citationEnabled = ref(true)
const selectedStyle = ref<WritingStyle>('Writing Styles')
const isLoadingSession = ref(false)
const errorMessage = ref<string | null>(null)

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const messagesContainer = ref<HTMLDivElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const messages = ref<Message[]>([])
const isProcessing = ref(false)
const attachedFiles = ref<AttachedFile[]>([])
const currentSessionId = ref<string | null>(null)
const messageInput = ref('')
const failedAvatarUrl = ref<string | null>(null)

const timeOfDay = useTimeOfDay()
const { scroll: scrollToBottom, handleScroll } = useAutoScroll(messagesContainer)
const { activeMessageId: typingMessageId, type: typeOutMessage, abort: abortTypewriter } = useTypewriter()

/* ------------------------------------------------------------------ */
/*  Computed                                                          */
/* ------------------------------------------------------------------ */

const fullName = computed(() => {
  const u = userStore.user
  return u ? `${u.firstName} ${u.lastName}` : 'Guest'
})

const profileAvatar = computed(() => userStore.userAvatar || userStore.user?.avatar || null)

function handleAvatarError() {
  if (profileAvatar.value) failedAvatarUrl.value = profileAvatar.value
}

const isSendDisabled = computed(() => !messageInput.value.trim() || isProcessing.value)

const hasMessages = computed(() => messages.value.length > 0)

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function generateId(): string {
  return crypto.randomUUID()
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function mapDtoToMessage(dto: ChatMessageDto): Message {
  return {
    id: dto.id,
    role: dto.role === 'USER' ? 'user' : 'assistant',
    content: dto.message,
    timestamp: new Date(dto.createdAt),
  }
}

function adjustTextareaHeight() {
  nextTick(() => {
    const el = textareaRef.value
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, TEXTAREA_MAX_HEIGHT)}px`
  })
}

function clearError() {
  errorMessage.value = null
}

/* ------------------------------------------------------------------ */
/*  File Handling                                                     */
/* ------------------------------------------------------------------ */

function handleFileSelect(event: Event) {
  clearError()
  const target = event.target as HTMLInputElement
  if (!target.files?.length) return

  const newFiles: AttachedFile[] = []

  for (const file of Array.from(target.files)) {
    if (file.size > MAX_FILE_SIZE) {
      errorMessage.value = `File "${file.name}" exceeds 10 MB limit.`
      continue
    }
    newFiles.push({ name: file.name, size: file.size })
  }

  attachedFiles.value.push(...newFiles)

  // Reset input so the same file can be selected again
  target.value = ''
}

function removeFile(index: number) {
  attachedFiles.value.splice(index, 1)
}

/* ------------------------------------------------------------------ */
/*  Session Management                                                */
/* ------------------------------------------------------------------ */

async function loadSession(sessionId: string) {
  isLoadingSession.value = true
  clearError()

  try {
    const dtos = await aiChatStore.handleGetAiChatMessages(sessionId)
    messages.value = dtos.map(mapDtoToMessage)
    currentSessionId.value = sessionId
    scrollToBottom()
  } catch (err) {
    currentSessionId.value = null
    messages.value = []
    aiChatStore.selectedSessionId = null
    errorMessage.value = 'This conversation is unavailable. Your history has been refreshed.'
    console.error('Failed to load session:', err)
    await loadHistoryPage(aiChatStore.historyPage)
  } finally {
    isLoadingSession.value = false
  }
}

async function loadHistoryPage(page = 0) {
  try {
    await aiChatStore.loadHistory(page)
  } catch (err) {
    errorMessage.value = 'Unable to load chat history. Please try again.'
    console.error('Failed to load chat history:', err)
  }
}

async function selectHistorySession(session: ChatSession) {
  activeNav.value = 'chat'
  isMobileMenuOpen.value = false
  await loadSession(session.id)
}

async function openHistory() {
  activeNav.value = 'history'
  isMobileMenuOpen.value = false
  if (!aiChatStore.historyLoaded) await loadHistoryPage(0)
}

function startNewChat() {
  activeNav.value = 'chat'
  currentSessionId.value = null
  aiChatStore.selectedSessionId = null
  aiChatStore.messages = []
  messages.value = []
  clearError()
  isMobileMenuOpen.value = false
}

onMounted(async () => {
  await loadHistoryPage(0)
  const sessionId = route.params.sessionId as string | undefined
  if (sessionId) {
    await loadSession(sessionId)
  }
})

/* ------------------------------------------------------------------ */
/*  Chat Actions                                                      */
/* ------------------------------------------------------------------ */

function selectExample(text: string) {
  messageInput.value = text
  adjustTextareaHeight()
  textareaRef.value?.focus()
}

function handleEnterKey(event: KeyboardEvent) {
  if (event.shiftKey) return
  event.preventDefault()
  void handleSubmit()
}

async function handleSubmit() {
  const text = messageInput.value.trim()
  if (!text || isProcessing.value) return

  clearError()

  // Add user message
  const userMsg: Message = {
    id: generateId(),
    role: 'user',
    content: text,
    timestamp: new Date(),
  }
  messages.value.push(userMsg)

  // Reset input
  messageInput.value = ''
  adjustTextareaHeight()
  attachedFiles.value = []
  isProcessing.value = true
  scrollToBottom()

  try {
    // Streaming requires a pre-existing session so every prompt is attached to the same history.
    if (!currentSessionId.value) {
      const session = await aiChatStore.createSession()
      currentSessionId.value = session.id
    }

    const aiMsgId = generateId()
    const aiMsg: Message = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    }
    messages.value.push(aiMsg)
    scrollToBottom()

    // Read the POST response incrementally and append text as the server sends it.
    let streamedText = ''
    await streamAiChatMessage({ message: text, sessionId: currentSessionId.value }, (chunk) => {
      streamedText += chunk
      const msg = messages.value.find((m) => m.id === aiMsgId)
      if (msg) msg.content = streamedText
      scrollToBottom()
    })

    const finalMsg = messages.value.find((m) => m.id === aiMsgId)
    if (finalMsg) {
      finalMsg.isStreaming = false
    }

    await loadHistoryPage(aiChatStore.historyPage)
  } catch (err) {
    console.error('Chat error:', err)
    const partial = [...messages.value].reverse().find((message) => message.role === 'assistant' && message.isStreaming)
    if (partial) {
      partial.isStreaming = false
      if (!partial.content) messages.value.splice(messages.value.indexOf(partial), 1)
    }
    errorMessage.value = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
    scrollToBottom()
  } finally {
    isProcessing.value = false
  }
}

/* ------------------------------------------------------------------ */
/*  Watchers                                                          */
/* ------------------------------------------------------------------ */

// Only scroll when message count changes, not on every deep mutation
watch(() => messages.value.length, scrollToBottom)

watch(() => userStore.userId, (nextId, previousId) => {
  if (previousId && nextId !== previousId) {
    aiChatStore.clear()
    currentSessionId.value = null
    messages.value = []
    activeNav.value = 'chat'
  }
})

watch(messageInput, adjustTextareaHeight, { flush: 'post' })
</script>

<template>
  <div
    class="w-full h-screen flex flex-col md:flex-row bg-slate-50/60 text-slate-800 font-sans antialiased overflow-hidden">
    <!-- Mobile Header -->
    <header
      class="md:hidden flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-md border-b border-slate-200/60 shrink-0 sticky top-0 z-30">
      <span class="font-semibold text-slate-800 text-sm tracking-tight">Assistant</span>
      <button class="btn btn-ghost btn-sm btn-square text-slate-600 hover:bg-slate-100"
        aria-label="Toggle navigation menu" @click="isMobileMenuOpen = !isMobileMenuOpen">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
    </header>

    <!-- Sidebar -->
    <aside :class="[
      'fixed inset-y-0 left-0 z-50 w-16 bg-white border-r border-slate-200/60 flex flex-col justify-between py-5 px-2 transition-transform duration-300 ease-out md:translate-x-0 md:static shrink-0',
      isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:shadow-none',
    ]">
      <!-- Top Nav -->
      <nav class="flex flex-col items-center gap-2" aria-label="Primary navigation">
        <button v-for="item in topNavItems" :key="item.id" :class="[
          'relative p-2.5 rounded-xl transition-all duration-200 group flex items-center justify-center',
          activeNav === item.id
            ? 'text-purple-600 bg-purple-50/80 font-medium'
            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100/70',
        ]" :title="item.label" :aria-current="activeNav === item.id ? 'page' : undefined" @click="item.id === 'chat' ? startNewChat() : item.id === 'history' ? openHistory() : activeNav = item.id">
          <component :is="item.icon" class="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
          <span v-if="activeNav === item.id"
            class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-purple-600 rounded-r-full" />
          <span
            class="absolute left-14 bg-slate-800 text-white text-[10px] font-medium px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 hidden md:block">
            {{ item.label }}
          </span>
        </button>
      </nav>

      <!-- Bottom Nav -->
      <nav class="flex flex-col items-center gap-2 pt-4 border-t border-slate-100" aria-label="Secondary navigation">
        <button v-for="item in bottomNavItems" :key="item.id" :class="[
          'relative p-2.5 rounded-xl transition-all duration-200 group flex items-center justify-center',
          activeNav === item.id
            ? 'text-purple-600 bg-purple-50/80'
            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100/70',
        ]" :title="item.label" @click="activeNav = item.id">
          <component :is="item.icon" class="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
          <span
            class="absolute left-14 bg-slate-800 text-white text-[10px] font-medium px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 hidden md:block">
            {{ item.label }}
          </span>
        </button>
      </nav>
    </aside>

    <!-- Mobile Overlay -->
    <Transition name="fade">
      <div v-if="isMobileMenuOpen" class="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 md:hidden"
        aria-hidden="true" @click="isMobileMenuOpen = false" />
    </Transition>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col max-w-4xl mx-auto w-full min-h-0 h-full overflow-hidden relative no-scrollbar">
      <section v-if="activeNav === 'history'" class="flex-1 min-h-0 overflow-y-auto p-4 sm:p-8" aria-label="Chat history">
        <div class="max-w-3xl mx-auto">
          <div class="flex items-center justify-between gap-3 mb-6">
            <div>
              <h1 class="text-xl font-semibold text-slate-900">Chat history</h1>
              <p class="text-sm text-slate-500 mt-1">Your recent conversations</p>
            </div>
            <button class="btn btn-sm rounded-lg bg-purple-600 text-white border-0 hover:bg-purple-700" @click="startNewChat">New chat</button>
          </div>
          <div v-if="aiChatStore.historyLoading" class="py-12 text-center text-sm text-slate-500" role="status">Loading conversations…</div>
          <div v-else-if="aiChatStore.sessions.length" class="space-y-2">
            <button v-for="session in aiChatStore.sessions" :key="session.id"
              class="w-full text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-purple-300 hover:bg-purple-50/40 transition-colors"
              @click="selectHistorySession(session)">
              <span class="block font-medium text-sm text-slate-800 truncate">{{ session.title || 'New conversation' }}</span>
              <span class="block text-xs text-slate-400 mt-1">{{ new Date(session.lastMessageAt || session.lastActivityAt || session.updatedAt || session.createdAt).toLocaleString() }}</span>
            </button>
          </div>
          <div v-else class="py-12 text-center text-sm text-slate-500">No conversations yet.</div>
          <div v-if="aiChatStore.historyTotalPages > 1" class="flex justify-between items-center mt-5">
            <button class="btn btn-sm" :disabled="aiChatStore.historyPage <= 0 || aiChatStore.historyLoading" @click="loadHistoryPage(aiChatStore.historyPage - 1)">Previous</button>
            <span class="text-xs text-slate-500">Page {{ aiChatStore.historyPage + 1 }} of {{ aiChatStore.historyTotalPages }}</span>
            <button class="btn btn-sm" :disabled="aiChatStore.historyPage + 1 >= aiChatStore.historyTotalPages || aiChatStore.historyLoading" @click="loadHistoryPage(aiChatStore.historyPage + 1)">Next</button>
          </div>
        </div>
      </section>
      <!-- Loading State -->
      <div v-else-if="isLoadingSession" class="flex-1 flex items-center justify-center" role="status"
        aria-label="Loading chat history">
        <div class="flex gap-1.5">
          <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 0ms" />
          <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 150ms" />
          <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 300ms" />
        </div>
      </div>

      <!-- Chat Messages -->
      <div v-else-if="hasMessages" ref="messagesContainer"
        class="flex-1 overflow-y-auto custom-scrollbar px-1 sm:px-6 md:px-8 py-6 space-y-6 pb-32 md:pb-6 no-scrollbar"
        @scroll="handleScroll">
        <TransitionGroup name="message" tag="div" class="space-y-6">
          <div v-for="msg in messages" :key="msg.id" class="flex gap-3 animate-in"
            :class="msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'">
            <div class="flex items-end gap-2 mb-4" :class="msg.role === 'user' ? 'justify-end' : 'justify-start'">
              <!-- AI Avatar -->
              <div v-if="msg.role !== 'user'"
                class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-gradient-to-br from-purple-500 to-indigo-600 text-white">
                <!-- AI SVG -->
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2">
                  <path
                    d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z" />
                </svg>
              </div>

              <!-- Bubble -->
              <div class="min-w-0 max-w-[80%] sm:max-w-[70%] rounded-xl px-4 py-3 bg-white border border-slate-200 shadow-sm">
                <p class="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{{ msg.content }}</p>

                <div class="text-[10px] mt-2 opacity-60" :class="msg.role === 'user' ? 'text-right' : 'text-left'">
                  {{ formatTime(msg.timestamp) }}
                </div>
              </div>

              <!-- User Avatar -->
              <div v-if="msg.role === 'user'"
                class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-gradient-to-br from-slate-700 to-slate-900 text-white">
                <img v-if="profileAvatar && failedAvatarUrl !== profileAvatar" :src="profileAvatar" :alt="`${fullName} profile`"
                  class="w-full h-full rounded-full object-cover" @error="handleAvatarError" />
                <svg v-else xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
            </div>

          </div>
        </TransitionGroup>

        <!-- Typing Indicator -->
        <div v-if="isProcessing && !typingMessageId" class="flex gap-3" aria-label="AI is typing">
          <div
            class="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shrink-0 shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="2">
              <path
                d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z" />
            </svg>
          </div>
          <div class="bg-white border border-slate-200/80 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
            <div class="flex gap-1.5">
              <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 0ms" />
              <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 150ms" />
              <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 300ms" />
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else
        class="flex-1 flex flex-col items-center justify-start pt-8 sm:pt-12 p-4 sm:p-6 md:p-8 overflow-y-auto custom-scrollbar pb-36 md:pb-8">
        <div class="text-center mb-8 flex flex-col items-center shrink-0">
          <img fetchpriority="high" class="rounded-full object-cover h-20 w-20 shrink-0 block" :src="logo" alt="Logo" />
          <h1 class="text-2xl sm:text-3xl font-semibold text-slate-800 mb-1.5 tracking-tight mt-4">
            Good {{ timeOfDay }}, <span class="font-bold text-slate-900">{{ fullName }}</span>
          </h1>
          <h2 class="text-sm font-semibold tracking-tight text-slate-700">Where should we begin?</h2>
        </div>

        <div class="w-full shrink-0 max-w-2xl">
          <p class="text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-3 px-1">
            Get Started with an example below
          </p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button v-for="(prompt, index) in EXAMPLE_PROMPTS" :key="index"
              class="bg-white hover:bg-purple-50/40 border border-slate-200/70 hover:border-purple-200 rounded-xl p-4 flex flex-col justify-between h-28 cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md hover:-translate-y-0.5 group text-left"
              @click="selectExample(prompt)">
              <p
                class="text-xs text-slate-600 font-medium leading-relaxed group-hover:text-slate-900 transition-colors">
                {{ prompt }}
              </p>
              <div
                class="flex items-center justify-between text-slate-400 group-hover:text-purple-600 transition-colors pt-2">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M8 6 2 12l6 6" />
                  <path d="M16 6l6 6-6 6" />
                </svg>
                <svg xmlns="http://www.w3.org/2000/svg"
                  class="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-0.5"
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                  stroke-linejoin="round">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </div>
            </button>
          </div>
        </div>
      </div>

      <!-- Input Area -->
      <div
        class="shrink-0 p-3 sm:p-4 md:p-6 lg:p-8 bg-gradient-to-t from-slate-50/60 to-transparent fixed bottom-0 left-0 right-0 md:relative z-20 md:z-auto md:bg-transparent">
        <!-- Error Banner -->
        <Transition name="fade">
          <div v-if="errorMessage"
            class="max-w-4xl mx-auto mb-3 bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between"
            role="alert">
            <span class="font-medium">{{ errorMessage }}</span>
            <button class="text-red-500 hover:text-red-700" aria-label="Dismiss error" @click="clearError">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        </Transition>

        <div
          class="max-w-4xl mx-auto w-full bg-white rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-200/50 p-4 transition-all duration-200 mb-16"
          :class="{ 'ring-2 ring-purple-500/20': messageInput.length > 0 }">
          <div class="flex items-start gap-3 mb-3">
            <div class="p-1 text-purple-600 mt-0.5 shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path
                  d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z" />
              </svg>
            </div>
            <textarea ref="textareaRef" v-model="messageInput" rows="1" :placeholder="hasMessages
              ? 'Continue the conversation...'
              : 'Ask AI a question or make a request...'
              "
              class="w-full bg-transparent resize-none outline-none text-slate-800 placeholder-slate-400 text-sm sm:text-base leading-relaxed max-h-48 min-h-[24px]"
              @input="adjustTextareaHeight" @keydown.enter.prevent="handleEnterKey" />
          </div>

          <!-- File Attachments -->
          <div v-if="attachedFiles.length > 0" class="flex flex-wrap gap-2 mb-3">
            <div v-for="(file, idx) in attachedFiles" :key="file.name + idx"
              class="flex items-center gap-2 bg-purple-50 text-purple-700 text-xs px-3 py-1.5 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2">
                <path
                  d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
              <span class="font-medium truncate max-w-[120px]">{{ file.name }}</span>
              <button class="hover:text-purple-900 transition-colors" aria-label="Remove file" @click="removeFile(idx)">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Toolbar -->
        <div
  class="flex flex-nowrap items-center justify-between gap-2 pt-3 border-t border-slate-100 w-full overflow-x-auto"
>
  <!-- Left side -->
  <div class="flex flex-nowrap items-center gap-2 min-w-0 shrink">
    <input
      ref="fileInput"
      type="file"
      multiple
      class="hidden"
      @change="handleFileSelect"
    />

    <!-- Attach -->
    <button
      class="btn btn-sm min-h-0 h-8 shrink-0 bg-slate-50 hover:bg-slate-100 border-slate-200 rounded-full font-medium text-slate-600 text-xs px-3 transition-colors"
      @click="fileInput?.click()"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-3.5 h-3.5 text-slate-500 mr-1.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"
        />
      </svg>

      <span class="hidden sm:inline">Attach</span>
    </button>

    <!-- Style -->
    <div class="dropdown dropdown-top shrink-0">
      <label
        tabindex="0"
        class="btn btn-sm min-h-0 h-8 bg-slate-50 hover:bg-slate-100 border-slate-200 rounded-full font-medium text-slate-600 text-xs px-3 flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <span class="max-w-[70px] truncate">
          {{ selectedStyle }}
        </span>

        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-3.5 h-3.5 text-slate-400 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </label>

      <ul
        tabindex="0"
        class="dropdown-content z-[10] menu p-1.5 shadow-xl bg-white rounded-xl w-44 border border-slate-100 text-xs mb-1"
      >
        <li v-for="style in WRITING_STYLES" :key="style">
          <a
            :class="[
              'rounded-lg py-2',
              selectedStyle === style
                ? 'bg-purple-50 text-purple-600 font-medium'
                : 'hover:bg-slate-50',
            ]"
            @click="selectedStyle = style"
          >
            {{ style }}
          </a>
        </li>
      </ul>
    </div>

    <!-- Character count -->
    <span
      v-if="messageInput.length > 0"
      class="text-[10px] text-slate-400 tabular-nums shrink-0"
    >
      {{ messageInput.length }}
    </span>
  </div>

  <!-- Right side -->
  <div class="flex flex-nowrap items-center gap-2 shrink-0">
    <!-- Citation -->
    <label class="label cursor-pointer gap-1.5 p-0 select-none">
      <span class="label-text text-xs text-slate-500 font-medium hidden sm:inline">
        Citation
      </span>

      <input
        v-model="citationEnabled"
        type="checkbox"
        class="toggle toggle-xs border-green-600 bg-green-600 checked:bg-green-600 checked:border-green-600"
      />
    </label>

    <!-- Send -->
    <button
      :disabled="isSendDisabled"
      :aria-label="isProcessing ? 'AI is responding' : 'Send message'"
      :class="[
        'btn btn-sm btn-square rounded-xl transition-all duration-200 border-none shadow-sm shrink-0',
        !isSendDisabled
          ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-500/20 hover:scale-105 active:scale-95'
          : 'bg-slate-100 text-slate-300 cursor-not-allowed',
      ]"
      @click="handleSubmit"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </svg>
    </button>
  </div>
</div>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.message-enter-active,
.message-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.message-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.98);
}

.message-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

.animate-in {
  animation: animateIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

@keyframes animateIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-bounce {
  animation: bounce 1.4s infinite ease-in-out both;
}

@keyframes bounce {

  0%,
  80%,
  100% {
    transform: scale(0.6);
    opacity: 0.5;
  }

  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* Tabular nums for character counter */
.tabular-nums {
  font-variant-numeric: tabular-nums;
}
</style>
