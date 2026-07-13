<script setup lang="ts">
import type { Message } from '../types/types'
import { seller } from '../types/mockData'

defineProps<{ message: Message }>()
</script>

<template>
  <div class="flex items-end gap-2" :class=" message.sender === 'me' ? 'flex-row-reverse' : 'flex-row' ">
    <img v-if=" message.sender === 'them' " :src=" seller.avatar "
      class="h-7 w-7 shrink-0 rounded-full ring-1 ring-ledger-line" alt="" />
    <div v-else class="w-7 shrink-0" />

    <div class="flex max-w-[75%] flex-col" :class=" message.sender === 'me' && 'items-end' ">
      <div class="rounded-2xl px-4 py-2.5 text-sm leading-relaxed" :class=" message.sender === 'me'
          ? 'rounded-br-sm bg-ledger-ink text-ledger-paper'
          : 'rounded-bl-sm border border-ledger-line bg-base-100 text-ledger-ink'
        ">
        {{ message.text }}
      </div>
      <span class="mt-1 font-mono text-[10px] text-ledger-ink/40">
        {{ message.timestamp }}<template v-if=" message.status "> · {{ message.status === 'read' ? 'Read' : 'Sent'
          }}</template>
      </span>
    </div>
  </div>
</template>
