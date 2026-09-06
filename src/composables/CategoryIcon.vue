<script setup lang="ts">
import type { CategoryId } from '../types/menu'

defineProps<{
  id: CategoryId
}>()
</script>

<template>
  <svg
    v-if="id === 'bar'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M4 4h16l-6.5 8v6.5h3.5M13.5 18.5h-6" />
    <path d="M9.5 12L4 4" />
  </svg>

  <svg
    v-else-if="id === 'food'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11" />
    <path d="M16 3c-1.4 1.6-1.4 5.4 0 7 .5.6.8 1.3.8 2.1V21" />
  </svg>

  <svg
    v-else-if="id === 'wine'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M7 3h10c0 5-2 8-5 8s-5-3-5-8Z" />
    <path d="M12 11v7M8.5 21h7" />
  </svg>

  <svg
    v-else-if="id === 'soup'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M4 11h16a8 6 0 0 1-16 0Z" />
    <path d="M9 11c-.6-1-.6-2 0-3M12 11c-.6-1-.6-2 0-3M15 11c-.6-1-.6-2 0-3" />
  </svg>

  <svg
    v-else-if="id === 'pizza'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M12 3 3 20h18L12 3Z" />
    <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    <circle cx="10" cy="16" r="0.8" fill="currentColor" />
    <circle cx="14" cy="15.5" r="0.8" fill="currentColor" />
  </svg>

  <svg
    v-else
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M3 12c3-4 8-6 12-4 3 1.5 5 3 6 4-1 1-3 2.5-6 4-4 2-9 0-12-4Z" />
    <circle cx="16" cy="11" r="0.8" fill="currentColor" />
    <path d="M3 12 1 9m2 3-2 3" />
  </svg>
</template>
