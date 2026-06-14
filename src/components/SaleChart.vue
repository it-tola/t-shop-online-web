<template>
  <div class="flex items-center justify-between mb-4 ">
    <div>
      <!-- <span class="text-xs font-semibold uppercase tracking-wider text-gray-500">Market Cap</span> -->
      <h2 class="text-3xl font-bold tracking-tight text-white mt-1">
        $2.94B
      </h2>
    </div>
    <div
      class="flex items-center space-x-1 text-sm font-medium text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd"
          d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z"
          clip-rule="evenodd" />
      </svg>
      <span>+22.5%</span>
    </div>
  </div>

  <div class="h-[350px] w-full relative">
    <Line :data=" chartData " :options=" chartOptions " />
  </div>

  <div class="mt-3 flex justify-between items-center text-xs text-gray-600">
    <span>13 Jun, 2026</span>
    <div class="flex items-center space-x-1 opacity-60">
      <span class="font-bold tracking-tight text-white">CoinMarketCap</span>
      <span class="text-[10px] bg-gray-700 text-gray-300 px-1 rounded">USD</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'; // Added onMounted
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

const labels = [
  '13 Jun', '1:00 AM', '2:00 AM', '3:00 AM', '4:00 AM', '5:00 AM', '6:00 AM',
  '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM',
  '7:00 PM', '8:00 PM', '9:00 PM', 'Now'
];

const prices = [
  2.38, 2.35, 2.33, 2.34, 2.33, 2.32, 2.31, 2.32, 2.34, 2.35,
  2.38, 2.36, 2.38, 2.43, 2.58, 2.60, 2.68, 2.68, 2.71, 2.75,
  2.76, 2.85, 2.94
];

const chartData = ref<{
  labels: string[];
  datasets: any[];
}>( {
  labels: [],
  datasets: []
} );

onMounted( () =>
{
  setTimeout( () =>
  {
    chartData.value = {
      labels: labels,
      datasets: [
        {
          label: 'Market Cap',
          data: prices,
          borderWidth: 3,
          pointRadius: 0,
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
  }, 50 );
} );

// 2. Update chartOptions — replace your animations block
const chartOptions = ref( {
  responsive: true,
  maintainAspectRatio: false,

  // Remove the old animations.tension block
  animation: {
    duration: 1200,
    easing: 'easeInOutCubic' as const,
    onProgress ( ctx: { currentStep: number; numSteps: number } )
    {
      const progress = ctx.currentStep / ctx.numSteps
        // Drive the clip plugin's progress value
        ; ( ctx as any ).chart.options.plugins.clipReveal.progress = progress
    },
    onComplete ( ctx: { currentStep: number; numSteps: number } )
    {
      ; ( ctx as any ).chart.options.plugins.clipReveal.progress = 1
    },
  },

  plugins: {
    clipReveal: { progress: 0 }, // ← starts hidden, animates to 1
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
        label: ( context: any ) => `$${ context.raw.toFixed( 2 ) }B`,
      },
    },
  },

  scales: {
    x: {
      grid: { display: false },
      ticks: {
        color: '#64748b',
        font: { size: 11 },
        maxRotation: 0,
        autoSkip: true,
        maxTicksLimit: 8,
      },
    },
    y: {
      position: 'right' as const,
      min: 2.00,
      max: 4.00,
      grid: { color: 'rgba(255, 255, 255, 0.04)' },
      ticks: {
        color: '#64748b',
        font: { size: 11 },
        stepSize: 0.25,
        callback: ( value: any ) => `${ value.toFixed( 2 ) }B`,
      },
    },
  },
} )
</script>