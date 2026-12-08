<script setup lang="ts">
import { ref } from 'vue'
import TurnstileWidget from './TurnstileWidget.vue'

interface Props {
  siteKey?: string
  action?: string
  theme?: 'auto' | 'light' | 'dark'
  size?: 'normal' | 'flexible' | 'compact'
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'verified', token: string): void
  (e: 'verify', token: string): void
  (e: 'expired'): void
  (e: 'expire'): void
  (e: 'error', error?: any): void
}>()

const widgetRef = ref<InstanceType<typeof TurnstileWidget> | null>(null)

defineExpose({
  reset: () => widgetRef.value?.reset(),
  remove: () => widgetRef.value?.remove(),
  getResponse: () => widgetRef.value?.getResponse() || '',
})
</script>

<template>
  <TurnstileWidget
    ref="widgetRef"
    :site-key="siteKey"
    :action="action"
    :theme="theme"
    :size="size"
    @verify="(t) => { emit('verified', t); emit('verify', t); }"
    @expire="() => { emit('expired'); emit('expire'); }"
    @error="(e) => emit('error', e)"
  />
</template>
