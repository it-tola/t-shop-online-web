<script setup lang="ts">
import { ref } from 'vue'

export function usePagination() {
  const page = ref(1)
  const size = ref(10)

  const nextPage = () => page.value++
  const prevPage = () => page.value--

  return {
    page,
    size,
    nextPage,
    prevPage
  }
}</script>