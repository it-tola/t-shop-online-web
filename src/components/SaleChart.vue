<template>
  <div class="card animate-slide-up animate-fade-in animate-delay-1400 shadow">
    <div class="flex items-center justify-between mb-6">
      <h2 class="font-semibold text-slate-800 text-base">Sales Overview</h2>
      <div class="flex items-center gap-1 bg-slate-50 rounded-xl p-1">
        <button v-for=" tab in tabs " :key=" tab " @click="activeTab = tab"
          class="px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
          :class=" activeTab === tab ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700' ">
          {{ tab }}
        </button>
      </div>
    </div>

    <!-- SVG Chart -->
    <div class="relative">
      <svg :viewBox=" `0 0 ${ svgWidth } ${ svgHeight }` " class="w-full" preserveAspectRatio="none"
        style="height: 180px">
        <defs>
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6366f1" stop-opacity="0.15" />
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0" />
          </linearGradient>
        </defs>

        <!-- Y-axis grid lines -->
        <g>
          <line v-for=" ( y, i ) in yGridLines " :key=" i " :x1=" padding.left " :y1=" y "
            :x2=" svgWidth - padding.right " :y2=" y " stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4,4" />
        </g>

        <!-- Area fill -->
        <path :d=" areaPath " fill="url(#areaGradient)" />

        <!-- Line -->
        <path :d=" linePath " fill="none" stroke="#6366f1" stroke-width="2.5" stroke-linecap="round"
          stroke-linejoin="round" />

        <!-- Tooltip dot -->
        <g v-if=" tooltip " :transform=" `translate(${ tooltip.x }, ${ tooltip.y })` ">
          <circle r="5" fill="white" stroke="#6366f1" stroke-width="2.5" />
          <!-- Vertical dashed line -->
          <line :x1=" 0 " :y1=" 0 " :x2=" 0 " :y2=" svgHeight - padding.bottom - tooltip.y " stroke="#6366f1"
            stroke-width="1.5" stroke-dasharray="3,3" opacity="0.6" />
        </g>

        <!-- Hover areas -->
        <rect v-for=" ( point, i ) in chartPoints " :key=" i " :x=" point.x - pointSpacing / 2 " y="0"
          :width=" pointSpacing " :height=" svgHeight " fill="transparent" class="cursor-pointer"
          @mouseenter="showTooltip( point )" @mouseleave="tooltip = null" />
      </svg>

      <!-- Tooltip bubble -->
      <div v-if=" tooltip "
        class="absolute -top-8 transform -translate-x-1/2 bg-success/80 text-green-600 text-xs font-semibold px-2.5 py-1 rounded-lg pointer-events-none shadow-lg"
        :style=" { left: `${ ( tooltip.x / svgWidth ) * 100 }%` } ">
        {{ tooltip.value.toLocaleString() }}
        <div class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-brand-600"></div>
      </div>
    </div>

    <!-- X-axis labels -->
    <div class="flex justify-between mt-2 px-2">
      <span v-for=" d in days " :key=" d " class="text-xs text-slate-400 font-medium">{{ d }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { SalesDataPoint } from '../types'

const props = defineProps<{ data: SalesDataPoint[] }>()

const svgWidth = 600
const svgHeight = 200
const padding = { top: 20, bottom: 20, left: 10, right: 10 }
const tabs = [ 'Product View', 'Add To Cart', 'Purchase' ]
const activeTab = ref( 'Product View' )

const days = computed( () => props.data.map( d => d.day ) )
const values = computed( () => props.data.map( d => d.value ) )
const maxVal = computed( () => Math.max( ...values.value ) * 1.2 )
const minVal = computed( () => 0 )

const yGridLines = computed( () =>
{
  const count = 4
  return Array.from( { length: count }, ( _, i ) =>
  {
    return padding.top + ( ( svgHeight - padding.top - padding.bottom ) / ( count - 1 ) ) * i
  } )
} )

const chartWidth = computed( () => svgWidth - padding.left - padding.right )
const chartHeight = computed( () => svgHeight - padding.top - padding.bottom )
const pointSpacing = computed( () => chartWidth.value / ( props.data.length - 1 ) )

const chartPoints = computed( () =>
  props.data.map( ( d, i ) => ( {
    x: padding.left + i * pointSpacing.value,
    y: padding.top + chartHeight.value - ( ( d.value - minVal.value ) / ( maxVal.value - minVal.value ) ) * chartHeight.value,
    value: d.value,
  } ) )
)

const linePath = computed( () =>
{
  const pts = chartPoints.value
  if ( !pts.length ) return ''
  const cp = ( a: { x: number; y: number }, b: { x: number; y: number } ) => ( {
    x: ( a.x + b.x ) / 2,
    y: ( a.y + b.y ) / 2,
  } )
  let d = `M ${ pts[ 0 ].x } ${ pts[ 0 ].y }`
  for ( let i = 0; i < pts.length - 1; i++ )
  {
    const mid = cp( pts[ i ], pts[ i + 1 ] )
    d += ` Q ${ pts[ i ].x } ${ pts[ i ].y } ${ mid.x } ${ mid.y }`
  }
  d += ` T ${ pts[ pts.length - 1 ].x } ${ pts[ pts.length - 1 ].y }`
  return d
} )

const areaPath = computed( () =>
{
  const pts = chartPoints.value
  if ( !pts.length ) return ''
  const bottom = svgHeight - padding.bottom
  return `${ linePath.value } L ${ pts[ pts.length - 1 ].x } ${ bottom } L ${ pts[ 0 ].x } ${ bottom } Z`
} )

interface TooltipState { x: number; y: number; value: number }
const tooltip = ref<TooltipState | null>( null )

function showTooltip ( point: { x: number; y: number; value: number } )
{
  tooltip.value = { x: point.x, y: point.y, value: point.value }
}
</script>
