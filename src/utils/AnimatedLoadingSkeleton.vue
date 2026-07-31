<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'

interface GridConfig {
  numCards: number
  cols: number
  xBase: number
  yBase: number
  xStep: number
  yStep: number
}

const windowWidth = ref(0)
const iconPos = reactive({ x: 40, y: 60, scale: 1 })

let pathTimer: ReturnType<typeof setInterval> | null = null
let pathQueue: { x: number; y: number }[] = []
let pathIndex = 0

function getGridConfig(width: number): GridConfig {
  const numCards = 6
  const cols = width >= 1024 ? 3 : width >= 640 ? 2 : 1
  return { numCards, cols, xBase: 40, yBase: 60, xStep: 210, yStep: 230 }
}

function generateSearchPath(config: GridConfig) {
  const { numCards, cols, xBase, yBase, xStep, yStep } = config
  const rows = Math.ceil(numCards / cols)
  const allPositions: { x: number; y: number }[] = []

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (row * cols + col < numCards) {
        allPositions.push({ x: xBase + col * xStep, y: yBase + row * yStep })
      }
    }
  }

  const numRandomCards = 4
  const shuffled = allPositions.sort(() => Math.random() - 0.5).slice(0, numRandomCards)
  shuffled.push(shuffled[0])
  return shuffled
}

function runPathLoop(config: GridConfig) {
  pathQueue = generateSearchPath(config)
  pathIndex = 0
  if (pathTimer) clearInterval(pathTimer)

  const stepDuration = 2000
  iconPos.x = pathQueue[0].x
  iconPos.y = pathQueue[0].y

  pathTimer = setInterval(() => {
    pathIndex = (pathIndex + 1) % pathQueue.length
    iconPos.x = pathQueue[pathIndex].x
    iconPos.y = pathQueue[pathIndex].y
    iconPos.scale = 1.2
    setTimeout(() => (iconPos.scale = 1), stepDuration / 2)

    if (pathIndex === pathQueue.length - 1) {
      pathQueue = generateSearchPath(config)
    }
  }, stepDuration)
}

function handleResize() {
  windowWidth.value = window.innerWidth
}

onMounted(() => {
  windowWidth.value = window.innerWidth
  window.addEventListener('resize', handleResize)
  runPathLoop(getGridConfig(windowWidth.value))
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (pathTimer) clearInterval(pathTimer)
})

watch(windowWidth, (width) => {
  runPathLoop(getGridConfig(width))
})

const config = computed(() => getGridConfig(windowWidth.value))
const cards = computed(() => Array.from({ length: config.value.numCards }))
</script>

<template>
  <div class="w-full max-w-4xl mx-auto p-6 bg-white rounded-xl shadow-lg animate-frame-in">
    <div class="relative overflow-hidden rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div
        class="absolute z-10 pointer-events-none transition-all duration-[2000ms] ease-in-out"
        :style="{ left: `${iconPos.x}px`, top: `${iconPos.y}px`, transform: `scale(${iconPos.scale})` }"
      >
        <div class="bg-blue-500/20 p-3 rounded-full backdrop-blur-sm animate-glow-pulse">
          <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="(_, i) in cards"
          :key="i"
          :style="{ animationDelay: `${i * 0.1}s` }"
          class="bg-white rounded-lg shadow-sm p-4 animate-card-in transition-transform duration-200 hover:scale-[1.02]"
        >
          <div class="h-32 bg-gray-200 rounded-md mb-3 animate-shimmer" />
          <div class="h-3 w-3/4 bg-gray-200 rounded mb-2 animate-shimmer" />
          <div class="h-3 w-1/2 bg-gray-200 rounded animate-shimmer" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes frame-in {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
.animate-frame-in { animation: frame-in 0.5s ease-out forwards; }

@keyframes card-in {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-card-in { animation: card-in 0.4s ease-out forwards; opacity: 0; }

@keyframes glow-pulse {
  0%, 100% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.2); transform: scale(1); }
  50% { box-shadow: 0 0 35px rgba(59, 130, 246, 0.4); transform: scale(1.1); }
}
.animate-glow-pulse { animation: glow-pulse 1s ease-in-out infinite; }

@keyframes shimmer {
  0%, 100% { background-color: #f3f4f6; }
  50% { background-color: #e5e7eb; }
}
.animate-shimmer { animation: shimmer 1.5s ease-in-out infinite; }
</style>