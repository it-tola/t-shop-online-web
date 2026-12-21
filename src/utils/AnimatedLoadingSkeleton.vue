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
const selectedLocation = ref('New York, NY')
const isChangingLocation = ref(false)

const locations = [
  'New York, NY',
  'San Francisco, CA',
  'London, UK',
  'Tokyo, Japan',
  'Sydney, Australia'
]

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

  const numRandomCards = Math.min(4, allPositions.length)
  const shuffled = [...allPositions].sort(() => Math.random() - 0.5).slice(0, numRandomCards)
  if (shuffled.length > 0) shuffled.push(shuffled[0])
  return shuffled
}

function runPathLoop(config: GridConfig) {
  pathQueue = generateSearchPath(config)
  pathIndex = 0
  if (pathTimer) clearInterval(pathTimer)

  if (pathQueue.length === 0) return

  const stepDuration = 2000
  iconPos.x = pathQueue[0].x
  iconPos.y = pathQueue[0].y

  pathTimer = setInterval(() => {
    if (pathQueue.length === 0) return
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

function handleLocationChange(event: Event) {
  const target = event.target as HTMLSelectElement
  isChangingLocation.value = true
  selectedLocation.value = target.value

  // Simulate loading or resetting path loop on location change
  setTimeout(() => {
    runPathLoop(getGridConfig(windowWidth.value))
    isChangingLocation.value = false
  }, 300)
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
  <div class="w-full max-w-4xl mx-auto p-4 animate-frame-in space-y-4">
    
    <!-- Set Location Bar -->
    <div class="flex items-center justify-between bg-white border border-gray-100 p-3 rounded-md">
      <div class="flex items-center gap-2">
        <span class="text-xs font-semibold uppercase tracking-wider text-gray-400">Location:</span>
        <span class="text-xs font-bold text-gray-800">{{ selectedLocation }}</span>
      </div>
      
      <div class="relative">
        <select aria-label="Change location"
          @change="handleLocationChange"
          :value="selectedLocation"
          class="text-xs bg-gray-50 border border-gray-200 text-gray-700 font-medium py-1.5 px-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer"
        >
          <option v-for="loc in locations" :key="loc" :value="loc">
            Change to {{ loc }}
          </option>
        </select>
      </div>
    </div>

    <!-- Cards Grid -->
    <div 
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 transition-opacity duration-300"
      :class="isChangingLocation ? 'opacity-30' : 'opacity-100'"
    >
      <div
        v-for="(_, i) in cards"
        :key="i"
        :style="{ animationDelay: `${i * 0.1}s` }"
        class="bg-white border border-gray-100 rounded-xl shadow-xs p-4 animate-card-in transition-all duration-200 hover:scale-[1.02] hover:shadow-md"
      >
        <div class="h-32 bg-gray-200 rounded-md mb-3 animate-shimmer" />
        <!-- <div class="h-3 w-3/4 bg-gray-200 rounded mb-2 animate-shimmer" /> -->
        <div class="h-3 w-1/2 bg-gray-200 rounded animate-shimmer" />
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

@keyframes shimmer {
  0%, 100% { background-color: #f3f4f6; }
  50% { background-color: #e5e7eb; }
}
.animate-shimmer { animation: shimmer 1.5s ease-in-out infinite; }
</style>