<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    imageUrl?: string
    endsInSeconds?: number
  }>(),
  {
    imageUrl:
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80',
    endsInSeconds: 5 * 3600 + 22 * 60 + 45,
  },
)

const remaining = ref( props.endsInSeconds )
let timer: ReturnType<typeof setInterval> | undefined

const formatted = computed( () =>
{
  const h = Math.floor( remaining.value / 3600 )
  const m = Math.floor( ( remaining.value % 3600 ) / 60 )
  const s = remaining.value % 60
  const pad = ( n: number ) => n.toString().padStart( 2, '0' )
  return `${ pad( h ) }:${ pad( m ) }:${ pad( s ) }`
} )

onMounted( () =>
{
  timer = setInterval( () =>
  {
    if ( remaining.value > 0 ) remaining.value -= 1
  }, 1000 )
} )

onBeforeUnmount( () =>
{
  if ( timer ) clearInterval( timer )
} )
</script>

<template>
  <div class="px-5">
    <div class="relative flex h-64 flex-col justify-end overflow-hidden rounded-3xl bg-gray-900 px-5 pb-5">
      <img :src=" imageUrl " alt="Model wearing winter essentials from the flash sale collection"
        class="absolute inset-0 h-full w-full object-cover opacity-90" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/10" />

      <span
        class="absolute right-5 top-5 rounded-full bg-white/15 px-3 py-1 text-right text-[11px] font-medium leading-tight text-white backdrop-blur-sm">
        NEW CHAPTER:<br />SPRING COLLECTION
        <span class="block text-[10px] font-normal text-white/80">LIMITED TIME OFFER</span>
      </span>

      <span class="relative mb-3 w-fit rounded-md bg-flash px-3 py-1 text-xs font-bold tracking-wide text-white">
        FLASH SALE
      </span>

      <h2 class="relative text-3xl font-extrabold leading-tight text-white">
        Up to 70% Off<br />Winter Essentials
      </h2>

      <p class="relative mt-2 text-sm text-white/90">
        Ends in <span class="font-semibold tabular-nums">{{ formatted }}</span>
      </p>
    </div>
  </div>
</template>
