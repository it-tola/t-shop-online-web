<template>
  <div class="space-y-6 animate-fade-in animation-delay-1400">
    <!-- Stat Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5">
      <StatCard v-for=" ( stat, i ) in stats " :key=" stat.label " :stat=" stat " :delay=" i * 80 " />
    </div>

    <!-- Chart + Countries -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 shadow p-5 mt-6 ">
      <div class="lg:col-span-2">
        <SalesChart :data=" salesData " />
      </div>
      <div class="lg:col-span-1">
        <TopCountries :countries=" countries " />
      </div>
    </div>

    <!-- Recent Purchases -->
    <RecentPurchases :purchases=" purchases " />
  </div>
</template>

<script setup lang="ts">
import StatCard from '../components/StatCard.vue'
import SalesChart from '../components/SaleChart.vue'
import TopCountries from '../components/TopCountries.vue'
import RecentPurchases from '../components/RecentPurchases.vue'
import { CircleDollarSign, DollarSign, Users } from 'lucide-vue-next';
import type { StatCard as StatCardType, SalesDataPoint, CountrySale, Purchase } from '../types'

const stats: StatCardType[] = [
  { label: 'Total Sales', value: '41,308', prefix: DollarSign, change: 15, icon: CircleDollarSign, trend: 'up' },
  { label: 'Total Revenue', value: '15,220', prefix: DollarSign, change: 12, icon: CircleDollarSign, trend: 'up' },
  { label: 'Total Visitors', value: '27,645', change: -10, icon: Users, trend: 'down' },
]

const salesData: SalesDataPoint[] = [
  { day: 'Sat', value: 3200 },
  { day: 'Sun', value: 7560 },
  { day: 'Mon', value: 5100 },
  { day: 'Tue', value: 9800 },
  { day: 'Wed', value: 6400 },
  { day: 'Thu', value: 11200 },
  { day: 'Fri', value: 8700 },
]

const countries: CountrySale[] = [
  { country: 'United States', percent: 50, color: 'bg-brand-600' },
  { country: 'United Kingdom', percent: 20, color: 'bg-indigo-400' },
  { country: 'Bangladesh', percent: 10, color: 'bg-sky-400' },
]

const purchases: Purchase[] = [
  { date: '27 Aug 2022 at 3:30 PM', purchaseNo: 'F127G12H12176', product: 'Macbook Pro 16" 28Ram', price: '$12,120', status: 'Paid' },
  { date: '26 Aug 2022 at 4:30 PM', purchaseNo: 'F127G12H12290', product: 'iPhone 13 Pro 256GB', price: '$10,654', status: 'Paid' },
  { date: '25 Aug 2022 at 6:30 AM', purchaseNo: 'F127G12H12380', product: 'iMac 27" 16 Ram 520 Ssd', price: '$15,899', status: 'Paid' },
  { date: '24 Aug 2022 at 1:00 PM', purchaseNo: 'F127G12H12401', product: 'iPad Pro M2 12.9"', price: '$2,340', status: 'Pending' },
  { date: '23 Aug 2022 at 9:15 AM', purchaseNo: 'F127G12H12415', product: 'AirPods Pro 2nd Gen', price: '$589', status: 'Cancelled' },
]
</script>
