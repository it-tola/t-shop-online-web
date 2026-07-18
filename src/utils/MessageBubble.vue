<script setup lang="ts">
import type { SupportMessageResponse } from '../types/chat'

const props = defineProps<{
  supportMessageResponse: SupportMessageResponse
}>()

// Determine if the message was sent by admin (me) or user (them)
const isAdmin = props.supportMessageResponse.senderIsAdmin

// Generate initials from requester name for default avatar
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

// Format date nicely
function formatDate ( date: Date | string ): string
{
  if ( !date ) return ''
  const d = new Date( date )
  return d.toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } )
}
</script>

<template>
  <div class="flex items-end gap-2" :class=" isAdmin ? 'flex-row-reverse' : 'flex-row' ">
    <div v-if=" !isAdmin " class="shrink-0">
      <div
        class="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ring-1 ring-ledger-line select-none"
        style="background: linear-gradient(135deg, #4f8a8b, #2d6a6b); color: #fff;"
        :title=" supportMessageResponse.senderName ">
        {{ initials }}
      </div>
    </div>


    <div v-if=" isAdmin " class="shrink-0">
      <!-- Default avatar with initials -->
      <div
        class="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ring-1 ring-ledger-line select-none"
        style="background: linear-gradient(135deg, #4f8a8b, #2d6a6b); color: #fff;"
        :title=" supportMessageResponse.senderName ">
        {{ initials }}
      </div>
    </div>
    <!-- Bubble + timestamp -->
    <div class="flex max-w-[75%] flex-col" :class=" isAdmin ? 'items-end' : 'items-start' ">

      <!-- Sender name label (only for user messages) -->
      <span v-if=" !isAdmin "
        class="mb-1 pl-1 font-mono text-[10px] font-semibold text-ledger-ink/60 truncate max-w-full">
        {{ supportMessageResponse.senderName }}
      </span>

      <!-- Message bubble -->
      <div class="rounded-2xl px-4 py-2.5 text-sm leading-relaxed" :class=" isAdmin
        ? 'rounded-br-sm bg-ledger-ink text-ledger-paper'
        : 'rounded-bl-sm border border-ledger-line bg-base-100 text-ledger-ink' ">
        {{ supportMessageResponse.message }}
      </div>

      <!-- Timestamp + status -->
      <span class="mt-1 font-mono text-[10px] text-ledger-ink/40">
        {{ formatDate( supportMessageResponse.createdAt ) }}
        <template>
          · {{ supportMessageResponse.senderIsAdmin ? 'Admin' : 'User' }}
        </template>
      </span>
    </div>
  </div>
</template>
