<script setup lang="ts">
import { ref } from 'vue'
import type { Order, ProfileTab } from '../types'

defineProps<{ orders: Order[] }>()

const tabs: ProfileTab[] = ['Order History', 'Wishlist', 'Reviews', 'Activity Log']
const activeTab = ref<ProfileTab>('Order History')

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(value)

const statusBadgeClass: Record<Order['status'], string> = {
  Shipped: 'bg-primary/10 text-primary',
  Delivered: 'bg-base-200 text-base-content/70',
  Processing: 'bg-warning/10 text-warning',
  Cancelled: 'bg-error/10 text-error',
}
</script>

<template>
  <div>
    <!-- Tabs -->
    <div role="tablist" class="flex gap-8 border-b border-base-300">
      <button type="button" aria-label="tap" v-for="tab in tabs" :key="tab" role="tab" :aria-selected="activeTab === tab"
        class="-mb-px border-b-2 px-1 pb-3 text-sm font-medium transition-colors" :class="activeTab === tab
            ? 'border-primary text-primary'
            : 'border-transparent text-base-content/50 hover:text-base-content'
          " @click="activeTab = tab">
        {{ tab }}
      </button>
    </div>

    <!-- Order History -->
    <div v-if="activeTab === 'Order History'" class="card mt-6 border border-base-300 bg-base-100 shadow-sm">
      <div class="flex items-center justify-between border-b border-base-300 bg-base-200/60 px-6 py-4">
        <h3 class="text-lg font-bold text-base-content">Recent Orders</h3>
        <a href="#" class="link link-primary text-sm font-medium no-underline hover:underline">View All</a>
      </div>

      <div class="overflow-x-auto">
        <table class="table">
          <thead>
            <tr class="text-xs uppercase tracking-wide text-base-content/50">
              <th class="font-medium">Order ID</th>
              <th class="font-medium">Date</th>
              <th class="font-medium">Status</th>
              <th class="text-right font-medium">Total</th>
              <th class="w-10"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id" class="hover">
              <td class="font-mono text-sm font-medium text-base-content">{{ order.id }}</td>
              <td class="text-sm text-base-content/70">{{ order.date }}</td>
              <td>
                <span class="badge rounded-md border-none px-3 py-3 text-xs font-semibold"
                  :class="statusBadgeClass[order.status]">
                  {{ order.status }}
                </span>
              </td>
              <td class="text-right font-mono text-sm text-base-content">{{ formatCurrency(order.total) }}</td>
              <td class="text-right">
                <button type="button" class="btn btn-ghost btn-xs btn-circle" aria-label="Order actions">
                  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M12 6a2 2 0 110-4 2 2 0 010 4zm0 8a2 2 0 110-4 2 2 0 010 4zm0 8a2 2 0 110-4 2 2 0 010 4z" />
                  </svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Empty states for the other tabs -->
    <div v-else class="card mt-6 border border-dashed border-base-300 bg-base-100">
      <div class="flex flex-col items-center gap-2 px-6 py-16 text-center">
        <p class="font-semibold text-base-content">Nothing here yet</p>
        <p class="max-w-sm text-sm text-base-content/50">
          {{ activeTab }} for this customer will show up here once there's activity to display.
        </p>
      </div>
    </div>
  </div>
</template>
