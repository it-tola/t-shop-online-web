<template>
    <tr v-for="n in rows" :key="n">
        <th>
            <div class="skeleton h-4 w-6"></div>
        </th>
        <td>
            <div class="flex items-center gap-3">
                <div class="skeleton h-4 w-28"></div>
            </div>
        </td>
        <td>
            <div class="skeleton h-4 w-16"></div>
        </td>
        <td>
            <div class="skeleton h-4 w-20"></div>
        </td>
        <td>
            <div class="skeleton h-6 w-16 rounded-full"></div>
        </td>
        <td>
            <div class="skeleton h-4 w-24"></div>
        </td>
        <td>
            <div class="skeleton h-4 w-24"></div>
        </td>
        <td>
            <div class="flex items-center gap-2">
                <div class="skeleton h-7 w-full rounded"></div>
                <div class="skeleton h-7 w-full rounded"></div>
            </div>
        </td>
    </tr>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
    rows?: number
}>(), {
    rows: 5,
})
</script>