<template>
	<div class="p-2 animate-fade-in animation-delay-1700">
		<div class="grid grid-cols-3 gap-2 sm:gap-4 px-1 sm:px-2 pb-2">
			<StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
		</div>
		<!-- Header -->
		<div class="mb-6 flex flex-col-1 sm:flex-row gap-2 justify-between items-start sm:items-center">
			<h1 class="font-semibold text-xl text-base-content">All Import Products</h1>
			<button class="btn bg-color hover:bg-[#14A44D]/80 transition-colors btn-sm gap-2 text-base text-white" aria-label="create" aria-describedby="create-button"
				@click="ModelForm">
				<Plus :size="16" /> Import Product
			</button>
		</div>

		<!-- Form Card -->
		<div class="card bg-base-100 border border-base-200 shadow-sm" :class="{ hidden: !isActiveForm }">
			<div class="card-body p-6">

				<div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
					<div class="w-8 h-8 rounded-lg bg-[#14A44D]/10 text-[#14A44D] flex items-center justify-center">
						<Info :size="16" />
					</div>
					<div>
						<p class="text-base font-medium text-base-content">ព័ត៍មានការនាំចូលទំនិញ</p>
						<p class="text-base text-base-content/50">សូមបំពេញព័ត៍មានឲ្យបានត្រឺមត្រូវ</p>
					</div>
				</div>

				<form @submit.prevent="handleSubmit" novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-x-4 gap-y-5">
						<!-- Product Name -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">ឈ្មោះទំនិញ<span
										class="text-error">*</span></span></label>
							<select v-model="form.productId"
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class="{ 'select-error': errors.productId }">
								<option value="" disabled selected>Select Product</option>
								<option v-for="(item, index) in productResponse" :key="index" :value="item.id">
									{{ item.name }}
								</option>
							</select>
							<label v-if="errors.productId" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.productId }}</span>
							</label>
						</div>

						<!-- Supplier -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">អ្នកផ្គត់ផ្គង់ទំនិញ
									<span class="text-error">*</span></span></label>
							<select v-model="form.supplierId"
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class="{ 'select-error': errors.supplierId }">
								<option value="" disabled selected>Select Supplier</option>
								<option v-for="supplier in supplierResponse?.data" :key="supplier.id"
									:value="supplier.id">
									{{ supplier.supplierName }}
								</option>
							</select>
							<label v-if="errors.supplierId" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.supplierId }}</span>
							</label>
						</div>

						<!-- Import Price -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Import Price <span
										class="text-error">*</span></span></label>
							<input aria-label="Import Price" v-model.number="form.importPrice" type="number" min="0" placeholder="0.00"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class="{ 'input-error': errors.importPrice }" />
							<label v-if="errors.importPrice" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.importPrice }}</span>
							</label>
						</div>

						<!-- Stock Quantity -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Stock Quantity <span
										class="text-error">*</span></span></label>
							<input aria-label="Stock Quantity" v-model.number="form.stockQuantity" type="number" min="0" placeholder="0"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class="{ 'input-error': errors.stockQuantity }" />
							<label v-if="errors.stockQuantity" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.stockQuantity }}</span>
							</label>
						</div>
					</div>

					<!-- Actions -->
					<div class="flex justify-end gap-2 mt-8 pt-4 border-t border-base-200">
						<button aria-label="Cancel" type="button" class="btn btn-ghost btn-sm text-base-content/60" @click="resetForm">
							Cancel
						</button>
						<button type="submit" aria-label="save"
							class="btn bg-color hover:bg-[#14A44D]/80 transition-colors btn-sm gap-2 text-white">
							<CloudUpload :size="14" /> Save
						</button>
					</div>
				</form>
			</div>
		</div>

		<!-- Desktop table -->
		<div class="hidden sm:block overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>No</th>
						<th>Product Name</th>
						<th>Supplier Gender</th>
						<th>Supplier Name</th>
						<th>Supplier PhoneNumber</th>
						<th>Import Price</th>
						<th>Stock Quantity</th>
						<th>Status</th>
						<th>Created At</th>
						<th>Updated At</th>
						<th>Action</th>
					</tr>
				</thead>
				<tbody>
					<SkealatonMore v-if="isLoading" :rows="5" :columns="stockColumns" />
					<tr v-else-if="!data.length">
						<td colspan="9" class="text-center py-8 text-base-content/50">
							No data available
						</td>
					</tr>
					<tr v-else v-for="(item, index) in data" :key="item.id ?? index">
						<td>{{ (currentPage - 1) * pageSize + index + 1 }}</td>
						<td>{{ item.productName }}</td>
						<td>{{ item.supplierGender == 0 ? "FEMALE" : "MALE" }}</td>
						<td>{{ item.supplierName }}</td>
						<td>{{ item.supplierPhoneNumber }}</td>
						<td> ${{ item.importPrice }}</td>
						<td>{{ item.stockQuantity }}</td>
						<td>
							<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
								:class="{ 'bg-green-100 text-green-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive }">
								{{ item.isActive ? 'Active' : 'Inactive' }}
							</span>
						</td>
						<td>{{ item.createdAt }}</td>
						<td>{{ item.updatedAt }}</td>
						<td>
							<div class="flex items-center gap-2 mt-2">
								<button aria-label="update"
									class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
									title="កែប្រែ" @click="editItem(item)">
									<SquarePen :size="13" />
								</button>
								<button aria-label="delete"
									class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
									title="លុប" @click="removeItem(item.id)">
									<Trash :size="13" />
								</button>
								<input aria-label="check" type="checkbox" @change=" toggleActive(item.id)" :checked="!item.isActive"
									class="toggle toggle-primary" />
							</div>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<!-- Mobile responsive -->
		<div class="sm:hidden p-1 mt-5">
			<div v-if="isLoading" class="col-span-2">
				<AnimatedLoadingSkeleton />
			</div>
			<div v-else class="grid grid-cols-2 gap-2">
				<div v-for="(item, index) in data" :key="item.id ?? index"
					class="bg-white rounded shadow p-2 border border-gray-200 text-xs">
					<div class="flex flex-col h-full">
						<div class="space-y-0.5 grow">
							<div class="truncate font-medium first-letter:uppercase">{{ item.productName }}</div>
							<div class="text-gray-500 first-letter:uppercase">
								{{ item.supplierGender == 0 ? "FEMALE" : "MALE" }}
							</div>
							<div class="text-gray-500">{{ item.supplierName }}</div>
							<div class="truncate text-gray-500">
								<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
									:class="{ 'bg-green-100 text-green-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive }">
									{{ item.isActive ? 'Active' : 'Inactive' }}
								</span>
							</div>
							<div class="text-gray-500">{{ item.createdAt }}</div>
							<div class="text-gray-500">{{ item.updatedAt }}</div>
						</div>
						<div class="flex items-center gap-2 mt-2">
							<button aria-label="update"
								class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
								title="កែប្រែ" @click="editItem(item)">
								<SquarePen :size="13" />
							</button>
							<button aria-label="delete"
								class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
								title="លុប" @click="removeItem(item.id)">
								<Trash :size="13" />
							</button>
							<input aria-label="check" type="checkbox" @change="toggleActive(item.id)" :checked="!item.isActive"
								class="toggle toggle-primary" />
						</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Pagination -->
		<div class="flex items-center justify-between px-5 py-3.5 border-t border-slate-100">
			<p class="text-xs text-slate-400">
				បង្ហាញ {{ data.length }} ផលិតផល ក្នុង {{ totalElements }} សរុប
			</p>
			<div class="flex items-center gap-1">
				<button aria-label="previous"
					class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
					:disabled="currentPage === 1 || isLoading" @click="goToPage(currentPage - 1)">
					<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
					</svg>
				</button>
				<button aria-label="page" v-for="page in totalPages" :key="page" @click="goToPage(page)" :disabled="isLoading" :class="[
					'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
					currentPage === page
						? 'bg-teal-600 text-white'
						: 'text-slate-500 hover:bg-slate-100'
				]">{{ page }}</button>
				<button aria-label="next"
					class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
					:disabled="currentPage === totalPages || isLoading" @click="goToPage(currentPage + 1)">
					<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
					</svg>
				</button>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted, onUnmounted, computed } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info, CircleDollarSign, DollarSign, Users } from 'lucide-vue-next'
import type { ImportProductRequest, ImportProductResponse, FormImportProductErrors } from '@/types/importProduct.ts';
import { create, deletedImportProduct, updateImportProduct } from '../services/importProductService.ts';
import type { ProductResponse } from '../types/Product.ts';
import Swal from 'sweetalert2';
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue';
import * as SupplierService from '../services/supplierService.ts'
import type { SingleResponse } from '../types/auth.ts';
import type { SupplierReponse } from '../types/Supplier.ts';
import { retrievedProduct } from '../services/productService.ts';
import type { StatCard as StatCardType } from '../types'
import StatCard from './ThreeStatCard.vue'
import { useImportProductResponse } from '../stores/importProduct.store.ts';
import SkealatonMore from '../utils/SkealatonMore.vue';
import type { SkeletonColumn } from '../types/types.ts';

const isActiveForm = ref(false);
const data = ref<ImportProductResponse[]>([])
const isLoading = ref(true)
const importProductResponse = useImportProductResponse();
const productResponse = ref<ProductResponse[]>([]);
const supplierResponse = ref<SingleResponse<SupplierReponse[]> | null>(null);
const editingId = ref<string | null>(null)

const currentPage = ref(1)
const pageSize = ref(10)
const totalPages = ref(1)
const totalElements = ref(0)

// guard against setting state after the component has unmounted
const isMounted = ref(true)
onUnmounted(() => {
	isMounted.value = false
})

const stats = computed<StatCardType[]>(() => {
	// Fall back to [] in case the store hasn't loaded / failed to load yet.
	const list = importProductResponse.importProductResponse ?? []

	return [
		{
			label: 'Total Import Product',
			// Use totalElements (server-side total) rather than list.length,
			// since `data`/`list` only ever holds the CURRENT page's rows.
			value: totalElements.value,
			prefix: DollarSign, change: 15,
			icon: CircleDollarSign,
			trend: 'up'
		},
		{
			label: 'Import Product Active',
			value: list.filter((item: ImportProductResponse) => item.isActive).length,
			prefix: DollarSign,
			change: 12,
			icon: CircleDollarSign,
			trend: 'up'
		},
		{
			label: 'Import Product Inactive',
			value: list.filter((item: ImportProductResponse) => !item.isActive).length,
			change: -10,
			icon: Users,
			trend: 'down'
		},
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

onMounted(async () => {
	try {
		const res = await SupplierService.retrievedData();
		if (isMounted.value) supplierResponse.value = res;
	} catch (error) {
		console.error(error)
	}

	await Promise.all([
		getAllImportProduct(),
		getAllProduct()
	])
})

const toggleActive = async (id: string) => {
	try {
		const res = await deletedImportProduct(id)
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: res.message,
			timer: 3000,
			showConfirmButton: false,
		})

		await getAllImportProduct()

	} catch (error: any) {
		console.error(error);
		Swal.mixin({
			toast: true,
			position: "top-end",
			showConfirmButton: false,
			timer: 3000,
			timerProgressBar: true,
			didOpen: (toast) => {
				toast.onmouseenter = Swal.stopTimer;
				toast.onmouseleave = Swal.resumeTimer;
			}

		}).fire({

			icon: "error",
			title: error.message
		});
	}
}

const removeItem = async (id: string) => {
	const confirm = await Swal.fire({
		title: 'Delete this record?',
		icon: 'warning',
		showCancelButton: true,
		confirmButtonText: 'Delete',
	})
	if (!confirm.isConfirmed) return

	try {
		const res = await deletedImportProduct(id)
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: res.message,
			timer: 3000,
			showConfirmButton: false,
		})
		if (data.value.length === 1 && currentPage.value > 1) {
			currentPage.value -= 1
		}

		await getAllImportProduct()
	} catch (error: any) {
		console.error(error);
		fireError(error.message)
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
}

function ModelForm() {
	isActiveForm.value = !isActiveForm.value;
}

function fireError(message: string) {
	Swal.mixin({
		toast: true,
		position: "top-end",
		showConfirmButton: false,
		timer: 3000,
		timerProgressBar: true,
		didOpen: (toast) => {
			toast.onmouseenter = Swal.stopTimer;
			toast.onmouseleave = Swal.resumeTimer;
		}
	}).fire({ icon: "error", title: message });
}

const handleSubmit = async () => {
	if (!validate()) return
	try {
		const res = editingId.value
			? await updateImportProduct(editingId.value, form)
			: await create(form)

		Swal.mixin({
			toast: true,
			position: "top-end",
			showConfirmButton: false,
			timer: 3000,
			timerProgressBar: true,
			didOpen: (toast) => {
				toast.onmouseenter = Swal.stopTimer;
				toast.onmouseleave = Swal.resumeTimer;
			}
		}).fire({ icon: "success", title: res.message });

		await getAllImportProduct();
		resetForm();
		isActiveForm.value = false
	} catch (error: any) {
		fireError(error.message)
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
			// No pagination metadata available in this shape — fall back to
			// treating everything as a single page.
			totalPages.value = 1
			totalElements.value = raw.length
		} else {
			data.value = raw?.content ?? []
			totalPages.value = raw?.totalPage ?? 1
			totalElements.value = raw?.totalElements ?? data.value.length
			// Keep currentPage in sync with what the server actually returned,
			// in case it clamps an out-of-range page.
			if (typeof raw?.number === 'number') {
				currentPage.value = raw.number + 1
			}
		}

		// Guard against being stuck on a page that no longer exists
		// (e.g. after deleting the last item on the last page).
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
		}, 1000)
	}
}

function goToPage(page: number) {
	if (page < 1 || page > totalPages.value || page === currentPage.value || isLoading.value) return
	currentPage.value = page
	getAllImportProduct()
}

const getAllProduct = async () => {
	try {
		const response: any = await retrievedProduct(0, 100);
		if (!isMounted.value) return
		productResponse.value.splice(0, productResponse.value.length, ...(response?.content ?? []));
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
		errors.supplierId = 'Supplier is required.'
		valid = false
	} else {
		errors.supplierId = ''
	}

	if (!form.productId?.toString().trim()) {
		errors.productId = 'Product is required.'
		valid = false
	} else {
		errors.productId = ''
	}

	if (form.stockQuantity == null || form.stockQuantity < 0) {
		errors.stockQuantity = 'Stock quantity must be 0 or greater.'
		valid = false
	} else {
		errors.stockQuantity = ''
	}

	if (form.importPrice == null || form.importPrice < 0) {
		errors.importPrice = 'Import price must be 0 or greater.'
		valid = false
	} else {
		errors.importPrice = ''
	}

	return valid
}
const stockColumns: SkeletonColumn[] = [
	{ class: 'h-4 w-6' },        // No
	{ class: 'h-4 w-28' },       // productName
	{ class: 'h-4 w-14' },       // supplierGender
	{ class: 'h-4 w-24' },       // supplierName
	{ class: 'h-4 w-20' },       // supplierPhoneNumber
	{ class: 'h-4 w-14' },       // importPrice
	{ class: 'h-4 w-12' },       // stockQuantity
	{ type: 'badge' },           // Status
	{ class: 'h-4 w-24' },       // createdAt
	{ class: 'h-4 w-24' },       // updatedAt
	{ type: 'actions', count: 3 }, // Action
]
</script>