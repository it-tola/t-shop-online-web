<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import ChatSidebar from './ChatSidebar.vue'
import ChatWindow from './ChatWindow.vue'
import SellerPanel from './SellerPanel.vue'
import { conversations as mockConversations, listing, seller as mockSeller } from './../types/mockData'
import { useChatStore } from '../stores/chat.store'
import { useAuthStore } from '../stores/auth.store'

const chatStore = useChatStore()
const authStore = useAuthStore()

const activeId = ref( '' )

// mobile view: which pane is showing on small screens
const mobilePane = ref<'list' | 'chat' | 'info'>( 'chat' )

const mappedConversations = computed( () =>
{
  if ( !authStore.isAdmin )
  {
    if ( chatStore.conversation )
    {
      const c = chatStore.conversation
      return [ {
        id: c.conversationId,
        name: c.assignedAdminName || 'Store Support',
        avatar: '',
        lastMessage: c.lastMessage || 'Start chatting with support...',
        timestamp: c.lastMessageAt ? new Date( c.lastMessageAt ).toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } ) : '',
        unread: false,
        icon: 'user' as const
      } ]
    }
    return [ {
      id: 'support',
      name: 'Store Support',
      avatar: '',
      lastMessage: 'Connecting to support...',
      timestamp: '',
      unread: false,
      icon: 'user' as const
    } ]
  }
  return chatStore.adminConversations.map( c => ( {
    id: c.conversationId,
    name: c.requesterName || `Customer #${ c.requesterId.slice( 0, 4 ) }`,
    avatar: '',
    lastMessage: c.lastMessage || 'No messages yet',
    timestamp: c.lastMessageAt ? new Date( c.lastMessageAt ).toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } ) : '',
    unread: c.status === 'OPEN',
    icon: 'user' as const
  } ) )
} )

const activeSeller = computed( () =>
{
  if ( !authStore.isAdmin )
  {
    return mockSeller
  }
  const convo = chatStore.conversation
  return {
    name: convo?.requesterName || 'Customer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
    rating: 5.0,
    reviewCount: 1,
    verified: true,
    email: convo?.requesterId ? `customer_${ convo.requesterId.slice( 0, 8 ) }@store.com` : 'customer@store.com',
    phone: 'N/A',
    location: 'Cambodia',
    distance: 'Local'
  }
} )

async function selectConversation ( id: string )
{
  activeId.value = id
  mobilePane.value = 'chat'
  if ( authStore.isAdmin )
  {
    await chatStore.selectConversation( id )
  }
}

onMounted( async () =>
{
  if ( authStore.isAdmin )
  {
    await chatStore.loadAdminConversations()
    if ( chatStore.adminConversations.length > 0 )
    {
      const firstConvoId = chatStore.adminConversations[ 0 ].conversationId
      await selectConversation( firstConvoId )
    }
  } else
  {
    await chatStore.loadMyConversation()
    if ( chatStore.conversation )
    {
      activeId.value = chatStore.conversation.conversationId
    } else
    {
      activeId.value = 'support'
    }
  }
} )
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
      <ChatSidebar :conversations=" mappedConversations " :active-id=" activeId " @select=" selectConversation " />
    </div>

    <div class="min-w-0 flex-1" :class=" mobilePane === 'chat' ? 'flex' : 'hidden lg:flex' ">
      <ChatWindow :listing=" listing " />
    </div>

    <div :class=" mobilePane === 'info' ? 'flex w-full' : 'hidden lg:flex' ">
      <SellerPanel :seller=" activeSeller " />
    </div>
  </div>
  <!-- </div> -->
</template>
