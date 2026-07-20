<script setup lang="ts">
import { ref, computed } from 'vue'
import type { SupportMessageResponse } from '../types/chat'
import { useAuthStore } from '../stores/auth.store' // 1. Import your Auth Store

const props = defineProps<{
  supportMessageResponse: SupportMessageResponse
}>()

const emit = defineEmits<{
  reply: [ message: SupportMessageResponse ]
}>()

const authStore = useAuthStore()

// 2. Check if the logged-in user (admin OR user) sent this message
const isMe = computed( () =>
{
  const currentUserId = authStore.user?.id
  if ( currentUserId )
  {
    return props.supportMessageResponse.senderId === currentUserId
  }
  // Fallback if authStore is still loading
  return !props.supportMessageResponse.senderIsAdmin
} )

function getInitials ( name: string ): string
{
  if ( !name ) return '?'
  return name
    .split( ' ' )
    .slice( 0, 2 )
    .map( n => n[ 0 ]?.toUpperCase() ?? '' )
    .join( '' )
}

const initials = getInitials( props.supportMessageResponse.senderName )

function formatDate ( date: Date | string ): string
{
  if ( !date ) return ''
  const d = new Date( date )
  return d.toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } )
}

// --- swipe-to-reply ---
const dragX = ref( 0 )
const dragging = ref( false )
const startX = ref( 0 )
const startY = ref( 0 )
const axisLocked = ref<'x' | 'y' | null>( null )
const MAX_DRAG = 72
const THRESHOLD = 48

function onTouchStart ( e: TouchEvent )
{
  const t = e.touches[ 0 ]
  startX.value = t.clientX
  startY.value = t.clientY
  axisLocked.value = null
  dragging.value = true
}

function onTouchMove ( e: TouchEvent )
{
  if ( !dragging.value ) return
  const t = e.touches[ 0 ]
  const dx = t.clientX - startX.value
  const dy = t.clientY - startY.value

  if ( !axisLocked.value )
  {
    if ( Math.abs( dx ) > 8 || Math.abs( dy ) > 8 )
      axisLocked.value = Math.abs( dx ) > Math.abs( dy ) ? 'x' : 'y'
    else
      return
  }

  if ( axisLocked.value === 'y' ) return

  e.preventDefault()
  const clamped = Math.max( -MAX_DRAG, Math.min( MAX_DRAG, dx ) )
  dragX.value = clamped
}

function onTouchEnd ()
{
  if ( axisLocked.value === 'x' && Math.abs( dragX.value ) >= THRESHOLD )
  {
    emit( 'reply', props.supportMessageResponse )
  }
  dragging.value = false
  axisLocked.value = null
  dragX.value = 0
}
</script>

<template>
  <div class="relative flex items-end gap-2" :class=" isMe ? 'flex-row-reverse' : 'flex-row' "
    style="touch-action: pan-y;" @touchstart=" onTouchStart " @touchmove=" onTouchMove " @touchend=" onTouchEnd "
    @touchcancel=" onTouchEnd ">

    <!-- reply icon -->
    <div class="pointer-events-none absolute inset-y-0 flex items-center transition-opacity"
      :class=" isMe ? 'right-0' : 'left-0' " :style=" { opacity: Math.min( Math.abs( dragX ) / 48, 1 ) } ">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-stamp-teal" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd"
          d="M7.793 2.232a.75.75 0 01-.025 1.06L3.622 7.25h10.128a5.75 5.75 0 010 11.5h-3a.75.75 0 010-1.5h3a4.25 4.25 0 000-8.5H3.622l4.146 3.957a.75.75 0 01-1.036 1.085l-5.5-5.25a.75.75 0 010-1.085l5.5-5.25a.75.75 0 011.06.025z"
          clip-rule="evenodd" />
      </svg>
    </div>

    <!-- Avatar -->
    <div class="shrink-0"
      :style=" { transform: `translateX(${ dragX }px)`, transition: dragging ? 'none' : 'transform 0.2s ease' } ">
      <div
        class="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ring-1 ring-ledger-line select-none"
        style="background: linear-gradient(135deg, #4f8a8b, #2d6a6b); color: #fff;"
        :title=" supportMessageResponse.senderName ">
        {{ initials }}
      </div>
    </div>

    <!-- Message Body -->
    <div class="flex max-w-[75%] flex-col" :class=" isMe ? 'items-end' : 'items-start' "
      :style=" { transform: `translateX(${ dragX }px)`, transition: dragging ? 'none' : 'transform 0.2s ease' } ">
      <span class="mb-1 pl-1 font-mono text-[10px] font-semibold text-ledger-ink/60 truncate max-w-full">
        {{ supportMessageResponse.senderName }}
      </span>

      <div class="rounded-2xl px-4 py-2.5 text-sm leading-relaxed" :class=" isMe
        ? 'rounded-br-sm bg-ledger-ink text-ledger-paper'
        : 'rounded-bl-sm border border-ledger-line bg-base-100 text-ledger-ink' ">
        {{ supportMessageResponse.message }}
      </div>

      <!-- Footer timestamp and status -->
      <div class="mt-1 flex items-center gap-1 font-mono text-[10px] text-ledger-ink/40">
        <span>
          {{ formatDate( supportMessageResponse.createdAt ) }}
          · {{ supportMessageResponse.senderIsAdmin ? 'Admin' : 'User' }}
        </span>

        <!-- Blue ticks show ONLY on messages sent by current account when read -->
        <template v-if=" isMe ">
          <svg v-if=" supportMessageResponse.isRead " xmlns="http://www.w3.org/2000/svg"
            class="h-3.5 w-3.5 text-sky-500 inline-block" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clip-rule="evenodd" />
            <path fill-rule="evenodd"
              d="M12.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-1-1a1 1 0 111.414-1.414l.293.293 7.293-7.293a1 1 0 011.414 0z"
              clip-rule="evenodd" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-ledger-ink/40 inline-block"
            viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clip-rule="evenodd" />
          </svg>
        </template>
      </div>
    </div>
  </div>
</template>