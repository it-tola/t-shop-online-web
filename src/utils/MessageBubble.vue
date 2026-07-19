<script setup lang="ts">
import { ref } from 'vue'
import type { SupportMessageResponse } from '../types/chat'

const props = defineProps<{
  supportMessageResponse: SupportMessageResponse
}>()

const emit = defineEmits<{
  reply: [ message: SupportMessageResponse ]
}>()

const isAdmin = props.supportMessageResponse.senderIsAdmin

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

  if ( axisLocked.value === 'y' ) return // let the page scroll vertically

  // horizontal swipe: block page scroll, clamp drag with resistance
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
  <div class="relative flex items-end gap-2" :class=" isAdmin ? 'flex-row-reverse' : 'flex-row' "
    style="touch-action: pan-y;" @touchstart=" onTouchStart " @touchmove=" onTouchMove " @touchend=" onTouchEnd "
    @touchcancel=" onTouchEnd ">

    <!-- reply icon revealed behind the bubble as it's dragged -->
    <div class="pointer-events-none absolute inset-y-0 flex items-center transition-opacity"
      :class=" isAdmin ? 'right-0' : 'left-0' " :style=" { opacity: Math.min( Math.abs( dragX ) / 48, 1 ) } ">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-stamp-teal" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd"
          d="M7.793 2.232a.75.75 0 01-.025 1.06L3.622 7.25h10.128a5.75 5.75 0 010 11.5h-3a.75.75 0 010-1.5h3a4.25 4.25 0 000-8.5H3.622l4.146 3.957a.75.75 0 01-1.036 1.085l-5.5-5.25a.75.75 0 010-1.085l5.5-5.25a.75.75 0 011.06.025z"
          clip-rule="evenodd" />
      </svg>
    </div>

    <div class="shrink-0"
      :style=" { transform: `translateX(${ dragX }px)`, transition: dragging ? 'none' : 'transform 0.2s ease' } ">
      <div
        class="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ring-1 ring-ledger-line select-none"
        style="background: linear-gradient(135deg, #4f8a8b, #2d6a6b); color: #fff;"
        :title=" supportMessageResponse.senderName ">
        {{ initials }}
      </div>
    </div>

    <div class="flex max-w-[75%] flex-col" :class=" isAdmin ? 'items-end' : 'items-start' "
      :style=" { transform: `translateX(${ dragX }px)`, transition: dragging ? 'none' : 'transform 0.2s ease' } ">
      <span class="mb-1 pl-1 font-mono text-[10px] font-semibold text-ledger-ink/60 truncate max-w-full">
        {{ supportMessageResponse.senderName }}
      </span>

      <div class="rounded-2xl px-4 py-2.5 text-sm leading-relaxed" :class=" isAdmin
        ? 'rounded-br-sm bg-ledger-ink text-ledger-paper'
        : 'rounded-bl-sm border border-ledger-line bg-base-100 text-ledger-ink' ">
        {{ supportMessageResponse.message }}
      </div>

      <span class="mt-1 font-mono text-[10px] text-ledger-ink/40">
        {{ formatDate( supportMessageResponse.createdAt ) }}
        · {{ supportMessageResponse.senderIsAdmin ? 'Admin' : 'User' }}
      </span>
    </div>
  </div>
</template>