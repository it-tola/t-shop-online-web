<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onBeforeUnmount, computed } from 'vue'
import type { Listing } from '../types/types'
import MessageBubble from './MessageBubble.vue'
import VerifiedBadge from './VerifiedBadge.vue'
import type { SupportMessageResponse } from '../types/chat'
import { useChatStore } from '../stores/chat.store'
import { useAuthStore } from '../stores/auth.store'
import { Client } from "@stomp/stompjs";
import SockJS from 'sockjs-client'
import { env } from '../environments/environment'
import { soundService } from '../utils/soundService'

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
  let sent: SupportMessageResponse | null = null

  if ( authStore.isAdmin )
  {
    if ( chatStore.conversation?.conversationId )
    {
      sent = await chatStore.sendAdminReply( {
        conversationId: chatStore.conversation.conversationId,
        message: text
      } )
    } else
    {
      console.warn( "Cannot send admin reply: No active conversation ID set." )
    }
  } else
  {
    sent = await chatStore.sendUserMessage( text )
  }

  if ( sent )
  {
    soundService.playNotification()
  }
  scrollToBottom()
}

function connectSocket ()
{
  const token = authStore.token
  const user = authStore.user

  if ( !token || !user?.id )
  {
    console.warn( "Cannot connect STOMP: User not authenticated." )
    return
  }

  // Deactivate existing client if already active
  if ( stompClient )
  {
    stompClient.deactivate()
    stompClient = null
  }

  stompClient = new Client( {
    webSocketFactory: () => new SockJS( env.wsUrl ),
    connectHeaders: {
      Authorization: `Bearer ${ token }`
    },
    reconnectDelay: 4000,
    debug: ( str ) =>
    {
      // console.log('[STOMP]', str)
    }
  } )

  stompClient.onConnect = () =>
  {
    if ( authStore.isAdmin )
    {
      // Admin personal topic: /topic/support/admin/{adminId}
      stompClient?.subscribe( `/topic/support/admin/${ user.id }`, ( frame ) =>
      {
        try
        {
          const msg = JSON.parse( frame.body )
          chatStore.receiveMessage( msg, user.id )
          scrollToBottom()
        } catch ( e )
        {
          console.error( "Failed to parse admin support message", e )
        }
      } )

      // Admin shared queue: /topic/support/queue
      stompClient?.subscribe( `/topic/support/queue`, () =>
      {
        chatStore.loadAdminConversations()
      } )
    } else
    {
      // Customer personal topic: /topic/support/user/{userId}
      stompClient?.subscribe( `/topic/support/user/${ user.id }`, ( frame ) =>
      {
        try
        {
          const msg = JSON.parse( frame.body )
          chatStore.receiveMessage( msg, user.id )
          scrollToBottom()
        } catch ( e )
        {
          console.error( "Failed to parse user support message", e )
        }
      } )
    }
  }

  stompClient.onStompError = ( frame ) =>
  {
    console.error( "STOMP error: " + frame.headers[ 'message' ], frame.body )
  }

  stompClient.activate()
}

function reconnectSocket ()
{
  connectSocket()
}

watch( () => authStore.token, ( token ) =>
{
  if ( token )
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
  stompClient = null
} )

const replyTarget = ref<SupportMessageResponse | null>( null )

function handleReply ( message: SupportMessageResponse )
{
  replyTarget.value = message
}

function clearReply ()
{
  replyTarget.value = null
}

const formattedPrice = new Intl.NumberFormat( 'en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
} ).format( props.listing.price )
</script>

<template>
  <section class="flex flex-col h-full w-full min-h-0 overflow-hidden bg-ledger-paper paper-grain flex-1">

    <!-- Header Frame Bar -->
    <header class="flex items-center justify-between gap-4 border-b border-ledger-line bg-base-100 px-4 py-3 shrink-0">
      <div class="flex min-w-0 items-center gap-3">
        <img fetchpriority="high" :src=" listing.thumbnail " class="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-ledger-line"
          alt="Product Thumbnail" />
        <div class="min-w-0">
          <p class="truncate font-display text-xs font-semibold text-ledger-ink">{{ listing.title }}</p>
          <p class="font-mono text-xs font-semibold text-stamp-teal">{{ formattedPrice }}</p>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <button type="button" aria-label="offer" class="btn btn-outline btn-xs rounded-full border-ledger-ink text-ledger-ink">
          Offer
        </button>
        <button type="button" aria-label="buy" class="btn btn-xs rounded-full border-none bg-ledger-ink text-ledger-paper">
          Buy
        </button>
      </div>
    </header>

    <!-- Messages Container Area -->
    <div ref="messageContainer" class="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-4 overscroll-contain">
      <div class="flex justify-center">
        <span
          class="rounded-full bg-ledger-ink/5 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-ledger-ink/50">
          {{ new Date().toDateString() }}
        </span>
      </div>
      <MessageBubble v-for=" m in messages " :key=" m.messageId " :support-message-response=" m "
        @reply=" handleReply " />
    </div>

    <!-- Pinned Typing Controller Deck Bar -->
    <form class="shrink-0 flex items-center gap-2 border-t border-ledger-line bg-base-100 px-3 py-2.5"
      @submit.prevent=" handleSendMessage ">
      <input aria-label="Message" v-model=" draft " type="text" placeholder="Type a message..."
        class="input input-bordered h-10 flex-1 rounded-full border-ledger-line bg-ledger-paper text-sm focus:border-stamp-teal focus:outline-none text-ledger-ink" />
      <button type="submit" class="btn btn-circle btn-sm border-none bg-ledger-ink text-ledger-paper h-10 w-10"
        :disabled=" !draft.trim() || chatStore.loading " aria-label="sendMessage" aria-describedby="send-message-button">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A1.5 1.5 0 005.135 9.25h6.115a.75.75 0 010 1.5H5.135a1.5 1.5 0 00-1.442 1.086l-1.414 4.926a.75.75 0 00.826.95 28.896 28.896 0 0015.293-7.154.75.75 0 000-1.115A28.897 28.897 0 003.105 2.289z" />
        </svg>
      </button>
    </form>
  </section>
</template>