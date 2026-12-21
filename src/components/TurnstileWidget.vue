<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params: {
          sitekey: string
          action?: string
          cData?: string
          callback?: (token: string) => void
          'expired-callback'?: () => void
          'error-callback'?: (error?: any) => void
          'timeout-callback'?: () => void
          theme?: 'auto' | 'light' | 'dark'
          size?: 'normal' | 'flexible' | 'compact'
          tabindex?: number
          retry?: 'auto' | 'never'
          'retry-interval'?: number
          'refresh-expired'?: 'auto' | 'manual' | 'never'
        }
      ) => string
      reset: (widgetId?: string) => void
      remove: (widgetId?: string) => void
      getResponse: (widgetId?: string) => string
    }
  }
}

interface Props {
  siteKey?: string
  action?: string
  cData?: string
  theme?: 'auto' | 'light' | 'dark'
  size?: 'normal' | 'flexible' | 'compact'
  tabindex?: number
}

const props = withDefaults(defineProps<Props>(), {
  siteKey: '',
  theme: 'auto',
  size: 'normal',
})

const emit = defineEmits<{
  (e: 'verify', token: string): void
  (e: 'success', token: string): void
  (e: 'expire'): void
  (e: 'expired'): void
  (e: 'error', error?: any): void
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const widgetId = ref<string | null>(null)
const errorMsg = ref<string>('')
const isVerifying = ref(false)
let pollTimer: ReturnType<typeof setInterval> | null = null
let lastResetTime = 0
let consecutiveErrors = 0
const MAX_CONSECUTIVE_ERRORS = 3

const resolvedSiteKey =
  props.siteKey ||
  (import.meta.env.VITE_TURNSTILE_SITE_KEY as string) ||
  (import.meta.env.VITE_TURNSTILE_SITEKEY as string) ||
  '1x00000000000000000000AA'

function renderWidget() {
  if (!containerRef.value || !window.turnstile) return

  // Cleanup existing widget if already mounted
  if (widgetId.value) {
    try {
      window.turnstile.remove(widgetId.value)
    } catch (_) {}
    widgetId.value = null
  }

  errorMsg.value = ''

  try {
    widgetId.value = window.turnstile.render(containerRef.value, {
      sitekey: resolvedSiteKey,
      action: props.action,
      cData: props.cData,
      theme: props.theme,
      size: props.size,
      tabindex: props.tabindex,
      retry: 'auto',
      'retry-interval': 10000,
      'refresh-expired': 'auto',
      callback: (token: string) => {
        errorMsg.value = ''
        isVerifying.value = false
        consecutiveErrors = 0
        emit('verify', token)
        emit('success', token)
      },
      'expired-callback': () => {
        isVerifying.value = false
        errorMsg.value = 'Security token expired. Please re-verify.'
        emit('expire')
        emit('expired')
        reset()
      },
      'timeout-callback': () => {
        isVerifying.value = false
        console.warn('[Cloudflare Turnstile] Challenge evaluation timed out.')
        errorMsg.value = 'Verification timed out. Please try again.'
        emit('error', 'timeout')
      },
      'error-callback': (err?: any) => {
        isVerifying.value = false
        consecutiveErrors++
        errorMsg.value = 'Security verification failed. Please try again.'
        console.warn(`[Cloudflare Turnstile] Verification error (attempt ${consecutiveErrors}):`, err)
        emit('error', err)
      },
    })
  } catch (err) {
    console.warn('[Cloudflare Turnstile] Render error:', err)
  }
}

function reset() {
  const now = Date.now()
  // Guard against infinite microtask / synchronous call loops with 1500ms cooldown
  if (now - lastResetTime < 1500) {
    return
  }
  if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
    console.warn('[Cloudflare Turnstile] Circuit breaker: Stopped automatic retries after repeated failures. Check allowed domains or site key.')
    return
  }
  lastResetTime = now
  errorMsg.value = ''

  if (widgetId.value !== null && window.turnstile) {
    try {
      window.turnstile.reset(widgetId.value)
    } catch (err) {
      console.warn('[Cloudflare Turnstile] Reset error:', err)
    }
  }
}

function remove() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  if (widgetId.value !== null && window.turnstile) {
    try {
      window.turnstile.remove(widgetId.value)
    } catch (err) {
      console.warn('[Cloudflare Turnstile] Remove error:', err)
    } finally {
      widgetId.value = null
    }
  }
}

function getResponse(): string {
  if (widgetId.value !== null && window.turnstile) {
    return window.turnstile.getResponse(widgetId.value) || ''
  }
  return ''
}

onMounted(() => {
  if (window.turnstile) {
    renderWidget()
  } else {
    // Poll for up to 10 seconds waiting for turnstile script to load
    let elapsed = 0
    pollTimer = setInterval(() => {
      elapsed += 100
      if (window.turnstile) {
        if (pollTimer) clearInterval(pollTimer)
        pollTimer = null
        renderWidget()
      } else if (elapsed >= 10000) {
        if (pollTimer) clearInterval(pollTimer)
        pollTimer = null
        console.warn('[Cloudflare Turnstile] Script timed out loading.')
      }
    }, 100)
  }
})

onBeforeUnmount(() => {
  remove()
})

function retryManual() {
  consecutiveErrors = 0
  errorMsg.value = ''
  renderWidget()
}

// Expose reset and getResponse methods to parent components
defineExpose({
  reset,
  retryManual,
  remove,
  getResponse,
  widgetId,
})
</script>

<template>
  <div class="turnstile-wrapper flex flex-col justify-center items-center my-1 w-full">
    <div class="relative flex min-h-16.25 w-full justify-center items-center">
      <div ref="containerRef" class="turnstile-container flex justify-center items-center min-h-16.25"></div>
    </div>
    <div v-if="errorMsg" class="flex flex-col items-center gap-1 mt-1">
      <p class="text-xs text-red-500">{{ errorMsg }}</p>
      <button
        type="button"
        @click="retryManual"
        class="text-[11px] text-[#22c55e] hover:underline flex items-center gap-1 font-medium cursor-pointer"
      >
        <svg aria-hidden="true" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        Retry verification
      </button>
    </div>
  </div>
</template>

