<template>
	<div class="p-4 animate-fade-in animation-delay-1700">
		<div class="grid grid-cols-3 gap-2 sm:gap-4 pt-3 sm:pt-5" :class="{ hidden: isActiveForm }">
			<StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
		</div>
		<div class="hidden sm:block overflow-x-auto pt-5" v-show="!isActiveForm">
			<table class="table">
				<thead>
					<tr>
						<th>No</th>
						<th>OrderDate</th>
						<th>OrderNumber</th>
						<th>Thumbnail</th>
						<th>ProductName</th>
						<th>OrderStatus</th>
						<th>PaymentMethod</th>
						<th>PaymentStatus</th>
						<th>TotalAmount</th>
						<th>Quantity</th>
						<th>CustomerName</th>
						<th>OrderDate</th>
						<th>Action</th>
					</tr>
				</thead>
				<tbody>
					<SkealatonMore v-if="isLoading" :rows="5" :columns="orderColumns" />
					<tr v-else-if="retrievedCategory?.data.length == 0">
						<td colspan="13" class="text-center py-8 text-base-content/50">
							No data available
						</td>
					</tr>
					<tr v-else v-for="(od, index) in reportOrderProduct" :key="od.orderId">
						<td>{{ index + 1 }}</td>
						<td>
							{{ new Date(od.orderDate).toLocaleDateString('en-US', {
								year: 'numeric', month: 'short',
								day: 'numeric'
							}) }}
						</td>
						<td>{{ od.orderNumber }}</td>
						<td><img fetchpriority="high" class="w-12 h-12 object-cover" :src="od.imageUrl"
								:alt="od.productName">
						</td>
						<td class="text-xs max-w-[150px] truncate">{{ od.productName }}</td>
						<td class="px-6 py-4">
							<span
								class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
								:class="statusClass(od.orderStatus)">
								<span class="w-1.5 h-1.5 rounded-full" :class="statusDot(od.orderStatus)"></span>
								{{ od.orderStatus }}
							</span>
						</td>
						<td>{{ od.paymentMethodName }}</td>
						<td class="px-6 py-4">
							<span
								class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
								:class="statusClass(od.paymentStatus)">
								<span class="w-1.5 h-1.5 rounded-full" :class="statusDot(od.paymentStatus)"></span>
								{{ od.paymentStatus }}
							</span>
						</td>
						<td>{{ od.totalPrice }}</td>
						<td>{{ od.quantity }}</td>
						<td>{{ od.username }}</td>
						<td>{{ new Date(od.orderDate).toLocaleDateString("en-CA").replaceAll("-", "/") }}</td>
						<td>
							<div class="flex items-center gap-2 mt-2">
								<select :value="od.orderStatus"
									@change="updateStatus(od, ($event.target as HTMLSelectElement).value as UpdateOrderStatusRequest['orderStatus'])"
									class="select select-xs text-xs w-full cursor-pointer" title="Update Status">
									<option v-for="opt in orderStatusOptions" :key="opt" :value="opt">
										{{ opt }}
									</option>
								</select>
								<!-- <button
									class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
									title="លុប">
									<Trash :size="13" />
								</button> -->
							</div>
						</td>
					</tr>
				</tbody>
			</table>
		</div>
		<!-- mobile responsive -->
		<div class="sm:hidden p-1 mt-5">
			<div v-if="isLoading" class="col-span-2">
				<AnimatedLoadingSkeleton />
			</div>
			<div v-else class="grid grid-cols-2 gap-3 sm:gap-4">
				<!-- Filtered v-for loop directly on the grid item -->
				<template v-for="item in reportOrderProduct" :key="item.orderId">
					<div v-if="item.orderStatus === 'Delivered' || item.orderStatus === 'PAID' || item.orderStatus === 'PROCESSING'"
						class="bg-white rounded-lg shadow-sm hover:shadow border border-gray-200 text-xs overflow-hidden flex flex-col justify-between transition">
						<!-- Image Wrapper -->
						<div class="relative w-full h-32 sm:h-40 overflow-hidden bg-gray-100 group shrink-0">
							<img fetchpriority="high" :src="item.imageUrl" :alt="item.productName"
								class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
						</div>

						<!-- Card Content -->
						<div class="p-2.5 flex flex-col justify-between grow space-y-2">
							<div class="space-y-1">
								<!-- Date & Order Number -->
								<div class="flex items-center justify-between font-semibold text-gray-800">
									<span class="first-letter:uppercase truncate">{{ item.orderDate }}</span>
									<span class="text-gray-400 font-mono text-[11px] shrink-0">#{{ item.orderNumber
									}}</span>
								</div>

								<!-- Product Name -->
								<div class="font-medium text-gray-900 truncate" :title="item.productName">
									{{ item.productName }}
								</div>

								<!-- Status Badges -->
								<div class="flex flex-wrap items-center gap-1 pt-1">
									<span
										class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
										:class="statusClass(item.orderStatus)">
										<span class="w-1.5 h-1.5 rounded-full"
											:class="statusDot(item.orderStatus)"></span>
										{{ item.orderStatus }}
									</span>

									<span
										class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
										:class="statusClass(item.paymentStatus)">
										<span class="w-1.5 h-1.5 rounded-full"
											:class="statusDot(item.paymentStatus)"></span>
										{{ item.paymentStatus }}
									</span>
								</div>

								<!-- Payment Method -->
								<div class="text-[11px] text-gray-500 pt-0.5">
									Payment: <span class="font-medium text-gray-700">{{ item.paymentMethodName }}</span>
								</div>
							</div>

							<!-- Action Select Dropdown -->
							<div class="pt-1.5 border-t border-gray-100">
								<select :value="item.orderStatus"
									@change="updateStatus(item, ($event.target as HTMLSelectElement).value as UpdateOrderStatusRequest['orderStatus'])"
									class="select select-xs text-[11px] w-full cursor-pointer bg-gray-50 border-gray-200 rounded px-1.5 py-1"
									title="Update Status">
									<option v-for="opt in orderStatusOptions" :key="opt" :value="opt">
										{{ opt }}
									</option>
								</select>
							</div>
						</div>
					</div>
				</template>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Trash, CircleDollarSign, DollarSign, Users } from 'lucide-vue-next'
import type { ReportOrderProduct, UpdateOrderStatusRequest } from '../types/orderProduct.ts';
import type { SingleResponse } from '@/types/auth.ts';
import type { CategoryResponse } from '../types/category.ts';
import { useOrderIteamStore } from '../stores/OrderIteam.store.ts';
import StatCard from './ThreeStatCard.vue'
import type { StatCard as StatCardType } from '../types'
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue';
import SkealatonMore from '../utils/SkealatonMore.vue';
import type { SkeletonColumn } from '../types/types.ts';
import { orderNotificationService } from '../services/orderNotificationService';

const isActiveForm = ref(false);
const retrievedCategory = ref<SingleResponse<CategoryResponse[]> | null>(null);
const isLoading = ref(false)
const reportOrderProduct = ref<ReportOrderProduct[]>([]);
const orderReportProduct = useOrderIteamStore();

// must match backend enum: com.tola.rupp.kh.store.SkinCareStore.common.enums.OrderStatus
const orderStatusOptions: UpdateOrderStatusRequest["orderStatus"][] = [
	'PENDING',
	'PAID',
	'PROCESSING',
	'SHIPPING',
	'DELIVERED',
	'CANCELLED',
	'REFUNDED'
]

const stats = ref<StatCardType[]>([
	{
		label: 'Revenue',
		value: 0,
		decimals: 2,
		prefix: DollarSign,
		icon: CircleDollarSign,
		change: 15,
		trend: 'up'
	},
	{
		label: 'Total Orders',
		value: 0,
		decimals: 0,
		icon: Users,
		change: 12,
		trend: 'up'
	},
	{
		label: 'Total Customers',
		value: 0,
		decimals: 0,
		icon: Users,
		change: -10,
		trend: 'down'
	}
])

const updateStatus = async (
	order: ReportOrderProduct,
	status: UpdateOrderStatusRequest["orderStatus"]
) => {
	const previousStatus = order.orderStatus;
	try {
		// optimistic update so the select reflects the choice immediately
		order.orderStatus = status;

		await orderReportProduct.handleUpdateStatusOrderProduct(
			order.orderId,
			{
				orderStatus: status
			}
		);

		console.log("Order status updated");
	} catch (error) {
		// revert on failure
		order.orderStatus = previousStatus;
		console.error("Update status failed:", error);
	}
};

function statusClass(status: string): string {
	const map: Record<string, string> = {
		PENDING: 'bg-amber-50 text-amber-700',
		PAID: 'bg-emerald-50 text-emerald-700',
		PROCESSING: 'bg-indigo-50 text-indigo-700',
		SHIPPING: 'bg-cyan-50 text-cyan-700',
		DELIVERED: 'bg-blue-300 text-primary',
		CANCELLED: 'bg-rose-50 text-rose-600',
		REFUNDED: 'bg-gray-100 text-gray-600'
	}
	return map[status] ?? 'bg-slate-100 text-slate-600'
}

function statusDot(status: string): string {
	const map: Record<string, string> = {
		PENDING: 'bg-amber-500',
		PAID: 'bg-emerald-500',
		PROCESSING: 'bg-indigo-500',
		SHIPPING: 'bg-cyan-500',
		DELIVERED: 'bg-blue-800',
		CANCELLED: 'bg-rose-500',
		REFUNDED: 'bg-gray-400'
	}
	return map[status] ?? 'bg-slate-400'
}

onMounted(async () => {
	isLoading.value = true; 
	try {
		await orderReportProduct.handleReportOrderProduct();
		reportOrderProduct.value = orderReportProduct.reportOrderProduct

		const active = orderReportProduct.reportOrderProduct.filter(item => item.orderStatus).length;
		const inactive = orderReportProduct.reportOrderProduct.filter(item => item.paymentStatus).length
		const totalCount = orderReportProduct.reportOrderProduct.reduce((sum, item) => sum + item.totalPrice, 0)
		stats.value[0].value = Number(totalCount.toFixed(2));
		stats.value[1].value = Number(inactive);
		stats.value[2].value = Number(active);
	} finally {
		isLoading.value = false; // 2. Turn skeleton loader OFF when done (success or error)
	}
});

const orderColumns = ref<SkeletonColumn[]>([
	{ type: 'text', class: 'h-4 w-6' },       // Index
	{ type: 'text', class: 'h-4 w-20' },      // Date
	{ type: 'text', class: 'h-4 w-24' },      // Order Number
	{ type: 'image', class: 'h-12 w-12' },    // Image
	{ type: 'text', class: 'h-4 w-32' },      // Product Name
	{ type: 'badge', class: 'h-6 w-20' },     // Order Status
	{ type: 'text', class: 'h-4 w-20' },      // Payment Method
	{ type: 'badge', class: 'h-6 w-20' },     // Payment Status
	{ type: 'text', class: 'h-4 w-12' },      // Total Price
	{ type: 'text', class: 'h-4 w-8' },       // Quantity
	{ type: 'text', class: 'h-4 w-20' },      // Username
	{ type: 'text', class: 'h-4 w-20' },      // Formatted Date
	{ type: 'actions', count: 1 }             // Actions (Select dropdown)
])
</script>