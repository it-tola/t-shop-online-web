<script setup lang="ts">
import { reactive, ref, onMounted, computed, watch } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info, BadgeDollarSign, Search } from 'lucide-vue-next'
import type { ProductRequest, ProductResponse, FormErrors } from '../types/Product';
import { getAllProduct, retrievedProduct, updateProductStatus, createProduct } from '../services/productService';
import StatCard from './ThreeStatCard.vue';
import { CircleDollarSign, DollarSign, Users } from 'lucide-vue-next';
import type { StatCard as StatCardType } from '../types'
import { getCategory } from '../services/categoryService.ts';
import { retrievedData } from '../services/brandService.ts';
import type { BrandResponse } from '../types/brand';
import type { CategoryResponse } from '../types/category.ts';
import type { ErrorResponse } from '../types';
import type { ColourResponse } from '../types/colours.ts';
import * as ColourService from "../services/colourService.ts"
import Swal from 'sweetalert2';
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue';
import SkealatonMore from '../utils/SkealatonMore.vue';
import type { SkeletonColumn } from '../types/types.ts';


const errormessage = ref<ErrorResponse | null>(null)
type productRequest = ProductRequest;
const isActiveForm = ref(false);
const productResponse = ref<ProductResponse[]>([]);
const isLoading = ref(false)
const categoryResponse = ref<CategoryResponse[]>([]);
const brandResponse = ref<BrandResponse[]>([]);
const colourResponse = ref<ColourResponse[]>([]);

onMounted(async () => {
	await getBrands();
	await getCategories();
	await getColour();
})


const getColour = async () => {
	try {
		const response = await ColourService.retrievedColour();
		colourResponse.value = response.data;
	} catch (error: any) {
		errormessage.value = error.message;
	}
}
const searchQuery = ref('')
const filterBrand = ref('')
const filterCategory = ref('')
const currentPage = ref(1)
const pageSize = ref(10)

const filteredProducts = computed(() => {
	let list = productResponse.value

	if (searchQuery.value.trim()) {
		const q = searchQuery.value.toLowerCase().trim()
		list = list.filter(p =>
			p.name?.toLowerCase().includes(q) ||
			p.description?.toLowerCase().includes(q) ||
			p.categoryName?.toLowerCase().includes(q) ||
			p.brandName?.toLowerCase().includes(q)
		)
	}

	if (filterCategory.value) {
		list = list.filter(p => p.categoryId === filterCategory.value)
	}

	if (filterBrand.value) {
		list = list.filter(p => p.brandId === filterBrand.value)
	}

	return list
})

const totalElements = computed(() => filteredProducts.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(totalElements.value / pageSize.value)))

const paginatedProducts = computed(() => {
	const start = (currentPage.value - 1) * pageSize.value
	return filteredProducts.value.slice(start, start + pageSize.value)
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

function goToPage(page: number) {
	if (page < 1 || page > totalPages.value || page === currentPage.value) return
	currentPage.value = page
}

watch([searchQuery, filterCategory, filterBrand, pageSize], () => {
	currentPage.value = 1
})

const form = reactive<productRequest>({
	brandId: '',
	name: '',
	categoryId: '',
	colourIds: [],
	description: '',
	image: null
})

const errors = reactive<FormErrors>({
	name: '',
	brandId: '',
	categoryId: '',
	colourIds: '',
	description: '',
	image: null
})

onMounted(() => {
	getCategories();
	getBrands();
})
const getCategories = async () => {
	isLoading.value = true;
	try {
		const response = await getCategory();
		categoryResponse.value = response.data;
		// console.log( productResponse )
	} catch (error: any) {
		errormessage.value = error.message;
	} finally {
		setTimeout(() => {
			isLoading.value = false
		}, 1000)
	}
};

const getBrands = async () => {
	isLoading.value = true;
	try {
		const response = await retrievedData();
		brandResponse.value = response.data;
		// console.log( productResponse )
	} catch (error: any) {
		errormessage.value = error.message;
	} finally {
		setTimeout(() => {
			isLoading.value = false
		}, 1000)
	}
}

const toggleActive = async (id: string, event: Event) => {
	const checkbox = event.target as HTMLInputElement
	checkbox.disabled = true
	try {
		const res = await updateProductStatus(id)
		productResponse.value = productResponse.value.map(c =>
			c.id === id ? { ...c, isActive: !c.isActive } : c
		)
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: res.message,
			timer: 2000,
			showConfirmButton: false,
		})
	} catch (error: any) {
		console.error('Failed to update category status:', error)
		checkbox.checked = !checkbox.checked
	} finally {
		checkbox.disabled = false
	}
}
const getData = async () => {
	isLoading.value = true;
	try {
		const response = await getAllProduct();
		productResponse.value.splice(
			0,
			productResponse.value.length,
			...response.data
		);
		// console.log( productResponse )
	} catch (error: any) {
		errormessage.value = error.message;
		console.log(error.message)
	} finally {
		setTimeout(() => {
			isLoading.value = false
		}, 1000)
	}
};


getData();

function ModelForm() {
	isActiveForm.value = !isActiveForm.value;
}

function validate(): boolean {
	let valid = true
	if (!form.name.trim()) {
		errors.name = 'Name Products is required.'
		valid = false
	} else {
		errors.name = ''
	}
	if (!form.colourIds || form.colourIds.length === 0) {
		errors.colourIds = 'colour is required.'
		valid = false
	} else {
		errors.colourIds = ''
	}
	if (!form.brandId.trim()) {
		errors.brandId = 'Valid brand is required.'
		valid = false
	} else {
		errors.brandId = ''
	}
	if (!form.categoryId.trim()) {
		errors.description = 'Valid description is required.'
		valid = false
	} else {
		errors.description = ''
	}
	if (!form.categoryId.trim()) {
		errors.categoryId = 'Valid category number is required.'
		valid = false
	} else {
		errors.categoryId = ''
	}
	return valid
}

// async function handleSubmit() {
// 	if (!validate()) return
// 	// console.log('Payload:', { ...form })
// 	const response = await createProduct(form);

// 	if (response.success) {
// 		Swal.fire({
// 			toast: true,
// 			position: "top-end",
// 			icon: "success",
// 			title: response.message,
// 			timer: 2000,
// 			showConfirmButton: false,
// 		})
// 		await getData();
// 	} else {
// 		Swal.fire({
// 			toast: true,
// 			position: "top-end",
// 			icon: "error",
// 			title: response.message,
// 			timer: 2000,
// 			showConfirmButton: false,
// 		})
// 	}
// 	resetForm()
// }

async function handleSubmit() {
	if (!validate()) return;

	try {
		const response = await createProduct(form);

		if (response.success) {
			Swal.fire({
				toast: true,
				position: "top-end",
				icon: "success",
				title: response.message || "Product created successfully",
				timer: 2000,
				showConfirmButton: false,
			});
			await getData();
			resetForm();
			isActiveForm.value = false; // Optional: close form on success
		} else {
			// Handle logical failure response if returned with success: false
			Swal.fire({
				toast: true,
				position: "top-end",
				icon: "error",
				title: response.message || "Failed to create product",
				timer: 2000,
				showConfirmButton: false,
			});
		}
	} catch (error: any) {
		// Extract status or message from HTTP exception/error response
		const status = error?.status || error?.response?.status;
		const errorMessage = error?.message || error?.response?.data?.message || 'An error occurred';

		if (status === 409 || errorMessage.includes('409') || errorMessage.includes('Duplicate entry')) {
			Swal.fire({
				icon: 'warning',
				title: 'Duplicate Entry',
				text: 'A product with this name already exists in the system. Please choose a different name.',
			});
		} else {
			Swal.fire({
				icon: 'error',
				title: 'Error',
				text: errorMessage,
			});
		}
	}
}

function resetForm() {
	Object.assign(form, {
		name: '', brandId: '', colourIds: '',
		description: '', categoryId: ''
	})
	Object.assign(errors, { name: '', brandId: '', colourIds: '', categoryId: '', description: '' })
}
const handleImageChange = (event: Event) => {
	const target = event.target as HTMLInputElement;

	if (target.files && target.files.length > 0) {
		form.image = target.files[0];
	}
};
const stats = computed<StatCardType[]>(() => [
	{
		label: 'Total Products',
		value: productResponse.value.length,
		prefix: DollarSign,
		change: 15,
		icon: CircleDollarSign,
		trend: 'up'
	},
	{
		label: 'Total Product Active',
		value: productResponse.value.filter(p => p.isActive).length,
		prefix: DollarSign,
		change: 12,
		icon: CircleDollarSign,
		trend: 'up'
	},
	{
		label: 'Total Product Inactive',
		value: productResponse.value.filter(p => !p.isActive).length,
		change: -10,
		icon: Users,
		trend: 'down'
	},
])

const productColumns: SkeletonColumn[] = [
	{ class: 'h-4 w-6' },           // No
	{ class: 'h-4 w-28' },          // Product Name
	{ type: 'image' },              // thumbnail
	{ class: 'h-4 w-16' },          // Category
	{ class: 'h-4 w-16' },          // Brand
	{ class: 'h-4 w-24' },          // availableStock
	{ class: 'h-4 w-16' },          // SalePrice
	{ class: 'h-4 w-16' },          // discountPrice
	{ type: 'circle', count: 3 },   // colourNames
	{ class: 'h-4 w-32' },          // description
	{ type: 'badge' },              // Status
	{ class: 'h-4 w-20' },          // Created At
	{ class: 'h-4 w-20' },          // Updated At
	{ type: 'actions', count: 3 },  // Action
]
</script>
<template>
	<div class="p-4 animate-fade-in animation-delay-1700">
		<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 px-2 pb-2">
			<StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
		</div>
		<!-- Header -->
		<div class="mb-6 flex flex-col-1 sm:flex-row gap-2 justify-between items-start sm:items-center">
			<p></p>
			<!-- <h1 class="text-xl text-base-content">All Products</h1> -->
			<button class="btn bg-[#14A44D] text-white btn-sm gap-2 hover:bg-[#14A44D]/90 cursor-pointer"
				@click="ModelForm">
				<Plus :size="16" /> Add Products
			</button>
		</div>

		<!-- Form Card -->
		<div class="card bg-base-100 border border-base-200 shadow-sm">
			<div class="card-body p-6" :class="{ hidden: !isActiveForm }">

				<div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
					<div class="w-8 h-8 rounded-lg bg-[#14A44D]/10 text-[#14A44D] flex items-center justify-center">
						<Info :size="16" />
					</div>
					<div>
						<p class="text-sm font-medium text-base-content">Product information</p>
						<p class="text-xs text-base-content/50">Fill in all required fields</p>
					</div>
				</div>

				<form @submit.prevent="handleSubmit" novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5">

						<!-- Product Name -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Product name <span
										class="text-error">*</span></span></label>
							<input aria-label="Product Name" v-model="form.name" type="text"
								placeholder="e.g. Air Max 90"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class="{ 'input-error': errors.name }" />
							<label v-if="errors.name" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.name }}</span>
							</label>
						</div>

						<!-- Brand -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Brand <span
										class="text-error">*</span></span></label>
							<select v-model="form.brandId"
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class="{ 'select-error': errors.brandId }">
								<option value="" disabled>Select brand</option>
								<option v-for="b in brandResponse" :key="b.id" :value="b.id">{{ b.name }}</option>
							</select>
							<label v-if="errors.brandId" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.brandId }}</span>
							</label>
						</div>

						<!-- Category -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Category <span
										class="text-error">*</span></span></label>
							<select v-model="form.categoryId"
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class="{ 'select-error': errors.categoryId }">
								<option value="" disabled>Select category</option>
								<option v-for="c in categoryResponse" :key="c.id" :value="c.id">{{ c.name
								}}</option>
							</select>
							<label v-if="errors.categoryId" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.categoryId }}</span>
							</label>
						</div>

						<!-- Description -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Description <span
										class="text-error">*</span></span></label>
							<input aria-label="Product Description" v-model="form.description" type="text"
								placeholder="Short description"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class="{ 'input-error': errors.description }" />
							<label v-if="errors.description" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.description }}</span>
							</label>
						</div>
						<!-- Thumbnail -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Thumbnail <span
										class="text-error">*</span></span></label>
							<input aria-label="Product Thumbnail" type="file" accept="image/*"
								@change="handleImageChange"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class="{ 'input-error': errors.image }" />
							<label v-if="errors.image" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.image }}</span>
							</label>
						</div>
					</div>

					<!-- Product Colours (multi-select) -->
					<div class="form-control mt-4">
						<label class="label pb-1"><span class="label-text text-sm font-medium">Colours <span
									class="text-error">*</span></span></label>
						<div class="flex flex-wrap gap-3">
							<label v-for="colour in colourResponse" :key="colour.id"
								class="flex items-center gap-2 px-3 py-1.5 border rounded-full cursor-pointer transition"
								:class="form.colourIds.includes(colour.id) ? 'border-success bg-success/10' : 'border-base-300'">
								<input aria-label="Select Colour" type="checkbox" class="checkbox checkbox-xs"
									:value="colour.id" v-model="form.colourIds" />
								<span class="w-3 h-3 rounded-full border"
									:style="{ backgroundColor: colour.name }"></span>
								<span class="text-sm">{{ colour.name }}</span>
							</label>
						</div>
						<label v-if="errors.colourIds" class="label pt-1">
							<span class="label-text-alt text-error">{{ errors.colourIds }}</span>
						</label>
					</div>

					<!-- Actions -->
					<div class="flex justify-end gap-2 mt-8 pt-4 border-t border-base-200">
						<button aria-label="cancel" type="button" class="btn btn-ghost btn-sm text-base-content/60"
							@click="resetForm">
							Cancel
						</button>
						<button aria-label="save" type="submit"
							class="btn bg-color text-white btn-sm gap-2 hover:bg-[#14A44D]/90 cursor-pointer">
							<CloudUpload :size="14" /> Save product
						</button>
					</div>
				</form>

			</div>

			<!-- Search & Filter Bar -->
			<div class="px-6 py-4 bg-base-100 border-b border-base-200 flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-wrap items-center gap-2.5 flex-1 max-w-2xl">
					<div class="relative flex-1 min-w-[200px]">
						<input
							v-model="searchQuery"
							type="search"
							placeholder="Search product name, category, brand..."
							class="input input-bordered input-sm w-full rounded-xl pl-9"
						/>
						<Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
					</div>
					<select v-model="filterCategory" class="select select-bordered select-sm rounded-xl text-xs">
						<option value="">All Categories</option>
						<option v-for="c in categoryResponse" :key="c.id" :value="c.id">{{ c.name }}</option>
					</select>
					<select v-model="filterBrand" class="select select-bordered select-sm rounded-xl text-xs">
						<option value="">All Brands</option>
						<option v-for="b in brandResponse" :key="b.id" :value="b.id">{{ b.name }}</option>
					</select>
				</div>
				<div class="text-xs text-slate-500 font-medium">
					Total Products: <span class="font-bold text-[#14A44D]">{{ totalElements }}</span>
				</div>
			</div>

			<div class="hidden sm:block overflow-x-auto">
				<table class="table">
					<!-- head -->
					<thead>

						<tr>
							<th>No</th>
							<th>Product Name</th>
							<th>thumbnail</th>
							<th>Category</th>
							<th>Brand</th>
							<th>availableStock</th>
							<th>SalePrice</th>
							<th>discountPrice</th>
							<th>colourNames</th>
							<th>description</th>
							<th>Status</th>
							<th>Created At</th>
							<th>Updated At</th>
							<th>Action</th>
						</tr>
					</thead>
					<tbody>
						<SkealatonMore v-if="isLoading" :rows="5" :columns="productColumns" />
						<tr v-else-if="filteredProducts.length === 0">
							<td colspan="14" class="text-center py-8 text-base-content/50">
								No data available
							</td>
						</tr>
						<!-- row 1 -->
						<tr v-else v-for="(item, index) in paginatedProducts" :key="item.id">
							<td>{{ (currentPage - 1) * pageSize + index + 1 }}</td>
							<td class="truncate max-w-[100px]">{{ item.name }}</td>
							<td><img loading="lazy" class="w-12 h-12 object-cover" :src="item.thumbnail"
									:alt="item.name"></td>
							<td>{{ item.categoryName }}</td>
							<td>{{ item.brandName }}</td>
							<td>
								<span
									:class="[item.availableStock <= 10 ? 'text-red-500 font-semibold' : 'text-green-800']">
									{{ item.availableStock <= 10 ? "ស្តុកតិចជាង" : "ស្តកច្រើនជាង" }}​ {{
										item.availableStock }}</span>
							</td>
							<td>{{ item.salePrice || "NA" }}
								<DollarSign class="w-4 h-4 text-gray-600 inline-block" />
							</td>
							<td>{{ item.discountPrice || "NA" }}</td>
							<td>
								<div class="flex flex-wrap gap-2">
									<div v-for="colour in item.colourDto" :key="colour.id"
										class="flex items-center gap-2">
										<span class="w-5 h-5 rounded-full border border-gray-300"
											:style="{ backgroundColor: colour.name }"></span>
									</div>
								</div>
							</td>
							<td class="text-xs max-w-[150px] truncate">{{ item.description }}</td>
							<td>
								<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
									:class="{ 'bg-green-100 text-green-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive }">
									{{ item.isActive ? 'Active' : 'Inactive' }}
								</span>
							</td>
							<td class="text-sm">{{ item.createdDate || "NA" }}</td>
							<td class="text-sm">{{ item.updatedAt || "NA" }}</td>
							<td>
								<div class="flex items-center gap-2 mt-2">
									<button aria-label="set sale price"
										class="bg-green-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-green-600 transition-colors flex items-center justify-center cursor-pointer"
										title="set sale price">
										<BadgeDollarSign :size="13" />
									</button>
									<button aria-label="edit"
										class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
										title="កែប្រែ">
										<SquarePen :size="13" />
									</button>
									<button aria-label="delete"
										class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
										title="លុប">
										<Trash :size="13" />
									</button>
									<input aria-label="Toggle Active" type="checkbox" :checked="!item.isActive"
										@change="toggleActive(item.id, $event)" class="toggle toggle-primary" />
								</div>
							</td>
						</tr>
					</tbody>
				</table>
			</div>
			<!-- mobile responsive -->
			<div class="sm:hidden p-0 mt-0 mb-2">
				<div v-if="isLoading" class="col-span-2">
					<AnimatedLoadingSkeleton />
				</div>
				<div v-else-if="filteredProducts.length === 0" class="col-span-2 text-center py-8 text-base-content/50">
					No data available
				</div>
				<div v-else class="grid grid-cols-2 gap-1">
					<div v-for="product in paginatedProducts" :key="product.id" class="bg-white rounded shadow p-2">
						<div class="text-gray-500 first-letter:uppercase mt-1 text-sm">
							ProductName :
							<span class="text-gray-900">{{ product.name }}</span>
						</div>
						<div class="text-gray-500 text-sm first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
							CategoryName :
							<span class="text-gray-900">{{ product.categoryName }}</span>
						</div>
						<div class="text-gray-500 text-sm first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
							description :
							<span class="text-gray-900 break-all truncate">{{ product.description }}</span>
						</div>
						<div class="text-gray-500 first-letter:uppercase">
							<span
								:class="[product.availableStock <= 10 ? 'text-red-500 font-semibold' : 'text-green-600']">
								{{ product.availableStock <= 10 ? "ស្តុកតិចជាង" : "ស្តកច្រើនជាង" }}​ {{
									product.availableStock }}</span>
						</div>
						<div class="text-gray-500 first-letter:uppercase">
							{{ product.salePrice }} $</div>
						<div class="text-gray-500 first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
							Status :
							<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
								:class="{ 'bg-green-100 text-green-800': product.isActive, 'bg-red-100 text-red-800': !product.isActive }">
								{{ product.isActive ? 'Active' : 'Inactive' }}
							</span>
						</div>

						<div class="flex items-center gap-2 mt-2">
							<button aria-label="set sale price"
								class="bg-green-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-green-600 transition-colors flex items-center justify-center cursor-pointer"
								title="set sale price">
								<BadgeDollarSign :size="13" />
							</button>
							<button
								class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
								aria-label="edit" title="កែប្រែ">
								<SquarePen :size="13" />
							</button>
							<button aria-label="delete"
								class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
								title="លុប">
								<Trash :size="13" />
							</button>
							<input aria-label="Toggle Active" type="checkbox" :checked="!product.isActive"
								@change="toggleActive(product.id, $event)" class="toggle toggle-primary" />
						</div>
					</div>
				</div>
			</div>
			<!-- Pagination -->
			<div class="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100">
				<p class="text-xs text-slate-500">
					Showing {{ paginatedProducts.length ? (currentPage - 1) * pageSize + 1 : 0 }} –
					{{ Math.min(currentPage * pageSize, totalElements) }} of {{ totalElements }} products
				</p>
				<div class="flex items-center gap-2">
					<select v-model="pageSize" class="select select-bordered select-xs rounded-lg text-xs">
						<option :value="5">5 / page</option>
						<option :value="10">10 / page</option>
						<option :value="20">20 / page</option>
						<option :value="50">50 / page</option>
					</select>
					<div class="flex items-center gap-1">
						<button aria-label="previous page"
							class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
							:disabled="currentPage === 1" @click="goToPage(currentPage - 1)">
							<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
							</svg>
						</button>
						<button aria-label="page" v-for="page in displayedPages" :key="page"
							@click="typeof page === 'number' && goToPage(page)"
							:disabled="typeof page !== 'number'"
							:class="[
								'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
								currentPage === page
									? 'bg-[#14A44D] text-white'
									: typeof page === 'number'
										? 'text-slate-500 hover:bg-slate-100 cursor-pointer'
										: 'text-slate-400 cursor-default'
							]">{{ page }}</button>
						<button aria-label="next page"
							class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
							:disabled="currentPage === totalPages"
							@click="goToPage(currentPage + 1)">
							<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
							</svg>
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>
