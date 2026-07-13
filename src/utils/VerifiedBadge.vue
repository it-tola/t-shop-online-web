<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'teal' | 'amber'
    label?: string
  }>(),
  { tone: 'teal', label: 'Verified' }
)
</script>

<template>
  <span :class="['stamp', tone === 'teal' ? 'stamp-teal' : 'stamp-amber']">
    <svg
      v-if="tone === 'teal'"
      xmlns="http://www.w3.org/2000/svg"
      class="h-3 w-3"
      viewBox="0 0 20 20"
      fill="currentColor"
    >
      <path
        fill-rule="evenodd"
        d="M10 1.5a2.25 2.25 0 00-2.062 1.34l-.352.804a.75.75 0 01-.567.44l-.87.126a2.25 2.25 0 00-1.812 3.09l.34.82a.75.75 0 01-.176.828l-.63.61a2.25 2.25 0 000 3.284l.63.61a.75.75 0 01.176.828l-.34.82a2.25 2.25 0 001.812 3.09l.87.127a.75.75 0 01.567.44l.352.803A2.25 2.25 0 0010 20.5a2.25 2.25 0 002.062-1.34l.352-.804a.75.75 0 01.567-.44l.87-.126a2.25 2.25 0 001.812-3.09l-.34-.82a.75.75 0 01.176-.828l.63-.61a2.25 2.25 0 000-3.284l-.63-.61a.75.75 0 01-.176-.828l.34-.82a2.25 2.25 0 00-1.812-3.09l-.87-.127a.75.75 0 01-.567-.44l-.352-.803A2.25 2.25 0 0010 1.5zm3.03 7.28a.75.75 0 00-1.06-1.06L9 10.69 7.53 9.22a.75.75 0 00-1.06 1.06l2 2a.75.75 0 001.06 0l3.5-3.5z"
        clip-rule="evenodd"
      />
    </svg>
    {{ label }}
  </span>
</template>
