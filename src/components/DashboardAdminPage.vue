<template>
  <div class="space-y-6 animate-fade-in animation-delay-1400 no-scrollbar">
    <!-- Stat Cards -->
    <div class="grid grid-cols-3 gap-2 sm:gap-4 px-1 sm:px-2 pb-2">
      <StatCard v-for=" ( stat, i ) in stats " :key=" stat.label " :stat=" stat " :delay=" i * 80 " />
    </div>
    <!-- Chart + Countries -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 px-2 pb-2">
      <div class="lg:col-span-2 shadow-xs sm:shadow border border-slate-100 dark:border-white/5 bg-white dark:bg-[#111318] rounded-xl sm:rounded-2xl p-3 sm:p-5">
        <SalesChart />
      </div>
      <div class="lg:col-span-1 shadow-xs sm:shadow border border-slate-100 dark:border-white/5 bg-white dark:bg-[#111318] rounded-xl sm:rounded-2xl p-3 sm:p-5">
        <TopCountries :countries=" countries " />
      </div>
    </div>
    <!-- Recent Purchases -->
    <RecentPurchases :purchases=" orderItem " />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import StatCard from './ThreeStatCard.vue'
import SalesChart from '../components/SaleChart.vue'
import TopCountries from '../components/Topsalecategory.vue'
import RecentPurchases from '../components/RecentPurchases.vue'
import { CircleDollarSign, DollarSign, Users } from 'lucide-vue-next';
import type { StatCard as StatCardType, CountrySale, Purchase } from '../types'
import type { ReportOrderProduct } from '../types/orderProduct.ts';
import { useOrderIteamStore } from '../stores/OrderIteam.store.ts';

const orderIteamStore = useOrderIteamStore()
const orderItem = ref<ReportOrderProduct[]>( [] )

const totalSales = ref( 0 )
const totalRevenue = ref( 0 )
const totalOrder = ref( 0 )

onMounted( async () =>
{
  try {
    if (!orderIteamStore.reportOrderProduct.length) {
      await orderIteamStore.handleReportOrderProduct()
    }
  } catch (error) {
    console.error('Failed to load dashboard sales summary:', error)
  } finally {
    orderItem.value = orderIteamStore.reportOrderProduct

    const paidOrders = orderItem.value.filter(item => item.paymentStatus?.toUpperCase() === 'PAID')
    totalRevenue.value = paidOrders.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0)
    totalOrder.value = orderItem.value.length
    totalSales.value = paidOrders.length
  }
} )

const stats = computed<StatCardType[]>( () => [
  {
    label: 'Total Orders',
    value: orderItem.value.filter( item => item.paymentStatus?.toUpperCase() === 'PAID' ).length,
    prefix: DollarSign,
    change: 15,
    icon: CircleDollarSign,
    trend: 'up'
  },
  {
    label: 'Total Amount',  
    value: totalRevenue.value,
    prefix: DollarSign,
    change: 12,
    icon: CircleDollarSign,
    trend: 'up'
  },
  {
    label: 'Total User Order',
    value: totalOrder.value,
    change: -10,
    icon: Users,
    trend: 'down'
  },
] )
const countries: CountrySale[] = [
  { country: 'United States', percent: 50, color: 'bg-brand-600' },
  { country: 'United Kingdom', percent: 20, color: 'bg-indigo-400' },
  { country: 'Bangladesh', percent: 10, color: 'bg-sky-400' },
]

</script>
