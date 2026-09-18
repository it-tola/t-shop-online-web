<template>
    <div class="space-y-1.5" role="status" aria-busy="true" aria-label="Loading menu">
        <div v-for="n in count" :key="n" class="flex items-center gap-3 py-2.5 rounded-xl"
            :class="collapsed ? 'justify-center px-0' : 'px-3'">
            <div class="h-5 w-5 shrink-0 rounded bg-white/25 animate-pulse"></div>
            <div v-if="!collapsed" class="h-3.5 rounded bg-white/25 animate-pulse"
                :style="{ width: widths[n % widths.length] }"></div>
        </div>
    </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
    count?: number
    collapsed?: boolean
}>(), {
    count: 9,
    collapsed: false,
})

const widths = ['70%', '85%', '60%', '78%', '65%']
</script>