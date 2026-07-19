<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onBeforeUnmount, computed } from 'vue'
import type { Listing } from '../types/types'
import MessageBubble from './MessageBubble.vue'
import VerifiedBadge from './VerifiedBadge.vue'
import { useChatStore } from '../stores/chat.store'
import { useAuthStore } from '../stores/auth.store'
import { Client } from "@stomp/stompjs";
import SockJS from 'sockjs-client'

const chatStore = useChatStore()
const authStore = useAuthStore()

const props = defineProps<{
  listing: Listing
}>()

const draft = ref( '' )
const messageContainer = ref<HTMLDivElement | null>( null )
let stompClient: Client | null = null

const messages = computed( () => chatStore.messages )

function scrollToBottom ()
{
  nextTick( () =>
  {
    if ( messageContainer.value )
      messageContainer.value.scrollTop = messageContainer.value.scrollHeight
  } )
}

watch( () => messages.value.length, scrollToBottom )

async function handleSendMessage ()
{
  const text = draft.value.trim()
  if ( !text ) return

  draft.value = ''
  if ( authStore.isAdmin )
  {
    if ( chatStore.conversation?.conversationId )
    {
      await chatStore.sendAdminReply( {
        conversationId: chatStore.conversation.conversationId,
        message: text
      } )
    } else
    {
      console.warn( "Cannot send admin reply: No active conversation ID set." )
    }
  } else
  {
    await chatStore.sendUserMessage( text )
  }
  scrollToBottom()
}

function connectSocket ()
{
  const conversationId = chatStore.conversation?.conversationId
  if ( !conversationId )
  {
    console.warn( "Cannot subscribe: no conversationId available yet." )
    return
  }

  stompClient = new Client( {
    webSocketFactory: () => new SockJS( `${ import.meta.env.VITE_API_BASE_URL }/ws` ),
    reconnectDelay: 4000,
  } )

  stompClient.onConnect = () =>
  {
    stompClient?.subscribe( `/topic/support/conversation/${ conversationId }`, ( frame ) =>
    {
      chatStore.receiveMessage( JSON.parse( frame.body ) )
      scrollToBottom()
    } )
  }

  stompClient.activate()
}

function reconnectSocket ()
{
  stompClient?.deactivate()
  stompClient = null
  connectSocket()
}

watch( () => chatStore.conversation?.conversationId, ( id, oldId ) =>
{
  if ( id && id !== oldId )
  {
    reconnectSocket()
  }
} )

onMounted( async () =>
{
  if ( !authStore.isAdmin )
  {
    await chatStore.loadMyConversation()
  }
  scrollToBottom()
  connectSocket()
} )

onBeforeUnmount( () =>
{
  stompClient?.deactivate()
} )

const formattedPrice = new Intl.NumberFormat( 'en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
} ).format( props.listing.price )
</script>

<template>
  <section class="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-ledger-paper paper-grain">
    <header
      class="flex items-center justify-between gap-4 border-b border-ledger-line bg-base-100 px-6 py-3.5 shrink-0">
      <div class="flex min-w-0 items-center gap-3">
        <img :src=" listing.thumbnail " class="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-ledger-line"
          alt="" />
        <div class="min-w-0">
          <p class="truncate font-display text-sm font-semibold text-ledger-ink">{{ listing.title }}</p>
          <p class="font-mono text-sm font-semibold text-stamp-teal">{{ formattedPrice }}</p>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <button type="button"
          class="btn btn-outline btn-sm rounded-full border-ledger-ink text-ledger-ink hover:bg-ledger-ink hover:border-ledger-ink">
          Make Offer
        </button>
        <button type="button"
          class="btn btn-sm rounded-full border-none bg-ledger-ink text-ledger-paper hover:bg-ledger-ink/90">
          Buy Now
        </button>
      </div>
    </header>

    <div ref="messageContainer" class="flex-1 min-h-0 overflow-y-auto px-6 py-6 space-y-5 overscroll-contain"
      style="overflow-anchor: none;">
      <div class="flex justify-center">
        <span
          class="rounded-full bg-ledger-ink/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-ledger-ink/50">
          Today
        </span>
      </div>

      <MessageBubble v-for=" m in messages " :key=" m.messageId " :support-message-response=" m " />
    </div>

    <form class="shrink-0 flex items-center gap-2 border-t border-ledger-line bg-base-100 px-4 py-3"
      @submit.prevent=" handleSendMessage ">
      <input v-model=" draft " type="text" placeholder="Type a message"
        class="input input-bordered h-11 flex-1 rounded-full border-ledger-line bg-ledger-paper text-sm focus:border-stamp-teal focus:outline-none" />
      <button type="submit" class="btn btn-circle border-none bg-ledger-ink text-ledger-paper hover:bg-ledger-ink/90"
        :disabled=" !draft.trim() || chatStore.loading ">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A1.5 1.5 0 005.135 9.25h6.115a.75.75 0 010 1.5H5.135a1.5 1.5 0 00-1.442 1.086l-1.414 4.926a.75.75 0 00.826.95 28.896 28.896 0 0015.293-7.154.75.75 0 000-1.115A28.897 28.897 0 003.105 2.289z" />
        </svg>
      </button>
    </form>
  </section>
</template>