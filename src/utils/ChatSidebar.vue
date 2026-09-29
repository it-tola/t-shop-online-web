<script setup lang="ts">
import type { Conversation } from '../types/types'

defineProps<{
  conversations: Conversation[]
  activeId: string
}>()

const emit = defineEmits<{ select: [ id: string ] }>()
function formatTime ( date: string ): string
{
  if ( !date ) return ''
  return new Date( date ).toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } )
}
</script>

<template>
  <aside class="flex h-full w-full flex-col border-r border-ledger-line bg-base-100">
    <div class="border-b border-ledger-line px-5 py-4">
      <h2 class="font-display text-xs font-semibold uppercase tracking-[0.14em] text-ledger-ink/60">
        Recent Chats
      </h2>
    </div>

    <ul class="flex-1 overflow-y-auto">
      <li v-for=" c in conversations " :key=" c.id ">
        <button type="button" aria-label="select conversation"
          class="flex w-full items-start gap-3 border-b border-ledger-line/70 px-5 py-4 text-left transition-colors hover:bg-ledger-paper"
          :class=" c.id === activeId && 'bg-ledger-paper' " @click="emit( 'select', c.id )">
          <div class="avatar placeholder shrink-0">
            <div v-if=" c.avatar " class="w-10 rounded-full ring-1 ring-ledger-line">
              <img fetchpriority="high" :src=" c.avatar || '' " :alt=" c.name " />
            </div>
            <div v-else
              class="flex h-10 w-10 items-center justify-center rounded-full bg-ledger-ink/10 text-ledger-ink">
              <svg v-if=" c.icon === 'car' " xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20"
                fill="currentColor">
                <path
                  d="M3 13l1.2-4.2A2 2 0 016.1 7.3h7.8a2 2 0 011.9 1.5L17 13v3a1 1 0 01-1 1h-1a1 1 0 01-1-1v-1H6v1a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm2.6-4.3L4.6 12h10.8l-1-3.3a.5.5 0 00-.5-.4H6.1a.5.5 0 00-.5.4zM6 14.5a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z" />
              </svg>
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-5.784-2.216a.75.75 0 10-1.06-1.06l-4.5 4.5a.75.75 0 000 1.06l4.5 4.5a.75.75 0 001.06-1.06L8.85 12H14a.75.75 0 000-1.5H8.85l3.366-3.366z"
                  clip-rule="evenodd" transform="rotate(180 10 10)" />
                <circle cx="10" cy="7" r="3" />
                <path d="M4 17c0-3 2.7-5 6-5s6 2 6 5" />
              </svg>
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <p class="truncate font-display text-sm font-semibold text-ledger-ink">{{ c.name }}</p>
              <span class="shrink-0 font-mono text-[10px] text-ledger-ink/45">{{ formatTime( c.createdAt ) }}</span>
            </div>
            <p class="mt-0.5 truncate text-sm"
              :class=" c.unread ? 'font-medium text-ledger-ink' : 'text-ledger-ink/55' ">
              {{ c.lastMessage }}
            </p>
          </div>

          <span v-if=" c.unread " class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-stamp-amber" />
        </button>
      </li>
    </ul>
  </aside>
</template>
