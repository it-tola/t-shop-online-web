<template>
  <div class="w-full">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-sm font-medium text-gray-300">Market Cap</h3>

      <select v-model=" selectedMonth "
        class="bg-[#171924] border border-[#222531] text-gray-200 text-xs rounded px-2 py-1 outline-none focus:border-[#3A11C7]">
        <option v-for=" m in monthOptions " :key=" m.value " :value=" m.value ">
          {{ m.label }}
        </option>
      </select>
    </div>

    <div class="h-[350px] w-full relative">
      <Line :data=" chartData " :options=" chartOptions " />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { Line } from 'vue-chartjs';
import
{
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  type ScriptableContext
} from 'chart.js';

ChartJS.register( CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler );

// -----------------------------
// 1. Raw data, grouped by month
// -----------------------------
// Only prices are stored per month — labels (1, 2, 3 ... last day) are
// generated automatically based on how many days are in that month.
type MonthlyData = Record<string, number[]>;

const rawDataByMonth: MonthlyData = {
  '2026-01': [ 1.85, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 1.85, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 1.85, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 10.25 ],
  '2026-02': [ 1.85, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.15, 2.2, 2.25, 2.2, 2.25, 2.3, 2.25, 2.3, 2.35, 2.3, 2.35, 2.4 ],
  '2026-03': [ 1.85, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.3, 2.25, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 150.3, 2.25, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 200.15 ],
  '2026-04': [ 1.85, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.15, 2.2, 2.25, 2.2, 2.25, 2.3, 2.25, 2.3, 2.35, 2.3, 2.35, 2.4, 2.42, 2.45 ],
  '2026-05': [ 2.05, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.3, 2.28, 2.33, 2.38, 2.33, 2.38, 2.43, 2.38, 2.43, 2.48, 2.43, 2.48, 2.53, 2.48, 2.53, 2.58, 2.53, 2.58, 2.63, 2.58, 2.68 ],
  '2026-06': [ 2.48, 2.5, 2.52, 2.49, 2.55, 2.6, 2.58, 2.65, 2.7, 2.68, 2.75, 2.78, 2.72, 2.76, 2.80, 2.75, 2.79, 2.83, 2.76, 2.80, 2.84, 2.77, 2.81, 2.85, 2.78, 2.82, 2.86, 2.79, 2.83, 2.87 ],
  '2026-07': [ 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85 ],
  '2026-08': [ 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85, 2.94, 2.8, 2.85, 2.94, 2.76, 2.8, 2.85 ],
  '2026-09': [ 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.3, 2.25, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15, 2.2, 2.3, 2.25, 1.9, 1.88, 1.95, 2.0, 1.98, 2.05, 2.1, 2.15 ],
  '2026-10': [ 2.5, 2.55, 2.60, 2.58, 2.65, 2.70, 2.68, 2.75, 2.80, 2.78, 2.85, 2.90, 2.82, 2.88, 2.92, 2.85, 2.91, 2.95, 2.88, 2.94, 2.98, 2.91, 2.97, 3.00, 2.93, 2.99, 3.03, 2.96, 3.02, 3.06, 2.99 ],
  '2026-11': [ 2.22, 2.32, 2.28, 2.35, 2.40, 2.38, 2.45, 2.50, 2.48, 2.55, 2.3, 2.1, 2.32, 2.28, 2.35, 2.40, 2.38, 2.45, 2.50, 2.48, 2.55, 2.3, 2.1, 2.32, 2.28, 2.35, 2.40, 2.38, 2.45, 2.50 ],
  '2026-12': [ 2.58, 2.65, 2.62, 2.68, 2.72, 2.69, 2.75, 2.78, 2.73, 2.79, 2.82, 2.85, 2.88, 2.91, 2.94, 2.97, 3.00, 3.03, 3.06, 3.09, 3.12, 3.15, 3.18, 3.21, 3.24, 3.27, 3.30, 3.33, 3.36, 3.39, 3.42 ],
};

// Returns how many days are in a given 'YYYY-MM' month (handles leap years etc.)
function getDaysInMonth ( key: string ): number
{
  const [ year, month ] = key.split( '-' ).map( Number );
  return new Date( year, month, 0 ).getDate();
}

// Generates ['1', '2', '3', ... lastDay] for a given month
function getDayLabels ( key: string ): string[]
{
  const days = rawDataByMonth[ key ]?.length ?? getDaysInMonth( key );

  return Array.from( { length: days }, ( _, i ) => `${ i + 1 }` );
}

// -----------------------------
// 2. Month selector state
// -----------------------------
const monthOptions = Object.keys( rawDataByMonth )
  .sort()
  .map( ( key ) =>
  {
    const [ year, month ] = key.split( '-' );
    const label = new Date( Number( year ), Number( month ) - 1 )
      .toLocaleString( 'en-US', { month: 'long', year: 'numeric' } );
    return { value: key, label };
  } );

// Default to the most recent month
const now = new Date();

const currentMonth = `${ now.getFullYear() }-${ String( now.getMonth() + 1 ).padStart( 2, '0' ) }`;

const selectedMonth = ref(
  rawDataByMonth[ currentMonth ]
    ? currentMonth
    : monthOptions[ monthOptions.length - 1 ]?.value ?? ''
);

const chartData = ref<{
  labels: string[];
  datasets: any[];
}>( {
  labels: [],
  datasets: [],
} );

function buildDataset ()
{
  const prices = rawDataByMonth[ selectedMonth.value ];
  if ( !prices ) return;

  const labels = getDayLabels( selectedMonth.value );

  chartData.value = {
    labels,
    datasets: [
      {
        label: 'Market Cap',
        data: prices,
        borderWidth: 3,
        pointRadius: 1,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: '#C900BD',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        tension: 0.4,
        fill: false,

        borderColor: ( context: ScriptableContext<'line'> ) =>
        {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if ( !chartArea ) return '#0B84CE';

          const gradient = ctx.createLinearGradient( chartArea.left, 0, chartArea.right, 0 );
          gradient.addColorStop( 0, '#0B84CE' );
          gradient.addColorStop( 0.2, '#224CD1' );
          gradient.addColorStop( 0.4, '#3A11C7' );
          gradient.addColorStop( 0.6, '#7107C6' );
          gradient.addColorStop( 0.8, '#C900BD' );
          gradient.addColorStop( 1, '#D80155' );
          return gradient;
        },
      },
    ],
  };
}

onMounted( () =>
{
  setTimeout( buildDataset, 50 );
} );

watch( selectedMonth, () =>
{
  buildDataset();
} );

const chartOptions = ref( {
  responsive: true,
  maintainAspectRatio: false,

  animation: {
    duration: 1200,
    easing: 'easeInOutCubic' as const,
    onProgress ( ctx: { currentStep: number; numSteps: number } )
    {
      const progress = ctx.currentStep / ctx.numSteps
        ; ( ctx as any ).chart.options.plugins.clipReveal.progress = progress
    },
    onComplete ( ctx: { currentStep: number; numSteps: number } )
    {
      ; ( ctx as any ).chart.options.plugins.clipReveal.progress = 1
    },
  },

  plugins: {
    clipReveal: { progress: 0 },
    legend: { display: false },
    tooltip: {
      mode: 'index' as const,
      intersect: false,
      backgroundColor: '#171924',
      titleColor: '#a1a7bb',
      bodyColor: '#fff',
      borderColor: '#222531',
      borderWidth: 1,
      padding: 10,
      displayColors: false,
      callbacks: {
        label: ( context: any ) => `$${ context.raw.toFixed( 2 ) }`,
      },
    },
  },

  scales: {
    x: {
      grid: { color: 'rgba(255, 255, 255, 0.04)' },
      ticks: {
        color: '#64748b',
        font: { size: 11 },
        autoSkip: false,
        maxRotation: 0,
        minRotation: 0,
      },
    },
    y: {
      position: 'right' as const,
      grid: { color: 'rgba(255, 255, 255, 0.04)' },
      ticks: {
        color: '#64748b',
        font: { size: 11 },
        callback: ( value: any ) => `$${ Number( value ).toFixed( 2 ) }`,
      },
    },
  },
} )
</script>