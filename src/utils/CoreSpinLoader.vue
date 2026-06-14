<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const loadingText = ref( 'Initializing' )
const states = [ 'Loading...', 'Fetching Data..', 'Syncing...', 'Processing..', 'Optimizing...' ]
let i = 0
let interval: ReturnType<typeof setInterval>

onMounted( () =>
{
	interval = setInterval( () =>
	{
		i = ( i + 1 ) % states.length
		loadingText.value = states[ i ]
	}, 1000 )
} )

onUnmounted( () => clearInterval( interval ) )
</script>

<template>
	<div class="flex flex-col items-center justify-center min-h-[200px] gap-8">
		<div class="relative w-20 h-20 flex items-center justify-center">

			<!-- Base Glow -->
			<div class="absolute inset-0 rounded-full blur-xl animate-pulse bg-emerald-400/15 dark:bg-cyan-500/10" />

			<!-- Outer Dashed Ring -->
			<div
				class="absolute inset-0 rounded-full border border-dashed border-emerald-500/40 dark:border-cyan-500/20 animate-spin [animation-duration:10s]" />

			<!-- Main Arc -->
			<div
				class="absolute inset-1 rounded-full border-2 border-transparent border-t-emerald-500 dark:border-t-cyan-400 shadow-[0_0_6px_rgba(16,185,129,0.5)] dark:shadow-[0_0_10px_rgba(34,211,238,0.4)] animate-spin [animation-duration:2s]" />

			<!-- Reverse Arc -->
			<div
				class="absolute inset-3 rounded-full border-2 border-transparent border-b-green-600 dark:border-b-purple-500 shadow-[0_0_6px_rgba(22,163,74,0.4)] dark:shadow-[0_0_10px_rgba(168,85,247,0.4)] animate-spin [animation-duration:3s] [animation-direction:reverse]" />

			<!-- Inner Fast Ring -->
			<div
				class="absolute inset-5 rounded-full border border-transparent border-l-green-700/60 dark:border-l-white/50 animate-spin [animation-duration:1s]" />

			<!-- Orbital Dot -->
			<div class="absolute inset-0 animate-spin [animation-duration:4s]">
				<div
					class="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-emerald-600 dark:bg-cyan-400 shadow-[0_0_4px_rgba(16,185,129,0.9)] dark:shadow-[0_0_6px_rgba(34,211,238,0.8)]" />
			</div>

			<!-- Center Core -->
			<div
				class="absolute w-2 h-2 rounded-full animate-pulse bg-emerald-700 dark:bg-white shadow-[0_0_6px_rgba(16,185,129,0.6)] dark:shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
		</div>

		<!-- Text -->
		<div class="flex flex-col items-center gap-1 h-8 justify-center">
			<Transition name="fade-slide" mode="out-in">
				<span :key=" loadingText "
					class="text-[10px] font-medium tracking-[0.3em] uppercase text-emerald-700 dark:text-cyan-200/70">
					{{ loadingText }}
				</span>
			</Transition>
		</div>
	</div>
</template>

<style scoped>
.fade-slide-enter-active {
	transition: all 0.5s ease;
}

.fade-slide-enter-from {
	opacity: 0;
	transform: translateY(8px);
}
</style>