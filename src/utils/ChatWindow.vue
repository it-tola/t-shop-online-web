<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import type { Listing, Message } from '../types/types'
import MessageBubble from './MessageBubble.vue'
import VerifiedBadge from './VerifiedBadge.vue'

const props = defineProps<{
  listing: Listing
  messages: Message[]
}>()

const emit = defineEmits<{ send: [ text: string ] }>()

const draft = ref( '' )
const messageContainer = ref<HTMLDivElement | null>( null )

function scrollToBottom ()
{
  nextTick( () =>
  {
    if ( messageContainer.value )
      messageContainer.value.scrollTop = messageContainer.value.scrollHeight
  } )
}

watch( () => props.messages.length, scrollToBottom )

const quickReplies = [ 'Send my location', 'Accept offer', 'Is price negotiable?' ]

function submit ()
{
  const text = draft.value.trim()
  if ( !text ) return
  emit( 'send', text )
  draft.value = ''
}

function sendQuick ( text: string )
{
  emit( 'send', text )
}

const formattedPrice = new Intl.NumberFormat( 'en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
} ).format( props.listing.price )
</script>

<template>
  <section class="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-ledger-paper paper-grain"
    style="height: 100%; max-height: 100%;">
    <!-- Listing header -->
    <header class="flex items-center justify-between gap-4 border-b border-ledger-line bg-base-100 px-6 py-3.5">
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

    <!-- Messages -->
    <div ref="messageContainer" class="flex-1 min-h-0 overflow-y-auto px-6 py-6 space-y-5 overscroll-contain"
      style="overflow-anchor: none;">
      <div class="flex justify-center">
        <span
          class="rounded-full bg-ledger-ink/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-ledger-ink/50">
          Today
        </span>
      </div>

      <MessageBubble v-for=" m in messages " :key=" m.id " :message=" m " />

      <div class="flex justify-center py-1">
        <VerifiedBadge tone="teal" label="Identity Verified by Marketplace Trust" />
      </div>
    </div>

    <!-- Quick replies -->
    <!-- <div class="flex flex-wrap gap-2 border-t border-ledger-line bg-base-100 px-6 pt-3">
      <button v-for=" q in quickReplies " :key=" q " type="button"
        class="btn btn-xs h-auto rounded-full border-ledger-line bg-transparent px-3 py-1.5 text-xs font-normal normal-case text-ledger-ink hover:border-stamp-teal hover:bg-stamp-teal/10 hover:text-stamp-teal"
        @click="sendQuick( q )">
        {{ q }}
      </button>
    </div> -->

    <!-- Composer -->
    <form class="shrink-0 flex items-center gap-2 border-t border-ledger-line bg-base-100 px-4 py-3"
      @submit.prevent=" submit ">
      <button type="button" class="btn btn-circle btn-ghost btn-sm text-ledger-ink/50">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd"
            d="M15.621 4.379a3 3 0 00-4.242 0l-7 7a3 3 0 004.241 4.243h.001l.497-.5a.75.75 0 011.064 1.057l-.498.501-.002.002a4.5 4.5 0 01-6.364-6.364l7-7a4.5 4.5 0 016.368 6.36l-3.455 3.553A2.625 2.625 0 119.52 9.52l3.45-3.451a.75.75 0 111.061 1.06l-3.45 3.451a1.125 1.125 0 001.587 1.595l3.454-3.553a3 3 0 000-4.242z"
            clip-rule="evenodd" />
        </svg>
      </button>
      <input v-model=" draft " type="text" placeholder="Type a message"
        class="input input-bordered h-11 flex-1 rounded-full border-ledger-line bg-ledger-paper text-sm focus:border-stamp-teal focus:outline-none" />
      <button type="button" class="btn btn-circle btn-ghost btn-sm text-ledger-ink/50">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.75-9a.75.75 0 00-1.5 0 2.25 2.25 0 01-4.5 0 .75.75 0 00-1.5 0 3.75 3.75 0 007.5 0z"
            clip-rule="evenodd" />
        </svg>
      </button>
      <button type="submit" class="btn btn-circle border-none bg-ledger-ink text-ledger-paper hover:bg-ledger-ink/90"
        :disabled=" !draft.trim() ">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A1.5 1.5 0 005.135 9.25h6.115a.75.75 0 010 1.5H5.135a1.5 1.5 0 00-1.442 1.086l-1.414 4.926a.75.75 0 00.826.95 28.896 28.896 0 0015.293-7.154.75.75 0 000-1.115A28.897 28.897 0 003.105 2.289z" />
        </svg>
      </button>
    </form>
  </section>
</template>
