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
        createdAt: c.lastMessageAt ?? '',
        unread: false,
        icon: 'user' as const
      } ]
    }
    return [ {
      id: 'support',
      name: 'Store Support',
      avatar: '',
      lastMessage: 'Connecting to support...',
      createdAt: '',
      unread: false,
      icon: 'user' as const
    } ]
  }
  return chatStore.adminConversations.map( c => ( {
    id: c.conversationId,
    name: c.requesterName || `Customer #${ c.requesterId.slice( 0, 4 ) }`,
    avatar: '',
    lastMessage: c.lastMessage || 'No messages yet',
    createdAt: c.lastMessageAt ?? '',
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
  <!-- Enforce precise child viewport constraint boundaries -->
  <div class="flex flex-col h-full w-full min-h-0 overflow-hidden bg-ledger-paper flex-1">

    <!-- Mobile Tab Switcher -->
    <div class="flex border-b border-ledger-line bg-base-100 lg:hidden shrink-0">
      <button v-for=" tab in ( [ 'list', 'chat', 'info' ] as const ) " :key=" tab "
        class="flex-1 py-3 font-display text-xs font-semibold uppercase tracking-wide transition-colors"
        :class=" mobilePane === tab ? 'border-b-2 border-stamp-teal text-ledger-ink' : 'text-ledger-ink/40' "
        @click="mobilePane = tab">
        {{ tab === 'list' ? 'Chats' : tab === 'chat' ? 'Conversation' : 'Seller' }}
      </button>
    </div>

    <!-- Layout Grid Matrix Blocks -->
    <div class="flex flex-1 min-h-0 w-full overflow-hidden relative">
      <!-- Sidebar List Column -->
      <div class="w-full lg:w-[300px] shrink-0 h-full flex flex-col min-h-0"
        :class=" mobilePane === 'list' ? 'flex' : 'hidden lg:flex' ">
        <ChatSidebar :conversations=" mappedConversations " :active-id=" activeId " @select=" selectConversation " />
      </div>

      <!-- Live Messaging Column Room Window Frame -->
      <div class="w-full min-w-0 flex-1 h-full flex flex-col min-h-0 no-scrollbar"
        :class=" mobilePane === 'chat' ? 'flex' : 'hidden lg:flex' ">
        <ChatWindow :listing=" listing " />
      </div>

      <!-- Seller Info Context Panel Layout -->
      <div class="w-full lg:w-auto h-full flex flex-col min-h-0"
        :class=" mobilePane === 'info' ? 'flex' : 'hidden lg:flex' ">
        <SellerPanel :seller=" activeSeller " />
      </div>
    </div>
  </div>
</template>