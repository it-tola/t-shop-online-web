<script setup lang="ts">
import type { Seller } from '../types/types.ts'
import VerifiedBadge from './VerifiedBadge.vue'

defineProps<{ seller: Seller }>()
</script>

<template>
  <aside class="flex h-full w-full flex-col overflow-y-auto border-l border-ledger-line bg-base-100 lg:w-70">
    <!-- Profile -->
    <div class="flex flex-col items-center border-b border-ledger-line px-6 py-8 text-center">
      <div class="relative">
        <div v-if=" seller.avatar " class="h-20 w-20 rounded-full overflow-hidden bg-ledger-paper">
          <img fetchpriority="high" :src=" seller.avatar " class="h-full w-full object-cover" :alt=" seller.name " />
        </div>
        <div v-else
          class="flex h-20 w-20 items-center justify-center rounded-full border-2 border-ledger-line bg-ledger-paper text-2xl font-bold text-stamp-bronze uppercase">
          {{ seller.name.charAt( 0 ) }}
        </div>
        <span v-if=" seller.verified "
          class="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-stamp-teal text-base-100 ring-2 ring-base-100">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd"
              d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
              clip-rule="evenodd" />
          </svg>
        </span>
      </div>
      <h3 class="mt-3 font-display text-base font-semibold text-ledger-ink">{{ seller.name }}</h3>
      <div class="mt-1 flex items-center gap-1 text-sm text-ledger-ink/70">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-stamp-amber" viewBox="0 0 20 20"
          fill="currentColor">
          <path fill-rule="evenodd"
            d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L10 18.354l-4.627 2.826c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z"
            clip-rule="evenodd" />
        </svg>
        <span class="font-mono font-semibold">{{ seller.rating }}</span>
        <span class="text-ledger-ink/45">({{ seller.reviewCount }} reviews)</span>
      </div>
      <VerifiedBadge v-if=" seller.verified " tone="teal" label="Identity Verified" class="mt-3" />
    </div>

    <!-- Contact info -->
    <div class="border-b border-ledger-line px-6 py-5">
      <h4 class="font-display text-xs font-semibold uppercase tracking-[0.14em] text-ledger-ink/50">Contact Info</h4>
      <div class="mt-3 space-y-2.5 text-sm">
        <div class="flex items-center gap-2.5 text-ledger-ink/80">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 text-ledger-ink/40" viewBox="0 0 20 20"
            fill="currentColor">
            <path d="M3 4a2 2 0 00-2 2v1.161l8.441 4.221a1.25 1.25 0 001.118 0L19 7.162V6a2 2 0 00-2-2H3z" />
            <path d="M19 8.839l-7.77 3.885a2.75 2.75 0 01-2.46 0L1 8.839V14a2 2 0 002 2h14a2 2 0 002-2V8.839z" />
          </svg>
          <span class="truncate font-mono text-[13px]">{{ seller.email }}</span>
        </div>
        <div class="flex items-center gap-2.5 text-ledger-ink/80">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 text-ledger-ink/40" viewBox="0 0 20 20"
            fill="currentColor">
            <path fill-rule="evenodd"
              d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-.405 1.412l-.826.826a11.5 11.5 0 005.16 5.16l.826-.826a1.5 1.5 0 011.412-.405l3.223.716A1.5 1.5 0 0118 14.352V15.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 013.43 8.326 12.898 12.898 0 013 5V3.5z"
              clip-rule="evenodd" />
          </svg>
          <span class="font-mono text-[13px]">{{ seller.phone }}</span>
        </div>
      </div>
    </div>

    <!-- Location -->
    <div class="border-b border-ledger-line px-6 py-5">
      <h4 class="font-display text-xs font-semibold uppercase tracking-[0.14em] text-ledger-ink/50">Location</h4>
      <div class="mt-3 flex items-center gap-1.5 text-sm text-ledger-ink/80">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 text-ledger-ink/40" viewBox="0 0 20 20"
          fill="currentColor">
          <path fill-rule="evenodd"
            d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z"
            clip-rule="evenodd" />
        </svg>
        <span>{{ seller.location }} <span class="text-ledger-ink/45">({{ seller.distance }})</span></span>
      </div>

      <!-- Stylized static map, matches the ledger palette rather than a generic embed -->
      <div class="relative mt-3 h-28 overflow-hidden rounded-lg border border-ledger-line bg-ledger-paper">
        <svg viewBox="0 0 260 110" class="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="260" height="110" fill="#F1EFE9" />
          <path d="M0 70 Q60 40 130 60 T260 45" stroke="#D8D3C7" stroke-width="10" fill="none" />
          <path d="M20 0 L45 110" stroke="#D8D3C7" stroke-width="6" fill="none" />
          <path d="M180 0 L210 110" stroke="#D8D3C7" stroke-width="6" fill="none" />
          <circle cx="140" cy="58" r="6" fill="#B3552F" />
          <circle cx="140" cy="58" r="10" fill="#B3552F" opacity="0.2" />
        </svg>
      </div>
    </div>

    <!-- Actions -->
    <div class="space-y-2 px-6 py-5">
      <button type="button" aria-label="Contact Seller"
        class="btn w-full gap-2 rounded-full border-none bg-ledger-ink text-sm font-medium normal-case text-ledger-paper hover:bg-ledger-ink/90">
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd"
            d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-.405 1.412l-.826.826a11.5 11.5 0 005.16 5.16l.826-.826a1.5 1.5 0 011.412-.405l3.223.716A1.5 1.5 0 0118 14.352V15.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 013.43 8.326 12.898 12.898 0 013 5V3.5z"
            clip-rule="evenodd" />
        </svg>
        Contact Seller
      </button>
      <button type="button" aria-label="Report Transaction"
        class="btn w-full gap-2 rounded-full border border-ledger-line bg-transparent text-sm font-medium normal-case text-ledger-ink hover:bg-ledger-paper">
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd"
            d="M18 10A8 8 0 112 10a8 8 0 0116 0zM8.94 6.94a.75.75 0 11-1.061-1.061 3 3 0 112.871 5.026v.345a.75.75 0 01-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 108.94 6.94zM10 15a1 1 0 100-2 1 1 0 000 2z"
            clip-rule="evenodd" />
        </svg>
        Report Transaction
      </button>
    </div>
  </aside>
</template>
