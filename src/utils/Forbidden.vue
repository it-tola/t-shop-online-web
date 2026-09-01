<template>
  <div class="w-full h-screen flex flex-col items-center justify-center">
    <svg class="w-1/2 md:w-1/3 lg:w-1/4 text-red-600" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 9v4m0 4h.01M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0z" />
    </svg>

    <div class="flex flex-col items-center justify-center">
      <p class="text-3xl md:text-4xl lg:text-5xl text-gray-800 mt-12">
        403 — Forbidden
      </p>
      <p class="md:text-lg lg:text-xl text-gray-600 mt-8 max-w-xl text-center">
        You don't have permission to access this page. If you believe this is an error, contact an administrator.
      </p>
      <RouterLink to="/" class="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-gray-100 px-4 py-2 mt-12 rounded transition duration-150" title="Return Home">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clip-rule="evenodd" />
        </svg>
        <span>Return Home</span>
      </RouterLink>
    </div>
  </div>
</template>

<script setup lang="ts">
// static forbidden page
</script>
