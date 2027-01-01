<template>
	<div class="px-2.5 sm:px-4 py-3 sm:py-5  mx-auto space-y-4 sm:space-y-6 animate-fade-in">
		<!-- Analysis Stat Cards -->
		<AnalysisStatCards :items="analysisStats" />

		<!-- Page Header & Action Bar -->
		<div
			class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-base-100 p-3 sm:p-4 rounded-md border border-base-200/80">
			<div class="flex items-center gap-3">
				<div
					class="w-10 h-10 rounded-md bg-brand-green/10 text-green-500 flex items-center justify-center shrink-0">
					<Package aria-hidden="true" :size="20" />
				</div>
				<div>
					<div class="flex items-center gap-2">
						<h1 class="font-bold text-base sm:text-xl text-base-content tracking-tight">Import Products</h1>
						<span class="px-2 py-0.5 rounded-full text-base font-bold bg-brand-green/10 text-brand-green">
							{{ totalElements }}
						</span>
					</div>
					<p class="text-xs text-base-content/60 hidden sm:block">Manage your inventory stock arrivals &
						suppliers</p>
				</div>
			</div>

			<!-- Mobile & Desktop Add Button -->
			<div class="flex items-center gap-2 w-full sm:w-auto">
				<button type="button"
					class="btn bg-brand-green hover:bg-brand-green/90 transition-all text-white btn-sm sm:btn-md gap-2 rounded-md text-[16px] sm:text-sm font-semibold flex-1 sm:flex-none active:scale-95 touch-manipulation cursor-pointer border-0"
					aria-label="New Import Record" @click="ModelForm">
					<Plus :size="16" aria-hidden="true" />
					<span>{{ isActiveForm ? 'Close Form' : 'Import Product' }}</span>
				</button>
			</div>
		</div>

		<!-- Form Card -->
		<Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 -translate-y-2"
			enter-to-class="opacity-100 translate-y-0" leave-active-class="transition duration-150 ease-in"
			leave-from-class="opacity-100 translate-y-0" leave-to-class="opacity-0 -translate-y-2">
			<div v-if="isActiveForm" class="card bg-base-100 border border-base-200/90 rounded-md overflow-hidden">
				<div class="card-body p-4 sm:p-6">
					<!-- Form Header with Title & Close button -->
					<div class="flex items-center justify-between pb-4 border-b border-base-200 gap-2">
						<div class="flex items-center gap-2.5 min-w-0">
							<div
								class="w-9 h-9 rounded-md bg-brand-green/10 text-green-500 flex items-center justify-center shrink-0">
								<Info aria-hidden="true" :size="18" />
							</div>
							<div class="min-w-0">
								<p class="text-sm sm:text-base font-bold text-base-content truncate">
									{{ editingId ? 'កែប្រែព័ត៌មាននាំចូល (Edit Import)' : 'ព័ត៌មានការនាំចូលទំនិញ (New Import)' }}
								</p>
								<p class="text-xs text-base-content/60 truncate">
									សូមបំពេញព័ត៌មានខាងក្រោមឲ្យបានត្រឹមត្រូវ
								</p>
							</div>
						</div>
						<button type="button"
							class="btn btn-sm btn-circle btn-ghost text-base-content/60 hover:text-base-content touch-manipulation"
							aria-label="Close form" @click="isActiveForm = false">
							<X :size="18" aria-hidden="true" />
						</button>
					</div>

					<form @submit.prevent="handleSubmit" novalidate class="mt-4 space-y-4">
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
							<!-- Product Select -->
							<div class="form-control">
								<label class="label pb-1.5 pt-0">
									<span class="label-text text-xs sm:text-sm font-semibold flex items-center gap-1">
										<span>ឈ្មោះទំនិញ (Product)</span>
										<span class="text-error font-bold">*</span>
									</span>
								</label>
								<div class="relative">
									<select aria-label="Select product" v-model="form.productId"
										class="select select-bordered select-md w-full rounded-md text-[16px] sm:text-sm focus:border-green-500 focus:outline-none"
										:class="{ 'select-error': errors.productId }">
										<option value="" disabled selected>ជ្រើសរើសទំនិញ (Select Product)</option>
										<option v-for="item in productResponse" :key="item.id" :value="item.id">
											{{ item.name }}
										</option>
									</select>
								</div>
								<label v-if="errors.productId" class="label pt-1 pb-0">
									<span class="label-text-alt text-error text-base font-medium">{{ errors.productId
									}}</span>
								</label>
							</div>

							<!-- Supplier Select -->
							<div class="form-control">
								<label class="label pb-1.5 pt-0">
									<span class="label-text text-xs sm:text-sm font-semibold flex items-center gap-1">
										<span>អ្នកផ្គត់ផ្គង់ (Supplier)</span>
										<span class="text-error font-bold">*</span>
									</span>
								</label>
								<div class="relative">
									<select aria-label="Select supplier" v-model="form.supplierId"
										class="select select-bordered select-md w-full rounded-xl text-xs sm:text-sm focus:border-green-500 focus:outline-none"
										:class="{ 'select-error': errors.supplierId }">
										<option value="" disabled selected>ជ្រើសរើសអ្នកផ្គត់ផ្គង់ (Select Supplier)
										</option>
										<option v-for="supplier in supplierResponse?.data" :key="supplier.id"
											:value="supplier.id">
											{{ supplier.supplierName }} {{ supplier.supplierPhoneNumber ?
												`(${supplier.supplierPhoneNumber})` : '' }}
										</option>
									</select>
								</div>
								<label v-if="errors.supplierId" class="label pt-1 pb-0">
									<span class="label-text-alt text-error text-base font-medium">{{ errors.supplierId
									}}</span>
								</label>
							</div>

							<!-- Import Price -->
							<div class="form-control">
								<label class="label pb-1.5 pt-0">
									<span class="label-text text-xs sm:text-sm font-semibold flex items-center gap-1">
										<span>តម្លៃដើមនាំចូល (Import Price $)</span>
										<span class="text-error font-bold">*</span>
									</span>
								</label>
								<div class="relative">
									<div
										class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
										<DollarSign aria-hidden="true" :size="16" class="text-brand-green-500" />
									</div>
									<input aria-label="Import Price" v-model.number="form.importPrice" type="number"
										min="0" step="0.01" placeholder="0.00"
										class="input input-bordered input-md w-full pl-9 rounded-md text-xs sm:text-sm focus:border-green-500 focus:outline-none"
										:class="{ 'input-error': errors.importPrice }" />
								</div>
								<label v-if="errors.importPrice" class="label pt-1 pb-0">
									<span class="label-text-alt text-error text-base font-medium">{{
										errors.importPrice }}</span>
								</label>
							</div>

							<!-- Stock Quantity -->
							<div class="form-control">
								<label class="label pb-1.5 pt-0">
									<span class="label-text text-xs sm:text-sm font-semibold flex items-center gap-1">
										<span>ចំនួននាំចូល (Stock Quantity)</span>
										<span class="text-error font-bold">*</span>
									</span>
								</label>
								<div class="relative">
									<div
										class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
										<Layers aria-hidden="true" :size="16" />
									</div>
									<input aria-label="Stock Quantity" v-model.number="form.stockQuantity" type="number"
										min="0" step="1" placeholder="0"
										class="input input-bordered input-md w-full pl-9 rounded-md text-xs sm:text-sm focus:border-brand-green-500 focus:outline-none"
										:class="{ 'input-error': errors.stockQuantity }" />
								</div>
								<label v-if="errors.stockQuantity" class="label pt-1 pb-0">
									<span class="label-text-alt text-error text-base font-medium">{{
										errors.stockQuantity }}</span>
								</label>
							</div>
						</div>

						<!-- Batch Estimation Summary Banner -->
						<div v-if="form.importPrice > 0 || form.stockQuantity > 0"
							class="p-3 bg-brand-green/10 border border-brand-green/25 rounded-md flex items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<CircleDollarSign aria-hidden="true" :size="18" class="text-brand-green-500 shrink-0" />
								<span class="text-xs font-medium text-base-content">
									សរុបតម្លៃដើមនាំចូល (Estimated Total Cost):
								</span>
							</div>
							<span class="text-sm font-bold text-brand-green-500">
								{{ formatCurrency(estimatedBatchTotal) }}
							</span>
						</div>

						<!-- Action Buttons -->
						<div class="flex items-center justify-end gap-2.5 pt-3 border-t border-base-200">
							<button type="button" aria-label="cancle"
								class="btn btn-ghost btn-sm sm:btn-md rounded-md text-xs font-semibold text-base-content/70 hover:bg-base-200 touch-manipulation cursor-pointer"
								@click="resetForm(); isActiveForm = false">
								Cancel
							</button>
							<button type="submit" :disabled="isSubmitting" aria-label="upload"
								class="btn bg-green-500 hover:bg-green-500/90 text-white btn-sm sm:btn-md rounded-md text-xs sm:text-sm font-semibold gap-2 active:scale-95 touch-manipulation cursor-pointer border-0 disabled:opacity-60">
								<CloudUpload :size="16" aria-hidden="true" />
								<span>{{ isSubmitting ? 'Saving...' : (editingId ? 'Update Record' : 'Save Import')
								}}</span>
							</button>
						</div>
					</form>
				</div>
			</div>
		</Transition>

		<!-- Search & Filter Controls -->
		<div
			class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-base-100 p-2.5 sm:p-3 rounded-md border border-base-200/80 shadow-xs">
			<!-- Search Bar -->
			<div class="relative flex-1 min-w-0">
				<Search aria-hidden="true" :size="16"
					class="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40 pointer-events-none" />
				<input aria-label="Search products or suppliers" v-model="searchQuery" type="text" placeholder="Search by product or supplier..."
					class="input input-bordered input-sm sm:input-md w-full pl-9 pr-8 text-xs sm:text-sm rounded-md focus:border-brand-green-500 focus:outline-none" />
				<button v-if="searchQuery" type="button" @click="searchQuery = ''"
					class="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content p-1"
					aria-label="Clear search">
					<X aria-hidden="true" :size="14" />
				</button>
			</div>

			<!-- Status Filter Chips -->
			<div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
				<button type="button" v-for="filter in filterOptions" :key="filter.value"
					@click="statusFilter = filter.value" aria-label="flitter"
					class="px-3.5 py-1.5 rounded-md text-xs font-bold transition-all shrink-0 cursor-pointer touch-manipulation active:scale-95"
					:class="statusFilter === filter.value
						? 'bg-brand-green-500 text-white shadow-2xs'
						: 'bg-base-200/80 text-base-content/70 hover:bg-base-200'">
					{{ filter.label }}
				</button>
			</div>
		</div>

		<!-- MOBILE VIEW: Clean Single-Column Cards (Hidden on sm+)    -->

		<div class="sm:hidden space-y-3">
			<!-- Loading Skeleton -->
			<div v-if="isLoading" class="space-y-3">
				<div v-for="n in 3" :key="n"
					class="bg-base-100 rounded-2xl p-4 border border-base-200/80 shadow-xs animate-pulse space-y-3">
					<div class="flex items-center justify-between">
						<div class="h-4 bg-base-300 rounded w-1/2"></div>
						<div class="h-5 bg-base-300 rounded-full w-16"></div>
					</div>
					<div class="h-3 bg-base-300 rounded w-1/3"></div>
					<div class="grid grid-cols-3 gap-2 pt-1">
						<div class="h-12 bg-base-200 rounded-xl"></div>
						<div class="h-12 bg-base-200 rounded-xl"></div>
						<div class="h-12 bg-base-200 rounded-xl"></div>
					</div>
				</div>
			</div>

			<!-- Empty State -->
			<div v-else-if="filteredData.length === 0"
				class="text-center py-12 px-4 bg-base-100 rounded-md border border-base-200/80 shadow-xs">
				<div
					class="w-14 h-14 rounded-2xl bg-brand-green/10 text-brand-green-500 flex items-center justify-center mx-auto mb-3">
					<Package aria-hidden="true" :size="28" />
				</div>
				<h3 class="font-bold text-base text-base-content mb-1">No Import Records Found</h3>
				<p class="text-xs text-base-content/60 max-w-xs mx-auto mb-4">
					{{ searchQuery ? 'No records match your search keyword. Try clearing the filter.' : 'Get started by creating your first product import record.' }}
				</p>
				<button type="button" aria-label="reset" v-if="searchQuery || statusFilter !== 'all'" @click="searchQuery = ''; statusFilter = 'all'"
					class="btn btn-sm btn-ghost text-xs">
					Reset Filters
				</button>
				<button v-else @click="ModelForm" type="button" aria-label="import"
					class="btn bg-green-500 hover:bg-green-600 text-white btn-sm gap-2 rounded-md border-0">
					<Plus :size="16" aria-hidden="true"  /> Import Product
				</button>
			</div>

			<!-- Mobile Cards List -->
			<div v-else v-for="(item, index) in filteredData" :key="item.id ?? index"
				class="bg-base-100 rounded-md p-3.5 border border-base-200/80 flex flex-col gap-3 transition-all hover:border-brand-green/40">

				<!-- Top Row: Product Name, Number & Status Badge -->
				<div class="flex items-start justify-between gap-2">
					<div class="flex items-start gap-2.5 min-w-0">
						<div
							class="w-9 h-9 rounded-md bg-brand-green/10 text-brand-green-500 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
							<Package aria-hidden="true" :size="18" />
						</div>
						<div class="min-w-0 flex-1">
							<h3 class="text-sm font-bold text-base-content leading-snug line-clamp-1"
								:title="item.productName">
								{{ item.productName }}
							</h3>
							<div class="flex items-center gap-1.5 text-base text-base-content/60 mt-0.5">
								<span class="font-mono text-base-content/40">#{{ (currentPage - 1) * pageSize + index +
									1 }}</span>
								<span>•</span>
								<span class="flex items-center gap-1">
									<Calendar aria-hidden="true" :size="11" class="text-base-content/40" />
									{{ formatDate(item.createdAt) }}
								</span>
							</div>
						</div>
					</div>

					<!-- Status Badge: App brand color #14A44D for active, red-500 for inactive -->
					<span
						class="badge badge-sm rounded-full px-2.5 py-1 text-base font-bold text-white border-0 shrink-0"
						:class="item.isActive ? 'bg-brand-green-500' : 'bg-red-500'">
						{{ item.isActive ? 'Active' : 'Inactive' }}
					</span>
				</div>

				<!-- Supplier Row with Direct Call Link -->
				<div
					class="flex items-center justify-between text-xs bg-base-200/40 rounded-xl px-3 py-2 border border-base-200/60">
					<div class="flex items-center gap-2 min-w-0">
						<User aria-hidden="true" :size="14" class="text-base-content/50 shrink-0" />
						<span class="font-medium text-base-content truncate">{{ item.supplierName }}</span>
						<span
							class="text-base font-semibold uppercase px-1.5 py-0.2 rounded-md bg-base-100 border border-base-200 text-base-content/70 shrink-0">
							{{ item.supplierGender == 0 ? "Female" : "Male" }}
						</span>
					</div>

					<!-- Direct Phone Link in brand green -->
					<a v-if="item.supplierPhoneNumber" :href="'tel:' + item.supplierPhoneNumber"
						class="inline-flex items-center gap-1 text-base font-semibold text-brand-green-500 hover:underline shrink-0 ml-2"
						:title="'Call ' + item.supplierPhoneNumber">
						<Phone aria-hidden="true" :size="12" />
						<span class="font-mono">{{ item.supplierPhoneNumber }}</span>
					</a>
				</div>

				<!-- Metrics Grid: Unit Price | Quantity | Total Batch Cost -->
				<div class="grid grid-cols-3 gap-2">
					<!-- Unit Price -->
					<div class="bg-base-200/30 rounded-xl p-2 border border-base-200/60 flex flex-col">
						<span class="text-base font-medium text-base-content/60 truncate flex items-center gap-1">
							<DollarSign aria-hidden="true" :size="11" class="text-brand-green-500" />
							Unit Price
						</span>
						<span class="text-xs sm:text-sm font-bold text-base-content mt-0.5 truncate tabular-nums">
							{{ formatCurrency(item.importPrice) }}
						</span>
					</div>

					<!-- Quantity -->
					<div class="bg-base-200/30 rounded-md p-2 border border-base-200/60 flex flex-col">
						<span class="text-base font-medium text-base-content/60 truncate flex items-center gap-1">
							<Layers aria-hidden="true" :size="11" />
							Quantity
						</span>
						<span class="text-xs sm:text-sm font-bold text-base-content mt-0.5 truncate tabular-nums">
							{{ item.stockQuantity?.toLocaleString() ?? 0 }} <span
								class="text-base font-normal text-base-content/50">pcs</span>
						</span>
					</div>

					<!-- Total Cost in Brand Green -->
					<div class="bg-brand-green/10 rounded-md p-2 border border-brand-green/25 flex flex-col">
						<span class="text-base font-bold text-brand-green-500 truncate flex items-center gap-1">
							<CircleDollarSign aria-hidden="true" :size="11" />
							Total Cost
						</span>
						<span class="text-xs sm:text-sm font-bold text-brand-green-500 mt-0.5 truncate tabular-nums">
							{{ formatCurrency((item.importPrice ?? 0) * (item.stockQuantity ?? 0)) }}
						</span>
					</div>
				</div>

				<!-- Action Row: Active Switch + Edit + Delete -->
				<div class="flex items-center justify-between pt-1.5 border-t border-base-200/60">
					<!-- Status Toggle Switch -->
					<label class="flex items-center gap-2 cursor-pointer select-none">
						<input aria-label="Toggle active status" type="checkbox" :checked="item.isActive"
							@change="toggleActive(item.id)" class="toggle toggle-success toggle-sm cursor-pointer" />
						<span class="text-xs font-semibold"
							:class="item.isActive ? 'text-brand-green-500' : 'text-base-content/50'">
							{{ item.isActive ? 'Active' : 'Inactive' }}
						</span>
					</label>

					<!-- Action Buttons (App Standard: Warning edit, Red delete) -->
					<div class="flex items-center gap-1.5">
						<button type="button" @click="editItem(item)" aria-label="Edit record"
							class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-warning text-white hover:bg-warning/80 transition-colors cursor-pointer active:scale-95 touch-manipulation shadow-2xs">
							<SquarePen :size="13" aria-hidden="true" />
							<span>Edit</span>
						</button>

						<button type="button" @click="removeItem(item.id)" aria-label="Delete record"
							class="p-1.5 rounded-xl text-white bg-red-500 hover:bg-red-600 transition-colors cursor-pointer active:scale-95 touch-manipulation shadow-2xs"
							title="Delete record">
							<Trash :size="14" aria-hidden="true" />
						</button>
					</div>
				</div>
			</div>
		</div>

		<!-- DESKTOP VIEW: Full Data Table (Hidden on mobile)          -->
		<div class="hidden sm:block bg-base-100 rounded-md border border-base-200/80 shadow-xs overflow-hidden">
			<div class="overflow-x-auto">
				<table class="table w-full">
					<thead class="bg-base-200/50 text-base-content/70 text-xs">
						<tr>
							<th class="w-12">No</th>
							<th>Product Name</th>
							<th>Supplier</th>
							<th>Phone Number</th>
							<th>Import Price</th>
							<th>Quantity</th>
							<th>Total Value</th>
							<th>Status</th>
							<th>Created At</th>
							<th class="text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="text-xs sm:text-sm">
						<SkealatonMore v-if="isLoading" :rows="5" :columns="stockColumns" />
						<tr v-else-if="filteredData.length === 0">
							<td colspan="10" class="text-center py-12 text-base-content/50">
								<div class="flex flex-col items-center justify-center gap-2">
									<Package aria-hidden="true" :size="32" class="text-base-content/30" />
									<p class="font-medium">No import products available</p>
								</div>
							</td>
						</tr>
						<tr v-else v-for="(item, index) in filteredData" :key="item.id ?? index"
							class="hover:bg-base-200/30 transition-colors">
							<td class="font-mono text-base-content/60">{{ (currentPage - 1) * pageSize + index + 1 }}
							</td>
							<td class="font-bold text-base-content max-w-xs truncate">{{ item.productName }}</td>
							<td>
								<div class="flex items-center gap-1.5">
									<span class="font-medium">{{ item.supplierName }}</span>
									<span
										class="text-base px-1 py-0.2 rounded bg-base-200 text-base-content/60 font-semibold uppercase">
										{{ item.supplierGender == 0 ? "F" : "M" }}
									</span>
								</div>
							</td>
							<td class="font-mono text-base-content/80">{{ item.supplierPhoneNumber || '-' }}</td>
							<td class="font-semibold text-base-content">{{ formatCurrency(item.importPrice) }}</td>
							<td class="font-bold text-base-content">{{ item.stockQuantity?.toLocaleString() }} pcs</td>
							<td class="font-bold text-brand-green-500 tabular-nums">
								{{ formatCurrency((item.importPrice ?? 0) * (item.stockQuantity ?? 0)) }}
							</td>
							<td>
								<span class="rounded-md px-2.5 py-1 text-[16px] text-white border-0"
									:class="item.isActive ? 'bg-brand-green-500' : 'bg-red-500'">
									{{ item.isActive ? 'Active' : 'Inactive' }}
								</span>
							</td>
							<td class="text-base-content/60 text-xs">{{ formatDate(item.createdAt) }}</td>
							<td>
								<div class="flex items-center justify-end gap-1.5">
									<button type="button" aria-label="Edit record"
										class="p-1.5 rounded-lg text-white bg-warning hover:bg-warning/80 transition-colors cursor-pointer"
										title="Edit" @click="editItem(item)">
										<SquarePen aria-hidden="true" :size="14" />
									</button>
									<button type="button" aria-label="Delete record"
										class="p-1.5 rounded-lg text-white bg-red-500 hover:bg-red-600 transition-colors cursor-pointer"
										title="Delete" @click="removeItem(item.id)">
										<Trash :size="14" aria-hidden="true"/>
									</button>
									<input aria-label="Toggle Active" type="checkbox" :checked="item.isActive"
										@change="toggleActive(item.id)"
										class="toggle toggle-success toggle-sm cursor-pointer ml-1"
										:title="item.isActive ? 'Click to deactivate' : 'Click to activate'" />
								</div>
							</td>
						</tr>
					</tbody>
				</table>
			</div>
		</div>

		<!-- RESPONSIVE PAGINATION: Clean on Mobile & Desktop           -->
		<div
			class="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 sm:px-4 bg-gray-50 rounded-md border border-base-200/80">
			<p class="text-base text-base-content/60 text-center sm:text-left">
				Showing <span class="font-bold text-base-content">{{ filteredData.length }}</span> of <span
					class="font-bold text-base-content">{{ totalElements }}</span> total records
			</p>

			<div class="flex items-center gap-1 sm:gap-1.5">
				<button type="button" aria-label="Previous Page"
					class="btn btn-sm btn-ghost rounded-md text-base-content/70 hover:bg-base-200 px-2 sm:px-3 gap-1 touch-manipulation disabled:opacity-40"
					:disabled="currentPage === 1 || isLoading" @click="goToPage(currentPage - 1)">
					<ChevronLeft :size="16"aria-hidden="true" />
					<span class="hidden sm:inline text-base font-semibold">Prev</span>
				</button>

				<!-- Mobile Compact Page Indicator -->
				<span class="sm:hidden px-3 py-1 text-base font-bold bg-brand-green/10 text-brand-green-500 rounded-xl">
					{{ currentPage }} / {{ totalPages }}
				</span>

				<!-- Desktop Page Numbers -->
				<div class="hidden sm:flex items-center gap-1">
					<button type="button" aria-label="loading" v-for="page in displayedPages" :key="page"
						@click="typeof page === 'number' && goToPage(page)"
						:disabled="isLoading || typeof page !== 'number'"
						class="w-8 h-8 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center justify-center"
						:class="currentPage === page
							? 'bg-brand-green-500 text-white shadow-2xs'
							: 'text-base-content/70 hover:bg-base-200'">
						{{ page }}
					</button>
				</div>

				<button type="button" aria-label="Next Page"
					class="btn btn-sm btn-ghost rounded-md text-base-content/70 hover:bg-base-200 px-2 sm:px-3 gap-1 touch-manipulation disabled:opacity-40"
					:disabled="currentPage === totalPages || isLoading" @click="goToPage(currentPage + 1)">
					<span class="hidden sm:inline text-xs font-semibold">Next</span>
					<ChevronRight :size="16"aria-hidden="true" />
				</button>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted, onUnmounted, computed, watch } from 'vue'
import {
	Plus,
	CloudUpload,
	SquarePen,
	Trash,
	Info,
	CircleCheck,
	Ban,
	Package,
	Phone,
	Calendar,
	Search,
	X,
	ChevronLeft,
	ChevronRight,
	Layers,
	User
} from 'lucide-vue-next'
import type { ImportProductRequest, ImportProductResponse, FormImportProductErrors } from '@/types/importProduct.ts'
import type { AnalysisStatItem } from '../types/ui'
import { create, deletedImportProduct, updateImportProduct } from '../services/importProductService.ts'
import type { ProductResponse } from '../types/Product.ts'
import Swal from 'sweetalert2'
import * as SupplierService from '../services/supplierService.ts'
import type { SingleResponse } from '../types/auth.ts'
import type { SupplierReponse } from '../types/Supplier.ts'
import { retrievedProduct } from '../services/productService.ts'
import AnalysisStatCards from './AnalysisStatCards.vue'
import { useImportProductResponse } from '../stores/importProduct.store.ts'
import SkealatonMore from '../utils/SkealatonMore.vue'
import type { SkeletonColumn } from '../types/types.ts'

const isActiveForm = ref(false)
const data = ref<ImportProductResponse[]>([])
const isLoading = ref(true)
const isSubmitting = ref(false)
const importProductResponse = useImportProductResponse()
const productResponse = ref<ProductResponse[]>([])
const supplierResponse = ref<SingleResponse<SupplierReponse[]> | null>(null)
const editingId = ref<string | null>(null)

const currentPage = ref(1)
const pageSize = ref(10)
const totalPages = ref(1)
const totalElements = ref(0)

// Search & Filter
const searchQuery = ref('')
const statusFilter = ref<'all' | 'active' | 'inactive'>('all')

const filterOptions = [
	{ label: 'All', value: 'all' as const },
	{ label: 'Active', value: 'active' as const },
	{ label: 'Inactive', value: 'inactive' as const },
]

// Guard against setting state after unmounting
const isMounted = ref(true)
onUnmounted(() => {
	isMounted.value = false
})

// Analysis stat cards matching HistoryTransaction design
const analysisStats = computed<AnalysisStatItem[]>(() => {
	const list = importProductResponse.importProductResponse ?? []
	const active = list.filter((item: ImportProductResponse) => item.isActive).length
	const inactive = list.length - active
	const totalUnits = list.reduce((sum: number, item: ImportProductResponse) => sum + (Number(item.stockQuantity) || 0), 0)
	const totalCost = list.reduce(
		(sum: number, item: ImportProductResponse) => sum + (Number(item.importPrice) || 0) * (Number(item.stockQuantity) || 0),
		0,
	)
	const formattedCost = totalCost.toLocaleString(undefined, { style: 'currency', currency: 'USD' })

	return [
		{ id: 'imports', label: 'Imports', value: totalElements.value, subtitle: 'Import batches', icon: Layers, tone: 'primary' },
		{ id: 'active', label: 'Active', value: active, subtitle: `${formattedCost} spent`, subtitleTone: 'success', icon: CircleCheck, tone: 'success' },
		{ id: 'inactive', label: 'Inactive', value: inactive, subtitle: 'Disabled records', icon: Ban, tone: 'warning' },
		{ id: 'units', label: 'Units', value: totalUnits.toLocaleString(), subtitle: 'Loaded stock', icon: Package, tone: 'info' },
	]
})

const initialForm = (): ImportProductRequest => ({
	supplierId: '',
	productId: '',
	importPrice: 0,
	stockQuantity: 0
})

const form = reactive<ImportProductRequest>(initialForm())

const errors = reactive<FormImportProductErrors>({
	supplierId: '',
	productId: '',
	stockQuantity: '',
	importPrice: ''
})

const estimatedBatchTotal = computed(() => {
	const p = Number(form.importPrice) || 0
	const q = Number(form.stockQuantity) || 0
	return p * q
})

// Client-side quick filter for mobile responsiveness
const filteredData = computed(() => {
	let list = data.value

	if (statusFilter.value === 'active') {
		list = list.filter(item => item.isActive)
	} else if (statusFilter.value === 'inactive') {
		list = list.filter(item => !item.isActive)
	}

	if (searchQuery.value.trim()) {
		const q = searchQuery.value.toLowerCase().trim()
		list = list.filter(item =>
			item.productName?.toLowerCase().includes(q) ||
			item.supplierName?.toLowerCase().includes(q) ||
			item.supplierPhoneNumber?.includes(q)
		)
	}

	return list
})

// Desktop page numbers with ellipsis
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

onMounted(async () => {
	try {
		const res = await SupplierService.retrievedData()
		if (isMounted.value) supplierResponse.value = res
	} catch (error) {
		console.error(error)
	}

	await Promise.all([
		getAllImportProduct(),
		getAllProduct()
	])
})

function formatCurrency(val: number | string | undefined): string {
	const num = typeof val === 'string' ? parseFloat(val) : (val ?? 0)
	if (isNaN(num)) return '$0.00'
	return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDate(dateStr: any): string {
	if (!dateStr) return '-'
	try {
		const d = new Date(dateStr)
		if (isNaN(d.getTime())) return String(dateStr).slice(0, 10)
		return d.toLocaleDateString('en-GB', {
			day: '2-digit',
			month: 'short',
			year: 'numeric'
		})
	} catch {
		return String(dateStr)
	}
}

const toggleActive = async (id: string) => {
	try {
		const res = await deletedImportProduct(id)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: res.message || 'Status updated successfully',
			timer: 2500,
			showConfirmButton: false,
		})

		await getAllImportProduct()
	} catch (error: any) {
		console.error(error)
		fireError(error.message || 'Failed to update status')
	}
}

const removeItem = async (id: string) => {
	const confirm = await Swal.fire({
		title: 'Delete this import record?',
		text: 'This action will remove the record from inventory imports.',
		icon: 'warning',
		showCancelButton: true,
		confirmButtonColor: '#15803d',
		cancelButtonColor: '#ef4444',
		confirmButtonText: 'Yes, delete it',
		cancelButtonText: 'Cancel'
	})
	if (!confirm.isConfirmed) return

	try {
		const res = await deletedImportProduct(id)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: res.message || 'Record deleted successfully',
			timer: 2500,
			showConfirmButton: false,
		})
		if (data.value.length === 1 && currentPage.value > 1) {
			currentPage.value -= 1
		}

		await getAllImportProduct()
	} catch (error: any) {
		console.error(error)
		fireError(error.message || 'Failed to delete record')
	}
}

const editItem = (item: ImportProductResponse) => {
	editingId.value = item.id
	Object.assign(form, {
		supplierId: item.supplierId,
		productId: item.productId,
		importPrice: item.importPrice,
		stockQuantity: item.stockQuantity
	})
	isActiveForm.value = true
	window.scrollTo({ top: 0, behavior: 'smooth' })
}

function ModelForm() {
	if (!isActiveForm.value) {
		resetForm()
	}
	isActiveForm.value = !isActiveForm.value
	if (isActiveForm.value) {
		window.scrollTo({ top: 0, behavior: 'smooth' })
	}
}

function fireError(message: string) {
	Swal.mixin({
		toast: true,
		position: 'top-end',
		showConfirmButton: false,
		timer: 3000,
		timerProgressBar: true,
		didOpen: (toast) => {
			toast.onmouseenter = Swal.stopTimer
			toast.onmouseleave = Swal.resumeTimer
		}
	}).fire({ icon: 'error', title: message })
}

const handleSubmit = async () => {
	if (!validate()) return

	isSubmitting.value = true
	try {
		const res = editingId.value
			? await updateImportProduct(editingId.value, form)
			: await create(form)

		Swal.mixin({
			toast: true,
			position: 'top-end',
			showConfirmButton: false,
			timer: 2500,
			timerProgressBar: true,
			didOpen: (toast) => {
				toast.onmouseenter = Swal.stopTimer
				toast.onmouseleave = Swal.resumeTimer
			}
		}).fire({ icon: 'success', title: res.message || 'Saved successfully' })

		await getAllImportProduct()
		resetForm()
		isActiveForm.value = false
	} catch (error: any) {
		fireError(error.message || 'Failed to save import product')
	} finally {
		isSubmitting.value = false
	}
}

const getAllImportProduct = async () => {
	isLoading.value = true
	try {
		await importProductResponse.handleGetAllImportProductresponse(
			currentPage.value - 1,
			pageSize.value
		)
		if (!isMounted.value) return

		const raw: any = importProductResponse.importProductResponse
		if (Array.isArray(raw)) {
			data.value = raw
			totalPages.value = 1
			totalElements.value = raw.length
		} else {
			data.value = raw?.content ?? []
			totalPages.value = raw?.totalPage ?? 1
			totalElements.value = raw?.totalElements ?? data.value.length
			if (typeof raw?.number === 'number') {
				currentPage.value = raw.number + 1
			}
		}

		if (currentPage.value > totalPages.value) {
			currentPage.value = Math.max(1, totalPages.value)
		}
	} catch (error: any) {
		console.error(error)
		if (isMounted.value) {
			data.value = []
			totalPages.value = 1
			totalElements.value = 0
			fireError(error?.message ?? 'Failed to load import products.')
		}
	} finally {
		setTimeout(() => {
			if (isMounted.value) {
				isLoading.value = false
			}
		}, 400)
	}
}

function goToPage(page: number) {
	if (page < 1 || page > totalPages.value || page === currentPage.value || isLoading.value) return
	currentPage.value = page
	getAllImportProduct()
}

const getAllProduct = async () => {
	try {
		const response: any = await retrievedProduct(0, 100)
		if (!isMounted.value) return
		productResponse.value.splice(0, productResponse.value.length, ...(response?.content ?? []))
	} catch (ErrorResponse: any) {
		console.error(ErrorResponse.message)
	}
}

function resetForm() {
	editingId.value = null
	Object.assign(form, initialForm())
	Object.assign(errors, { supplierId: '', productId: '', stockQuantity: '', importPrice: '' })
}

function validate(): boolean {
	let valid = true

	if (!form.supplierId?.toString().trim()) {
		errors.supplierId = 'សូមជ្រើសរើសអ្នកផ្គត់ផ្គង់ (Supplier is required)'
		valid = false
	} else {
		errors.supplierId = ''
	}

	if (!form.productId?.toString().trim()) {
		errors.productId = 'សូមជ្រើសរើសទំនិញ (Product is required)'
		valid = false
	} else {
		errors.productId = ''
	}

	if (form.stockQuantity == null || form.stockQuantity < 0 || isNaN(Number(form.stockQuantity))) {
		errors.stockQuantity = 'ចំនួននាំចូលត្រូវតែធំជាង ឬស្មើ ០ (Stock quantity must be >= 0)'
		valid = false
	} else {
		errors.stockQuantity = ''
	}

	if (form.importPrice == null || form.importPrice < 0 || isNaN(Number(form.importPrice))) {
		errors.importPrice = 'តម្លៃនាំចូលត្រូវតែធំជាង ឬស្មើ ០ (Import price must be >= 0)'
		valid = false
	} else {
		errors.importPrice = ''
	}

	return valid
}

const stockColumns: SkeletonColumn[] = [
	{ class: 'h-4 w-6' },          // No
	{ class: 'h-4 w-28' },         // productName
	{ class: 'h-4 w-24' },         // supplierName
	{ class: 'h-4 w-20' },         // supplierPhoneNumber
	{ class: 'h-4 w-14' },         // importPrice
	{ class: 'h-4 w-12' },         // stockQuantity
	{ class: 'h-4 w-16' },         // totalCost
	{ type: 'badge' },             // Status
	{ class: 'h-4 w-20' },         // createdAt
	{ type: 'actions', count: 3 }, // Action
]
</script>
