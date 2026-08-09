<script setup lang="ts">
import type { AuditAction } from '@/types/audit'

const props = defineProps<{ action: AuditAction }>()

const actionStyles: Record<AuditAction, string> = {
  CREATE: 'text-emerald-600',
  UPDATE: 'text-blue-600',
  DELETE: 'text-red-600',
  LOGIN: 'text-indigo-600',
  LOGOUT: 'text-slate-500',
}
</script>

<template>
  <span :class="['text-xs font-semibold', actionStyles[props.action]]">{{ props.action }}</span>
</template>