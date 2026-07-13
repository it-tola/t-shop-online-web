<script setup lang="ts">
import { ref, reactive } from 'vue'
import ChatSidebar from './ChatSidebar.vue'
import ChatWindow from './ChatWindow.vue'
import SellerPanel from './SellerPanel.vue'
import { conversations, messages as initialMessages, listing, seller } from './../types/mockData'
import type { Message } from './../types/types'

const activeId = ref( 'sarah' )
const messages = reactive<Message[]>( [ ...initialMessages ] )

// mobile view: which pane is showing on small screens
const mobilePane = ref<'list' | 'chat' | 'info'>( 'chat' )

function handleSend ( text: string )
{
  const now = new Date()
  messages.push( {
    id: `m${ messages.length + 1 }`,
    sender: 'me',
    text,
    timestamp: now.toLocaleTimeString( 'en-US', { hour: 'numeric', minute: '2-digit' } ),
    status: 'sent',
  } )
}

function selectConversation ( id: string )
{
  activeId.value = id
  mobilePane.value = 'chat'
}
</script>

<template>
  <!-- <div class="flex flex-col h-full min-h-0"> -->
  <!-- Mobile tab switcher -->
  <div class="flex border-b border-ledger-line bg-base-100 lg:hidden">
    <button v-for=" tab in ( [ 'list', 'chat', 'info' ] as const ) " :key=" tab "
      class="flex-1 py-3 font-display text-xs font-semibold uppercase tracking-wide"
      :class=" mobilePane === tab ? 'border-b-2 border-stamp-teal text-ledger-ink' : 'text-ledger-ink/40' "
      @click="mobilePane = tab">
      {{ tab === 'list' ? 'Chats' : tab === 'chat' ? 'Conversation' : 'Seller' }}
    </button>
  </div>

  <div class="flex min-h-0 flex-1">
    <div class="w-[300px] shrink-0" :class=" mobilePane === 'list' ? 'flex' : 'hidden lg:flex' ">
      <ChatSidebar :conversations=" conversations " :active-id=" activeId " @select=" selectConversation " />
    </div>

    <div class="min-w-0 flex-1" :class=" mobilePane === 'chat' ? 'flex' : 'hidden lg:flex' ">
      <ChatWindow :listing=" listing " :messages=" messages " @send=" handleSend " />
    </div>

    <div :class=" mobilePane === 'info' ? 'flex w-full' : 'hidden lg:flex' ">
      <SellerPanel :seller=" seller " />
    </div>
  </div>
  <!-- </div> -->
</template>
