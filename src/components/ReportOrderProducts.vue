<template>
	<div class="p-4 animate-fade-in animation-delay-1700 space-y-4">
		<!-- Summary Stat Cards (Always 1 row with grid-cols-3 like other features) -->
		<div class="grid grid-cols-3 gap-2 sm:gap-4 px-1 sm:px-2 pb-2">
			<StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
		</div>

		<!-- Search & Filter Bar -->
		<div
			class="bg-gray-50 dark:bg-[#111318] rounded-md p-4 sm:p-4 border border-slate-100 dark:border-white/5 flex flex-wrap items-center justify-between gap-3 transition-colors">
			<div class="flex flex-wrap items-center gap-2 flex-1 max-w-3xl">
				<!-- Search Input -->
				<div class="relative flex-1 min-w-55">
					<input aria-label="Search orders" v-model="searchQuery" type="search"
						placeholder="Search order #, product, customer, address..."
						class="input input-bordered input-sm w-full rounded-md pl-9 text-[14px] dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100 focus:bg-white dark:focus:bg-white/10" />
					<Search aria-hidden="true"
						class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
				</div>

				<!-- Order Status Filter -->
				<select aria-label="Filter by order status" v-model="filterStatus"
					class="select select-bordered select-sm rounded-md text-[14px] dark:bg-[#161a23] border-slate-200 dark:border-white/10 dark:text-slate-100 cursor-pointer">
					<option value="">All Order Statuses</option>
					<option v-for="s in orderStatusFilterOptions" :key="s" :value="s">{{ s }}</option>
				</select>

				<!-- Payment Status Filter -->
				<select aria-label="Filter by payment status" v-model="filterPaymentStatus"
					class="select select-bordered select-sm rounded-md text-[14px] dark:bg-[#161a23] border-slate-200 dark:border-white/10 dark:text-slate-100 cursor-pointer">
					<option value="">All Payments</option>
					<option value="PAID">PAID</option>
					<option value="UNPAID">UNPAID</option>
				</select>

				<!-- Refresh Button -->
				<button type="button" aria-label="refresh" @click="refreshOrders" :disabled="isLoading"
					class="btn btn-sm btn-ghost rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
					title="Refresh orders">
					<RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" aria-hidden="true" />
				</button>
			</div>

			<!-- Orders Counter -->
			<div class="text-xs text-slate-500 dark:text-slate-400 font-medium">
				Showing <span class="font-bold text-green-500 dark:text-emerald-400">{{ filteredOrders.length }}</span>
				of {{ reportOrderProduct.length }} orders
			</div>
		</div>

		<!-- Desktop Table (hidden on mobile) -->
		<div
			class="hidden sm:block bg-gray-50 dark:bg-[#111318] rounded-md border border-slate-100 dark:border-white/5 overflow-hidden transition-colors">
			<div class="overflow-x-auto">
				<table class="table">
					<thead>
						<tr
							class="bg-slate-50/70 dark:bg-white/5 text-slate-600 dark:text-slate-300 text-xs border-b border-slate-100 dark:border-white/5">
							<th class="w-12">No</th>
							<th>Date</th>
							<th>Order #</th>
							<th>Product</th>
							<th>Customer & Delivery Address</th>
							<th>Payment</th>
							<th>Amount</th>
							<th>Order Status</th>
							<th class="text-right">Action</th>
						</tr>
					</thead>
					<tbody>
						<SkealatonMore v-if="isLoading" :rows="5" :columns="orderColumns" />
						<tr v-else-if="filteredOrders.length === 0">
							<td colspan="9" class="text-center py-12 text-slate-400 text-sm">
								No orders found matching your search.
							</td>
						</tr>
						<tr v-else v-for="(od, index) in paginatedOrders" :key="od.orderId"
							class="hover:bg-slate-50/50 dark:hover:bg-white/3 border-b border-slate-50 dark:border-white/5 transition-colors">
							<!-- No -->
							<td class="font-medium text-slate-500 dark:text-slate-400 text-xs">
								{{ (currentPage - 1) * pageSize + index + 1 }}
							</td>

							<!-- Date -->
							<td class="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
								{{ formatDate(od.orderDate) }}
							</td>

							<!-- Order Number -->
							<td
								class="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
								#{{ od.orderNumber }}
							</td>

							<!-- Product (Thumbnail + Name + Brand/Category) -->
							<td class="max-w-55">
								<div class="flex items-center gap-2.5">
									<div @click="goToProduct(od.productId)"
										class="relative w-11 h-11 rounded-md overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 shrink-0 cursor-pointer hover:opacity-85 transition"
										title="Click to view product detail">
										<img v-if="od.imageUrl" class="w-full h-full object-cover" :src="od.imageUrl"
											:alt="od.productName" decoding="async" fetchpriority="high" />
										<div v-else
											class="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-bold">
											{{ (od.productName || 'Order').slice(0, 2).toUpperCase() }}
										</div>
										<span
											class="absolute bottom-0 right-0 px-1 text-[9px] font-bold bg-slate-900/80 text-white rounded-tl">
											x{{ od.quantity }}
										</span>
									</div>
									<div class="min-w-0">
										<div @click="goToProduct(od.productId)"
											class="text-xs font-bold text-slate-900 dark:text-slate-100 truncate cursor-pointer hover:text-green-500 dark:hover:text-emerald-400 transition"
											:title="od.productName">
											{{ od.productName }}
										</div>
										<div class="flex items-center gap-1 mt-0.5 flex-wrap">
											<span v-if="od.brandName"
												class="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded uppercase">
												{{ od.brandName }}
											</span>
											<span v-if="od.categoryName"
												class="text-[9px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-1.5 py-0.2 rounded">
												{{ od.categoryName }}
											</span>
										</div>
									</div>
								</div>
							</td>

							<!-- Customer & Delivery Address -->
							<td class="max-w-65">
								<div>
									<!-- Customer & Recipient Name -->
									<div class="flex items-center gap-1.5 flex-wrap">
										<span class="text-xs font-bold text-slate-800 dark:text-slate-200">
											{{ od.username || 'Customer' }}
										</span>
										<span v-if="od.recipientName && od.recipientName !== od.username"
											class="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-1.5 py-0.2 rounded">
											Recv: {{ od.recipientName }}
										</span>
										<span v-if="od.recipientPhone" class="text-[10px] text-slate-400 font-mono">
											{{ od.recipientPhone }}
										</span>
									</div>

									<!-- Delivery Address snippet -->
									<div v-if="od.address" class="flex items-start gap-1 mt-1 group">
										<MapPin class="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5"aria-hidden="true" />
										<p class="text-[14px] text-slate-600 dark:text-slate-400 truncate max-w-50"
											:title="od.address">
											{{ od.address }}
										</p>
										<button aria-label="copy" @click="copyToClipboard(od.address, 'Address')" type="button"
											class="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 transition cursor-pointer"
											title="Copy address">
											<Copy class="w-3 h-3" aria-hidden="true" />
										</button>
									</div>
									<div v-else class="text-[11px] text-slate-400 dark:text-slate-500 italic mt-0.5">
										No shipping address
									</div>
								</div>
							</td>

							<!-- Payment (Method + Status) -->
							<td class="whitespace-nowrap">
								<div class="space-y-1">
									<div class="text-xs font-semibold text-slate-700 dark:text-slate-300">
										{{ od.paymentMethodName || od.paymentMethod || '—' }}
									</div>
									<span
										class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight"
										:class="statusClass(od.paymentStatus)">
										<span class="w-1.5 h-1.5 rounded-full"
											:class="statusDot(od.paymentStatus)"></span>
										{{ od.paymentStatus || 'UNPAID' }}
									</span>
								</div>
							</td>

							<!-- Total Amount -->
							<td class="font-bold text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
								${{ Number(od.totalPrice || 0).toFixed(2) }}
							</td>

							<!-- Order Status & Quick Selector -->
							<td class="whitespace-nowrap">
								<div class="flex items-center gap-1.5">
									<span
										class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight"
										:class="statusClass(od.orderStatus)">
										<span class="w-1.5 h-1.5 rounded-full"
											:class="statusDot(od.orderStatus)"></span>
										{{ od.orderStatus }}
									</span>

									<select aria-label="Update order status" :value="normalizeStatus(od.orderStatus)"
										@change="updateStatus(od, ($event.target as HTMLSelectElement).value as UpdateOrderStatusRequest['orderStatus'])"
										class="select select-bordered select-xs text-[11px] font-semibold rounded-lg bg-white dark:bg-[#161a23] border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 cursor-pointer"
										title="Update Order Status">
										<option v-for="opt in getAvailableStatusOptions(od.orderStatus)" :key="opt"
											:value="opt">
											{{ opt }}
										</option>
									</select>
								</div>
							</td>

							<!-- Actions (Eye button for details drawer) -->
							<td class="text-right whitespace-nowrap">
								<button @click="openOrderDetails(od)" type="button" aria-label="View order details"
									class="btn btn-xs btn-ghost text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg"
									title="View Order Details & Shipping Slip">
									<Eye class="w-3.5 h-3.5" aria-hidden="true" />
									<span>Details</span>
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<!-- Desktop Pagination Bar -->
			<div v-if="totalPages > 1"
				class="px-6 py-3 border-slate-100 dark:border-white/5 flex items-center justify-between">
				<span class="text-[14px] text-slate-500 font-medium">
					Showing {{ (currentPage - 1) * pageSize + 1 }} - {{ Math.min(currentPage * pageSize, totalElements)
					}} of {{ totalElements }}
				</span>
				<div class="flex items-center gap-1">
					<button type="button" aria-label="Previous page" class="btn btn-xs rounded-lg" :disabled="currentPage === 1"
						@click="goToPage(currentPage - 1)">
						Prev
					</button>
					<button type="button" :aria-label="`Go to page ${p}`" v-for="p in displayedPages" :key="p" class="btn btn-xs rounded-lg min-w-7"
						:class="p === currentPage ? 'btn-active bg-green-500 text-white' : ''" :disabled="p === '…'"
						@click="typeof p === 'number' && goToPage(p)">
						{{ p }}
					</button>
					<button type="button" aria-label="Next page" class="btn btn-xs rounded-lg" :disabled="currentPage === totalPages"
						@click="goToPage(currentPage + 1)">
						Next
					</button>
				</div>
			</div>
		</div>

		<!-- Mobile Responsive View -->
		<div class="sm:hidden mt-2 mb-4">
			<div v-if="isLoading" class="py-4">
				<AnimatedLoadingSkeleton />
			</div>
			<div v-else-if="filteredOrders.length === 0"
				class="text-center py-12 text-slate-400 text-sm bg-white dark:bg-[#111318] rounded-2xl border border-slate-100 dark:border-white/5">
				No orders available
			</div>
			<div v-else class="mx-auto max-w-md flex flex-col space-y-3">
				<article v-for="item in paginatedOrders" :key="item.orderId"
					class="bg-white dark:bg-[#111318] rounded-md p-3.5 border border-slate-100 dark:border-white/5 flex flex-col gap-3 transition-all">
					<div class="flex gap-3">
						<!-- Thumbnail & Quantity Badge -->
						<div @click="goToProduct(item.productId)"
							class="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-white/5 shrink-0 border border-slate-100 dark:border-white/10 cursor-pointer hover:opacity-90 transition"
							title="Click to view product detail">
							<img v-if="item.imageUrl" class="w-full h-full object-cover" :src="item.imageUrl"
								:alt="item.productName" decoding="async" fetchpriority="high" />
							<div v-else
								class="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-white/5 text-slate-400 font-bold text-xs uppercase">
								{{ (item.productName || 'Order').slice(0, 2).toUpperCase() }}
							</div>
							<span
								class="absolute top-1 left-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-900/80 text-white tracking-tight">
								x{{ item.quantity }}
							</span>
						</div>

						<!-- Details Column -->
						<div class="flex flex-col justify-between flex-1 min-w-0">
							<div class="flex items-start justify-between gap-1">
								<div class="min-w-0 pr-1">
									<div class="flex items-center gap-1.5 flex-wrap">
										<span
											class="text-[14px] text-green-500 dark:text-green-600 font-bold uppercase tracking-tight truncate">
											{{ item.username || 'Customer' }}
										</span>
										<span v-if="item.brandName"
											class="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded uppercase">
											{{ item.brandName }}
										</span>
									</div>
									<h3 class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate leading-snug cursor-pointer hover:text-green-500 dark:hover:text-green-600 transition mt-0.5"
										:title="item.productName" @click="goToProduct(item.productId)">
										{{ item.productName }}
									</h3>
								</div>

								<!-- Order Status Badge -->
								<span
									class="inline-flex items-center gap-1 text-[10px] font-bold shrink-0 uppercase tracking-wide px-2 py-0.5 rounded-full"
									:class="statusClass(item.orderStatus)">
									<span class="w-1.5 h-1.5 rounded-full" :class="statusDot(item.orderStatus)"></span>
									{{ item.orderStatus }}
								</span>
							</div>

							<div class="flex items-center gap-1.5 text-slate-400 text-xs font-medium truncate mt-0.5">
								<span class="font-mono text-slate-500 dark:text-slate-400">#{{ item.orderNumber
								}}</span>
								<span>•</span>
								<span class="truncate">{{ formatDate(item.orderDate) }}</span>
							</div>

							<div class="flex items-baseline justify-between mt-1">
								<div class="flex items-baseline gap-1.5">
									<span class="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
										${{ Number(item.totalPrice || 0).toFixed(2) }}
									</span>
									<span v-if="item.paymentMethodName || item.paymentMethod"
										class="text-[11px] text-slate-400 truncate">
										({{ item.paymentMethodName || item.paymentMethod }})
									</span>
								</div>
								<span
									class="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase"
									:class="statusClass(item.paymentStatus)">
									{{ item.paymentStatus || 'UNPAID' }}
								</span>
							</div>
						</div>
					</div>

					<!-- Delivery Address Block on Mobile -->
					<div v-if="item.address"
						class="flex items-start justify-between gap-2 p-2.5 rounded-md dark:bg-white/3 border border-slate-100 dark:border-white/5">
						<div class="flex items-start gap-1.5 min-w-0">
							<MapPin aria-hidden="true" class="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
							<div class="min-w-0">
								<p v-if="item.recipientName"
									class="text-[11px] font-bold text-slate-700 dark:text-slate-300">
									{{ item.recipientName }}
									<span v-if="item.recipientPhone" class="font-normal text-slate-400 ml-1">({{
										item.recipientPhone }})</span>
								</p>
								<p class="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
									{{ item.address }}
								</p>
							</div>
						</div>
						<button type="button" aria-label="copy adress" @click="copyToClipboard(item.address, 'Address')"
							class="text-indigo-600 dark:text-indigo-400 p-1 hover:bg-white dark:hover:bg-white/10 rounded-md shrink-0 cursor-pointer"
							title="Copy Address">
							<Copy class="w-3.5 h-3.5" aria-hidden="true"/>
						</button>
					</div>

					<!-- Action Row: Update Status Dropdown + Details Button -->
					<div
						class="flex items-center justify-between gap-2 dark:bg-white/5 rounded-md p-2 border border-slate-100 dark:border-white/5">
						<div class="flex items-center gap-1.5 flex-1 min-w-0">
							<span class="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
								Status:
							</span>
							<select aria-label="Update order status" :value="normalizeStatus(item.orderStatus)"
								@change="updateStatus(item, ($event.target as HTMLSelectElement).value as UpdateOrderStatusRequest['orderStatus'])"
								class="select select-bordered select-xs text-xs font-semibold w-full max-w-42.5 cursor-pointer bg-white dark:bg-[#161a23] text-slate-800 dark:text-slate-100 rounded-md border-slate-200 dark:border-white/10"
								title="Update Order Status">
								<option v-for="opt in getAvailableStatusOptions(item.orderStatus)" :key="opt"
									:value="opt">
									{{ opt }}
								</option>
							</select>
						</div>

						<button @click="openOrderDetails(item)"
							class="btn btn-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg gap-1 border-none">
							<Eye aria-hidden="true" class="w-3 h-3" />
							<span>Details</span>
						</button>
					</div>
				</article>

				<!-- Mobile Pagination -->
				<div v-if="totalPages > 1" class="flex justify-center items-center gap-2 pt-2 pb-4">
					<button type="button" aria-label="Previous page" class="btn btn-xs rounded-lg" :disabled="currentPage === 1"
						@click="goToPage(currentPage - 1)">
						Prev
					</button>
					<span class="text-xs text-slate-500 font-medium">
						{{ currentPage }} / {{ totalPages }}
					</span>
					<button type="button" aria-label="Next page" class="btn btn-xs rounded-lg" :disabled="currentPage === totalPages"
						@click="goToPage(currentPage + 1)">
						Next
					</button>
				</div>
			</div>
		</div>

		<!-- Order Details & Shipping Slip Modal -->
		<div v-if="selectedOrder"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
			@click.self="selectedOrder = null">
			<div
				class="bg-white dark:bg-[#111318] rounded-md max-w-xl w-full p-5 sm:p-6 border border-slate-200 dark:border-white/10 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar">
				<!-- Modal Header -->
				<div class="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-white/10">
					<div>
						<div class="flex items-center gap-2">
							<h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
								Order #{{ selectedOrder.orderNumber }}
							</h3>
							<span
								class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
								:class="statusClass(selectedOrder.orderStatus)">
								<span class="w-1.5 h-1.5 rounded-full"
									:class="statusDot(selectedOrder.orderStatus)"></span>
								{{ selectedOrder.orderStatus }}
							</span>
						</div>
						<p class="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
							Placed on {{ formatDate(selectedOrder.orderDate) }}
						</p>
					</div>

					<button @click="selectedOrder = null" type="button" aria-label="Close order details"
						class="btn btn-sm btn-circle btn-ghost text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
						<X aria-hidden="true" class="w-4 h-4" />
					</button>
				</div>

				<!-- Section: Delivery & Recipient Details -->
				<div class="rounded-md p-4 border dark:bg-white/3 border-slate-200/80 dark:border-white/10 space-y-2.5">
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-1.5 text-[14px] font-bold text-slate-800 dark:text-slate-200">
							<Truck aria-hidden="true" class="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
							<span>Shipping & Delivery Details</span>
						</div>
						<span v-if="selectedOrder.address"
							class="text-[14px] font-semibold text-green-500 dark:text-green-400 bg-green-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
							Delivery Ready
						</span>
					</div>

					<!-- Recipient Name & Phone -->
					<div class="grid grid-cols-2 gap-2 pt-1 text-[14px]">
						<div>
							<span class="text-slate-400 block text-[10px]">Recipient Name</span>
							<span class="font-semibold text-slate-800 dark:text-slate-200">
								{{ selectedOrder.recipientName || selectedOrder.username || 'Customer' }}
							</span>
						</div>
						<div>
							<span class="text-slate-400 block text-[10px]">Recipient Phone</span>
							<span class="font-semibold text-slate-800 dark:text-slate-200">
								{{ selectedOrder.recipientPhone || '—' }}
							</span>
						</div>
					</div>

					<!-- Full Address Display -->
					<div class="pt-1">
						<span class="text-slate-400 block text-[14px] mb-1">Delivery Address</span>
						<div v-if="selectedOrder.address"
							class="p-3 rounded-md bg-white dark:bg-[#161a23] border-slate-200/80 dark:border-white/10 text-xs text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2">
							<MapPin aria-hidden="true" class="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
							<div class="flex-1 min-w-0">
								<p class="font-medium select-all">{{ selectedOrder.address }}</p>
								<div class="flex items-center gap-2 mt-2 pt-2 border-slate-100 dark:border-white/5">
									<button type="button" @click="copyToClipboard(selectedOrder.address, 'Address')"
										class="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer">
										<Copy aria-hidden="true" class="w-3 h-3" />
										<span>Copy</span>
									</button>
									<span class="text-slate-300 dark:text-white/20">•</span>
									<a :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedOrder.address)}`"
										target="_blank" rel="noopener noreferrer"
										class="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-800 dark:text-slate-300 cursor-pointer">
										<ExternalLink aria-hidden="true" class="w-3 h-3" />
										<span>Open in Maps</span>
									</a>
								</div>
							</div>
						</div>
						<div v-else
							class="p-3 rounded-md bg-white dark:bg-[#161a23] border border-dashed border-slate-200 dark:border-white/10 text-xs text-slate-400 italic text-center">
							No delivery address attached to this order.
						</div>
					</div>
				</div>

				<!-- Section: Product Item -->
				<div
					class="rounded-md p-4 border dark:bg-white/3 border-slate-200/80 dark:border-white/10 flex items-center gap-3">
					<img v-if="selectedOrder.imageUrl" :src="selectedOrder.imageUrl" :alt="selectedOrder.productName"
						class="w-14 h-14 rounded-md object-cover bg-white border border-slate-200 dark:border-white/10 shrink-0" />
					<div class="min-w-0 flex-1">
						<div class="flex items-center gap-1 mb-0.5">
							<span v-if="selectedOrder.brandName"
								class="text-[9px] font-bold text-green-500 dark:text-green-400 bg-green-100 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded uppercase">
								{{ selectedOrder.brandName }}
							</span>
							<span v-if="selectedOrder.categoryName"
								class="text-[9px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-1.5 py-0.2 rounded">
								{{ selectedOrder.categoryName }}
							</span>
						</div>
						<h4 class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
							{{ selectedOrder.productName }}
						</h4>
						<div class="flex items-center justify-between mt-1 text-xs">
							<span class="text-slate-500">Qty: <strong class="text-slate-700 dark:text-slate-300">{{
								selectedOrder.quantity }}</strong></span>
							<span class="font-bold text-slate-900 dark:text-slate-100 tabular-nums">${{
								Number(selectedOrder.totalPrice || 0).toFixed(2) }}</span>
						</div>
					</div>
				</div>

				<!-- Section: Payment & Order Status Management -->
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
					<!-- Payment Box -->
					<div
						class="p-3 rounded-md dark:bg-white/3 border border-slate-200/80 dark:border-white/10 space-y-1.5">
						<span class="text-[10px] text-slate-400 font-medium block">Payment Method & Status</span>
						<p class="font-bold text-slate-800 dark:text-slate-200">
							{{ selectedOrder.paymentMethodName || selectedOrder.paymentMethod || '—' }}
						</p>
						<span
							class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
							:class="statusClass(selectedOrder.paymentStatus)">
							<span class="w-1.5 h-1.5 rounded-full"
								:class="statusDot(selectedOrder.paymentStatus)"></span>
							{{ selectedOrder.paymentStatus }}
						</span>
					</div>

					<!-- Status Updater -->
					<div
						class="p-3 rounded-md dark:bg-white/3 border border-slate-200/80 dark:border-white/10 space-y-1.5">
						<span class="text-[10px] text-slate-400 font-medium block">Update Order Status</span>
						<select aria-label="Update selected order status" :value="normalizeStatus(selectedOrder.orderStatus)"
							@change="updateStatus(selectedOrder, ($event.target as HTMLSelectElement).value as UpdateOrderStatusRequest['orderStatus'])"
							class="select select-bordered select-sm w-full text-xs font-bold rounded-md bg-white dark:bg-[#161a23] border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 cursor-pointer">
							<option v-for="opt in getAvailableStatusOptions(selectedOrder.orderStatus)" :key="opt"
								:value="opt">
								{{ opt }}
							</option>
						</select>
					</div>
				</div>

				<!-- Modal Footer -->
				<div class="pt-2 flex justify-end">
					<button @click="selectedOrder = null" class="btn btn-sm btn-ghost rounded-md px-4">
						Close
					</button>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
	CircleDollarSign,
	DollarSign,
	Users,
	Search,
	MapPin,
	Copy,
	ExternalLink,
	Eye,
	X,
	Truck,
	RefreshCw,
} from 'lucide-vue-next'
import Swal from 'sweetalert2'
import type { ReportOrderProduct, UpdateOrderStatusRequest, OrderStatus } from '../types/orderProduct.ts'
import { useOrderIteamStore } from '../stores/OrderIteam.store.ts'
import StatCard from './ThreeStatCard.vue'
import type { StatCard as StatCardType } from '../types'
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue'
import SkealatonMore from '../utils/SkealatonMore.vue'
import type { SkeletonColumn } from '../types/types.ts'

const router = useRouter()
function goToProduct(productId?: string) {
	if (!productId) return
	router.push(`/product-detail/${productId}`)
}

const isLoading = ref(false)
const reportOrderProduct = ref<ReportOrderProduct[]>([])
const orderReportProduct = useOrderIteamStore()
const selectedOrder = ref<ReportOrderProduct | null>(null)

function openOrderDetails(order: ReportOrderProduct) {
	selectedOrder.value = order
}

// Enum matching backend: com.tola.rupp.kh.store.SkinCareStore.common.enums.OrderStatus
const orderStatusOptions: OrderStatus[] = [
	'PENDING',
	'PROCESSING',
	'SHIPPING',
	'DELIVERED',
	'CANCELLED',
	'REFUNDED',
]

const orderStatusFilterOptions = computed(() => {
	const currentStatuses = new Set(reportOrderProduct.value.map(o => (o.orderStatus || '').toUpperCase()))
	const list = [...orderStatusOptions] as string[]
	if (currentStatuses.has('PAID') && !list.includes('PAID')) {
		list.unshift('PAID')
	}
	return list
})

function getAvailableStatusOptions(currentStatus: string): string[] {
	const s = (currentStatus || '').toUpperCase()
	if (s === 'PAID') {
		return ['PAID', ...orderStatusOptions]
	}
	return orderStatusOptions
}

// Search, Filter & Pagination states
const searchQuery = ref('')
const filterStatus = ref('')
const filterPaymentStatus = ref('')
const currentPage = ref(1)
const pageSize = ref(10)

const filteredOrders = computed(() => {
	// Legacy orders may use "delivery" instead of the current DELIVERED status.
	// Keep those out of this report regardless of the active filters.
	let list = (reportOrderProduct.value || []).filter(
		item => (item.orderStatus || '').trim().toUpperCase() !== 'DELIVERED'
	)

	if (searchQuery.value.trim()) {
		const q = searchQuery.value.toLowerCase().trim()
		list = list.filter(item =>
			item.orderNumber?.toLowerCase().includes(q) ||
			item.productName?.toLowerCase().includes(q) ||
			item.categoryName?.toLowerCase().includes(q) ||
			item.brandName?.toLowerCase().includes(q) ||
			item.username?.toLowerCase().includes(q) ||
			item.recipientName?.toLowerCase().includes(q) ||
			item.recipientPhone?.toLowerCase().includes(q) ||
			item.address?.toLowerCase().includes(q) ||
			item.paymentMethodName?.toLowerCase().includes(q)
		)
	}

	if (filterStatus.value) {
		const target = filterStatus.value.toUpperCase()
		list = list.filter(item => (item.orderStatus || '').toUpperCase() === target)
	}

	if (filterPaymentStatus.value) {
		const target = filterPaymentStatus.value.toUpperCase()
		list = list.filter(item => (item.paymentStatus || '').toUpperCase() === target)
	}

	return list
})

const totalElements = computed(() => filteredOrders.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(totalElements.value / pageSize.value)))

const paginatedOrders = computed(() => {
	const start = (currentPage.value - 1) * pageSize.value
	return filteredOrders.value.slice(start, start + pageSize.value)
})

const displayedPages = computed(() => {
	const total = totalPages.value
	const cur = currentPage.value
	if (total <= 5) {
		return Array.from({ length: total }, (_, i) => i + 1)
	}
	const pages: (number | string)[] = [1]
	if (cur > 3) pages.push('…')
	const start = Math.max(2, cur - 1)
	const end = Math.min(total - 1, cur + 1)
	for (let i = start; i <= end; i++) {
		pages.push(i)
	}
	if (cur < total - 2) pages.push('…')
	pages.push(total)
	return pages
})

watch([searchQuery, filterStatus, filterPaymentStatus, pageSize], () => {
	currentPage.value = 1
})

function goToPage(page: number) {
	if (page < 1 || page > totalPages.value || page === currentPage.value) return
	currentPage.value = page
}

const stats = computed<StatCardType[]>(() => {
	const list = reportOrderProduct.value || []
	const paidRevenue = list
		.filter(item => (item.paymentStatus || '').toUpperCase() === 'PAID')
		.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0)
	const uniqueCustomers = new Set(list.map(item => item.username || item.userId)).size

	return [
		{
			label: 'Revenue',
			value: Number(paidRevenue.toFixed(2)),
			decimals: 2,
			prefix: DollarSign,
			icon: CircleDollarSign,
			change: 15,
			trend: 'up',
		},
		{
			label: 'Total Orders',
			value: list.length,
			decimals: 0,
			icon: Users,
			change: 12,
			trend: 'up',
		},
		{
			label: 'Total Customers',
			value: uniqueCustomers,
			decimals: 0,
			icon: Users,
			change: 8,
			trend: 'up',
		},
	]
})

function normalizeStatus(status: string | undefined): string {
	const s = (status || '').toUpperCase()
	if (s === 'PAID') {
		return 'PAID'
	}
	if (orderStatusOptions.includes(s as OrderStatus)) {
		return s
	}
	return 'PENDING'
}

function formatDate(dateValue: any): string {
	if (!dateValue) return 'NA'
	try {
		return new Date(dateValue).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		})
	} catch {
		return String(dateValue)
	}
}

async function copyToClipboard(text: string | null | undefined, label = 'Address') {
	if (!text) return
	try {
		if (navigator.clipboard && navigator.clipboard.writeText) {
			await navigator.clipboard.writeText(text)
		} else {
			const textarea = document.createElement('textarea')
			textarea.value = text
			document.body.appendChild(textarea)
			textarea.select()
			document.execCommand('copy')
			document.body.removeChild(textarea)
		}
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: `${label} copied!`,
			timer: 1600,
			showConfirmButton: false,
		})
	} catch {
		// silent
	}
}

const updateStatus = async (
	order: ReportOrderProduct,
	status: UpdateOrderStatusRequest['orderStatus']
) => {
	const previousStatus = order.orderStatus
	const targetOrderId = order.orderId || (order as any).id || (order as any).order?.id

	if (!targetOrderId) {
		console.error('Missing orderId for status update:', order)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: 'Failed: Order ID is missing',
			timer: 2500,
			showConfirmButton: false,
		})
		return
	}

	try {
		// Optimistic update for all items belonging to this order
		reportOrderProduct.value.forEach(item => {
			if (item.orderId === targetOrderId || (item as any).id === targetOrderId) {
				item.orderStatus = status
			}
		})
		if (selectedOrder.value && (selectedOrder.value.orderId === targetOrderId || (selectedOrder.value as any).id === targetOrderId)) {
			selectedOrder.value.orderStatus = status
		}

		await orderReportProduct.handleUpdateStatusOrderProduct(
			targetOrderId,
			{
				orderStatus: status,
				status: status,
			}
		)

		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: `Order #${order.orderNumber} updated to ${status}`,
			timer: 2000,
			showConfirmButton: false,
		})
	} catch (error) {
		// Revert on failure
		reportOrderProduct.value.forEach(item => {
			if (item.orderId === targetOrderId || (item as any).id === targetOrderId) {
				item.orderStatus = previousStatus
			}
		})
		if (selectedOrder.value && (selectedOrder.value.orderId === targetOrderId || (selectedOrder.value as any).id === targetOrderId)) {
			selectedOrder.value.orderStatus = previousStatus
		}
		console.error('Update status failed:', error)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: 'Failed to update order status',
			timer: 2500,
			showConfirmButton: false,
		})
	}
}

function statusClass(status: string | undefined): string {
	const s = (status || '').toUpperCase()
	const map: Record<string, string> = {
		PENDING: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40',
		UNPAID: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40',
		PAID: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40',
		PROCESSING: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40',
		SHIPPING: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/40',
		DELIVERED: 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/40',
		CANCELLED: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40',
		REFUNDED: 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-white/10',
	}
	return map[s] ?? 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-white/10'
}

function statusDot(status: string | undefined): string {
	const s = (status || '').toUpperCase()
	const map: Record<string, string> = {
		PENDING: 'bg-amber-500',
		UNPAID: 'bg-rose-500',
		PAID: 'bg-emerald-500',
		PROCESSING: 'bg-indigo-500',
		SHIPPING: 'bg-cyan-500',
		DELIVERED: 'bg-teal-500',
		CANCELLED: 'bg-rose-500',
		REFUNDED: 'bg-slate-400',
	}
	return map[s] ?? 'bg-slate-400'
}

async function refreshOrders() {
	isLoading.value = true
	try {
		await orderReportProduct.handleReportOrderProduct()
		reportOrderProduct.value = orderReportProduct.reportOrderProduct || []
	} finally {
		isLoading.value = false
	}
}

onMounted(() => {
	refreshOrders()
})

const orderColumns = ref<SkeletonColumn[]>([
	{ type: 'text', class: 'h-4 w-6' },       // Index
	{ type: 'text', class: 'h-4 w-16' },      // Date
	{ type: 'text', class: 'h-4 w-20' },      // Order Number
	{ type: 'image', class: 'h-11 w-28' },    // Product Thumbnail + Name
	{ type: 'text', class: 'h-4 w-36' },      // Customer & Address
	{ type: 'badge', class: 'h-6 w-20' },     // Payment
	{ type: 'text', class: 'h-4 w-12' },      // Total Price
	{ type: 'badge', class: 'h-6 w-28' },     // Status + Selector
	{ type: 'actions', count: 1 },            // Action
])
</script>
