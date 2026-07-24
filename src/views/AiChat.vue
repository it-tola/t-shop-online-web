<script setup lang="ts">
import { ref, h, nextTick, computed, watch } from 'vue'
import logo from '../assets/LogoStore.png'
import { useAuthStore } from '../stores/auth.store'

const userStore = useAuthStore()

const fullName = computed(() => {
  if (userStore.user) {
    return `${userStore.user.firstName} ${userStore.user.lastName}`
  }
  return 'profile.guestUser'
})

// Types
interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface AttachedFile {
  name: string
  size: number
}

// State
const isMobileMenuOpen = ref(false)
const activeNav = ref('home')
const promptText = ref('')
const citationEnabled = ref(true)
const selectedStyle = ref('Writing Styles')
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const messagesContainer = ref<HTMLDivElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const messages = ref<Message[]>([])
const isTyping = ref(false)
const attachedFiles = ref<AttachedFile[]>([])

const writingStyles = ['Writing Styles', 'Professional', 'Casual', 'Academic', 'Creative']

const timeOfDay = computed(() => {
  const hour = new Date().getHours()
  
  if (hour < 4 || hour >= 22) return 'Night'     // 10:00 PM to 3:59 AM
  if (hour < 12) return 'Morning'                 // 4:00 AM to 11:59 AM
  if (hour < 17) return 'Afternoon'               // 12:00 PM to 4:59 PM
  return 'Evening'                                // 5:00 PM to 9:59 PM
})

// Icon Renderer Helper
const createIcon = (paths: { tag: string; attrs: Record<string, string> }[]) => {
  return () => h('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    class: 'w-5 h-5',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  }, paths.map(p => h(p.tag, p.attrs)))
}

// Navigation
const topNavItems = [
  { id: 'home', label: 'Home', icon: createIcon([{ tag: 'path', attrs: { d: 'm3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' } }, { tag: 'polyline', attrs: { points: '9 22 9 12 15 12 15 22' } }]) },
  { id: 'chat', label: 'Chat', icon: createIcon([{ tag: 'path', attrs: { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' } }]) },
  { id: 'history', label: 'History', icon: createIcon([{ tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } }, { tag: 'polyline', attrs: { points: '12 6 12 12 16 14' } }]) },
  { id: 'agent', label: 'Agents', icon: createIcon([{ tag: 'rect', attrs: { width: '18', height: '12', x: '3', y: '6', rx: '2' } }, { tag: 'circle', attrs: { cx: '9', cy: '12', r: '1' } }, { tag: 'circle', attrs: { cx: '15', cy: '12', r: '1' } }, { tag: 'path', attrs: { d: 'M12 2v4' } }, { tag: 'path', attrs: { d: 'M12 18v4' } }]) },
  { id: 'folder', label: 'Projects', icon: createIcon([{ tag: 'path', attrs: { d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L8.6 3.3A2 2 0 0 0 6.93 2H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2z' } }]) },
  { id: 'share', label: 'Shared', icon: createIcon([{ tag: 'circle', attrs: { cx: '18', cy: '5', r: '3' } }, { tag: 'circle', attrs: { cx: '6', cy: '12', r: '3' } }, { tag: 'circle', attrs: { cx: '18', cy: '19', r: '3' } }, { tag: 'line', attrs: { x1: '8.59', x2: '15.42', y1: '13.51', y2: '17.49' } }, { tag: 'line', attrs: { x1: '15.41', x2: '8.59', y1: '6.51', y2: '10.49' } }]) },
  { id: 'database', label: 'Knowledge Base', icon: createIcon([{ tag: 'ellipse', attrs: { cx: '12', cy: '5', rx: '9', ry: '3' } }, { tag: 'path', attrs: { d: 'M3 5V19A9 3 0 0 0 21 19V5' } }, { tag: 'path', attrs: { d: 'M3 12A9 3 0 0 0 21 12' } }]) }
]

const bottomNavItems = [
  { id: 'support', label: 'Support', icon: createIcon([{ tag: 'path', attrs: { d: 'M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3' } }]) },
  { id: 'settings', label: 'Settings', icon: createIcon([{ tag: 'path', attrs: { d: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z' } }, { tag: 'path', attrs: { d: 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z' } }]) }
]

const examples = [
  { title: 'Write a to-do list for a personal project', icon: createIcon([{ tag: 'path', attrs: { d: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' } }, { tag: 'circle', attrs: { cx: '12', cy: '7', r: '4' } }]) },
  { title: 'Generate an email to reply to a job offer', icon: createIcon([{ tag: 'rect', attrs: { width: '20', height: '16', x: '2', y: '4', rx: '2' } }, { tag: 'path', attrs: { d: 'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7' } }]) },
  { title: 'Summarize this article in one paragraph', icon: createIcon([{ tag: 'path', attrs: { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' } }]) },
  { title: 'How does AI work in a technical capacity', icon: createIcon([{ tag: 'polyline', attrs: { points: '16 18 22 12 16 6' } }, { tag: 'polyline', attrs: { points: '8 6 2 12 8 18' } }]) }
]

// Auto-resize textarea
const adjustTextareaHeight = () => {
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.style.height = 'auto'
      textareaRef.value.style.height = `${Math.min(textareaRef.value.scrollHeight, 192)}px`
    }
  })
}

// Scroll to bottom of messages
const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

// Watch messages and scroll
watch(messages, scrollToBottom, { deep: true })
watch(isTyping, scrollToBottom)

// File handling
const handleFileSelect = (e: Event) => {
  const target = e.target as HTMLInputElement
  if (target.files) {
    for (const file of Array.from(target.files)) {
      attachedFiles.value.push({ name: file.name, size: file.size })
    }
  }
  if (fileInput.value) fileInput.value.value = ''
}

const removeFile = (idx: number) => {
  attachedFiles.value.splice(idx, 1)
}

// Format time
const formatTime = (date: Date) => {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// Keyboard handling
const handleEnterKey = (e: KeyboardEvent) => {
  if (e.shiftKey) {
    return
  }
  e.preventDefault()
  handleSubmit()
}

// Select example
const selectExample = (text: string) => {
  promptText.value = text
  adjustTextareaHeight()
  textareaRef.value?.focus()
}

// Submit handler
const handleSubmit = async () => {
  const text = promptText.value.trim()
  if (!text || isTyping.value) return

  const userMsg: Message = {
    id: crypto.randomUUID(),
    role: 'user',
    content: text,
    timestamp: new Date()
  }
  messages.value.push(userMsg)

  promptText.value = ''
  adjustTextareaHeight()
  attachedFiles.value = []

  isTyping.value = true

  setTimeout(() => {
    isTyping.value = false
    const responses = [
      "That's a great question! Let me help you with that. Based on what you're asking, I'd suggest breaking this down into a few key steps...",
      "I understand what you're looking for. Here's my take on this: The most effective approach would be to start with the fundamentals and then build up from there.",
      "Interesting request! I've analyzed this and here's what I think would work best for your situation. Let me know if you'd like me to elaborate on any part.",
      "Thanks for asking! Here's a comprehensive response that should address your needs. I've structured it to be as actionable as possible."
    ]
    const aiMsg: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: responses[Math.floor(Math.random() * responses.length)],
      timestamp: new Date()
    }
    messages.value.push(aiMsg)
  }, 1500 + Math.random() * 1000)
}
</script>

<template>
  <div
    class="w-full h-screen flex flex-col md:flex-row bg-slate-50/60 text-slate-800 font-sans antialiased overflow-hidden">
    <header
      class="md:hidden flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-md border-b border-slate-200/60 shrink-0 sticky top-0 z-30">
      <div class="flex items-center gap-2.5">
        <span class="font-semibold text-slate-800 text-sm tracking-tight">Assistant</span>
      </div>
      <button class="btn btn-ghost btn-sm btn-square text-slate-600 hover:bg-slate-100"
        @click="isMobileMenuOpen = !isMobileMenuOpen" aria-label="Toggle navigation menu">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
    </header>

    <!-- DESKTOP SIDEBAR / MOBILE DRAWER -->
    <aside :class="[
      'fixed inset-y-0 left-0 z-50 w-16 bg-white border-r border-slate-200/60 flex flex-col justify-between py-5 px-2 transition-transform duration-300 ease-out md:translate-x-0 md:static shrink-0',
      isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:shadow-none'
    ]">
      <div class="flex flex-col items-center gap-2">
        <button v-for="item in topNavItems" :key="item.id" @click="activeNav = item.id" :class="[
          'relative p-2.5 rounded-xl transition-all duration-200 group flex items-center justify-center',
          activeNav === item.id
            ? 'text-purple-600 bg-purple-50/80 font-medium'
            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100/70'
        ]" :title="item.label">
          <component :is="item.icon" class="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
          <span v-if="activeNav === item.id"
            class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-purple-600 rounded-r-full"></span>
          <span
            class="absolute left-14 bg-slate-800 text-white text-[10px] font-medium px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 hidden md:block">
            {{ item.label }}
          </span>
        </button>
      </div>

      <div class="flex flex-col items-center gap-2 pt-4 border-t border-slate-100">
        <button v-for="item in bottomNavItems" :key="item.id" @click="activeNav = item.id" :class="[
          'relative p-2.5 rounded-xl transition-all duration-200 group flex items-center justify-center',
          activeNav === item.id ? 'text-purple-600 bg-purple-50/80' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100/70'
        ]" :title="item.label">
          <component :is="item.icon" class="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
          <span
            class="absolute left-14 bg-slate-800 text-white text-[10px] font-medium px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 hidden md:block">
            {{ item.label }}
          </span>
        </button>
      </div>
    </aside>

    <Transition name="fade">
      <div v-if="isMobileMenuOpen" class="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 md:hidden"
        @click="isMobileMenuOpen = false"></div>
    </Transition>

    <div class="flex-1 flex flex-col max-w-4xl mx-auto w-full min-h-0 h-full overflow-hidden relative">

      <div v-if="messages.length > 0" ref="messagesContainer"
        class="flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-6 md:px-8 py-6 space-y-6 pb-32 md:pb-6">
        <TransitionGroup name="message">
          <div v-for="(msg) in messages" :key="msg.id" class="flex gap-3 animate-in"
            :class="msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'">
            <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm" :class="msg.role === 'user'
              ? 'bg-gradient-to-br from-slate-700 to-slate-900 text-white'
              : 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white'">
              <svg v-if="msg.role === 'user'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2">
                <path
                  d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z" />
              </svg>
            </div>

            <div class="max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm" :class="msg.role === 'user'
              ? 'bg-purple-600 text-white rounded-tr-sm'
              : 'bg-white border border-slate-200/80 text-slate-700 rounded-tl-sm'">
              <p>{{ msg.content }}</p>
              <div class="text-[10px] mt-1.5 opacity-60" :class="msg.role === 'user' ? 'text-right' : 'text-left'">
                {{ formatTime(msg.timestamp) }}
              </div>
            </div>
          </div>
        </TransitionGroup>

        <div v-if="isTyping" class="flex gap-3">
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
              <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
              <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
              <span class="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
            </div>
          </div>
        </div>
      </div>

      <div v-else
        class="flex-1 flex flex-col items-center justify-start pt-8 sm:pt-12 p-4 sm:p-6 md:p-8 overflow-y-auto custom-scrollbar pb-36 md:pb-8">
        <div class="text-center mb-8 flex flex-col items-center shrink-0">
          <img class="rounded-full object-cover h-20 w-20 shrink-0 block" :src="logo" alt="Logo" />
          <h1 class="text-2xl sm:text-3xl font-semibold text-slate-800 mb-1.5 tracking-tight mt-4">
            Good {{ timeOfDay }}, <span class="font-bold text-slate-900">{{ fullName }}</span>
          </h1>
          <h2 class="text-sm sm:text-sm font-semibold tracking-tight text-slate-700">
            Where should we begin?
          </h2>
        </div>

        <div class="w-full shrink-0 max-w-2xl">
          <p class="text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-3 px-1">
            Get Started with an example below
          </p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div v-for="(example, index) in examples" :key="index" @click="selectExample(example.title)"
              class="bg-white hover:bg-purple-50/40 border border-slate-200/70 hover:border-purple-200 rounded-xl p-4 flex flex-col justify-between h-28 cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md hover:-translate-y-0.5 group">
              <p
                class="text-xs text-slate-600 font-medium leading-relaxed group-hover:text-slate-900 transition-colors">
                {{ example.title }}
              </p>
              <div
                class="flex items-center justify-between text-slate-400 group-hover:text-purple-600 transition-colors pt-2">
                <component :is="example.icon" />
                <svg xmlns="http://www.w3.org/2000/svg"
                  class="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-0.5"
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                  stroke-linejoin="round">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        class="shrink-0 p-3 sm:p-4 md:p-6 lg:p-8 bg-gradient-to-t from-slate-50/60 to-transparent fixed bottom-0 left-0 right-0 md:relative z-20 md:z-auto  md:bg-transparent">
        <div
          class="max-w-4xl mx-auto w-full bg-white rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-200/50 p-4 transition-all duration-200">
          <div class="flex items-start gap-3 mb-3">
            <div class="p-1 text-purple-600 mt-0.5 shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path
                  d="m12 3-1.9 5.8a2 2 0 0 1-1.28 1.28L3 12l5.8 1.9a2 2 0 0 1 1.28 1.28L12 21l1.9-5.8a2 2 0 0 1 1.28-1.28L21 12l-5.8-1.9a2 2 0 0 1-1.28-1.28Z" />
              </svg>
            </div>
            <textarea ref="textareaRef" v-model="promptText" @input="adjustTextareaHeight"
              @keydown.enter.prevent="handleEnterKey" rows="1"
              :placeholder="messages.length > 0 ? 'Continue the conversation...' : 'Ask AI a question or make a request...'"
              class="w-full bg-transparent resize-none outline-none text-slate-800 placeholder-slate-400 text-sm sm:text-base leading-relaxed max-h-48 min-h-[24px]"></textarea>
          </div>

          <!-- Attached Files Preview -->
          <div v-if="attachedFiles.length > 0" class="flex flex-wrap gap-2 mb-3">
            <div v-for="(file, idx) in attachedFiles" :key="idx"
              class="flex items-center gap-2 bg-purple-50 text-purple-700 text-xs px-3 py-1.5 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2">
                <path
                  d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
              <span class="font-medium truncate max-w-[120px]">{{ file.name }}</span>
              <button @click="removeFile(idx)" class="hover:text-purple-900 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Input Actions Toolbar -->
          <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div class="flex items-center gap-2">
              <input ref="fileInput" type="file" multiple class="hidden" @change="handleFileSelect" />
              <button @click="fileInput?.click()"
                class="btn btn-sm min-h-0 h-8 bg-slate-50 hover:bg-slate-100 border-slate-200 rounded-full font-medium capitalize text-slate-600 text-xs px-3.5 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-slate-500 mr-1.5" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path
                    d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
                Attach
              </button>

              <div class="dropdown dropdown-top">
                <label tabindex="0"
                  class="btn btn-sm min-h-0 h-8 bg-slate-50 hover:bg-slate-100 border-slate-200 rounded-full font-medium capitalize text-slate-600 text-xs px-3.5 flex items-center gap-1.5 transition-colors cursor-pointer">
                  <span>{{ selectedStyle }}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </label>
                <ul tabindex="0"
                  class="dropdown-content z-[10] menu p-1.5 shadow-xl bg-white rounded-xl w-44 border border-slate-100 text-xs mb-1">
                  <li v-for="style in writingStyles" :key="style">
                    <a @click="selectedStyle = style"
                      :class="['rounded-lg py-2', selectedStyle === style ? 'bg-purple-50 text-purple-600 font-medium' : 'hover:bg-slate-50']">
                      {{ style }}
                    </a>
                  </li>
                </ul>
              </div>

              <span v-if="promptText.length > 0" class="text-[10px] text-slate-400 ml-1">
                {{ promptText.length }}
              </span>
            </div>

            <div class="flex items-center gap-4">
              <label class="label cursor-pointer gap-2 p-0 select-none">
                <span class="label-text text-xs text-slate-500 font-medium">Citation</span>
                <input type="checkbox" v-model="citationEnabled"
                  class="toggle toggle-xs border-green-600 bg-green-600 checked:bg-green-600 checked:border-green-600" />
              </label>

              <button @click="handleSubmit" :disabled="!promptText.trim() || isTyping" :class="[
                'btn btn-sm btn-square rounded-xl transition-all duration-200 border-none shadow-sm',
                promptText.trim() && !isTyping
                  ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-500/20 hover:scale-105 active:scale-95'
                  : 'bg-slate-100 text-slate-300 cursor-not-allowed'
              ]" :aria-label="isTyping ? 'AI is responding' : 'Send message'">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Custom Scrollbar */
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

/* Fade transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Message transitions */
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

/* Animate in utility */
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

/* Bounce animation for typing dots */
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
</style>