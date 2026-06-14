<template>
	<div class="space-y-6 pb-24">
		<!-- Header/Summary Card -->
		<div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
			<div>
				<h2 class="text-lg font-bold text-slate-800">Your Orders</h2>
				<p class="text-sm text-slate-500 mt-0.5">Track your skincare orders and view purchase history.</p>
			</div>
			<div class="flex gap-4">
				<div class="text-center px-4 py-2 bg-emerald-50 rounded-xl">
					<p class="text-xs font-bold text-slate-400 uppercase tracking-wider">Active</p>
					<p class="text-lg font-bold text-emerald-600">2 Orders</p>
				</div>
				<div class="text-center px-4 py-2 bg-slate-50 rounded-xl">
					<p class="text-xs font-bold text-slate-400 uppercase tracking-wider">Completed</p>
					<p class="text-lg font-bold text-slate-700">14 Total</p>
				</div>
			</div>
		</div>

		<!-- Orders List -->
		<div class="space-y-4">
			<div v-for="order in orders" :key="order.id"
				class="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all duration-300">
				
				<!-- Order Header Row -->
				<div class="bg-slate-50/70 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100">
					<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
						<span class="text-sm font-bold text-slate-800">Order #{{ order.orderNo }}</span>
						<span class="text-xs text-slate-400 font-medium">{{ order.date }}</span>
					</div>
					<div class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
						<span class="text-sm font-extrabold text-slate-800">${{ order.totalAmount.toFixed(2) }}</span>
						<span :class="[
							'badge font-extrabold px-3 py-2 text-xs border-none',
							order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' :
							order.status === 'Processing' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
						]">
							{{ order.status }}
						</span>
					</div>
				</div>

				<!-- Order Body Row -->
				<div class="p-6">
					<div class="space-y-4">
						<div v-for="item in order.items" :key="item.name" class="flex gap-4">
							<!-- Item Emoji/Avatar -->
							<div class="w-12 h-12 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center text-2xl shrink-0">
								{{ item.emoji }}
							</div>
							
							<!-- Item Details -->
							<div class="flex-1 min-w-0">
								<h4 class="text-sm font-bold text-slate-800 truncate">{{ item.name }}</h4>
								<p class="text-xs text-slate-400 font-medium">Qty: {{ item.quantity }} • ${{ item.price.toFixed(2) }} each</p>
							</div>
						</div>
					</div>

					<!-- Actions Footer -->
					<div class="flex items-center justify-end gap-3 mt-6 pt-5 border-t border-slate-50">
						<button class="btn btn-ghost btn-sm text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl">
							View Receipt
						</button>
						<button :disabled="order.status === 'Delivered'"
							class="btn btn-primary btn-sm text-xs font-bold shadow-sm rounded-xl">
							{{ order.status === 'Delivered' ? 'Completed' : 'Track Package' }}
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface OrderItem {
	name: string
	quantity: number
	price: number
	emoji: string
}

interface Order {
	id: number
	orderNo: string
	date: string
	totalAmount: number
	status: 'Processing' | 'Shipped' | 'Delivered'
	items: OrderItem[]
}

const orders = ref<Order[]>([
	{
		id: 1,
		orderNo: 'SC-98273',
		date: 'June 14, 2026',
		totalAmount: 139.00,
		status: 'Processing',
		items: [
			{ name: 'Radiance Vitamin C Serum', quantity: 1, price: 85.00, emoji: '🌿' },
			{ name: 'Daily Shield SPF 50+', quantity: 1, price: 54.00, emoji: '🌤️' }
		]
	},
	{
		id: 2,
		orderNo: 'SC-97621',
		date: 'June 10, 2026',
		totalAmount: 136.00,
		status: 'Shipped',
		items: [
			{ name: 'Hyaluronic Cloud Cream', quantity: 2, price: 68.00, emoji: '☁️' }
		]
	},
	{
		id: 3,
		orderNo: 'SC-96102',
		date: 'May 28, 2026',
		totalAmount: 263.00,
		status: 'Delivered',
		items: [
			{ name: 'Retinol Renewal Serum', quantity: 1, price: 120.00, emoji: '✨' },
			{ name: 'Barrier Repair Moisturizer', quantity: 1, price: 95.00, emoji: '🌸' },
			{ name: 'Gentle Milky Cleanser', quantity: 1, price: 42.00, emoji: '🥛' }
		]
	}
])
</script>

<style scoped>
</style>
