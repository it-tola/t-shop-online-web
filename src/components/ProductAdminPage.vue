<script setup lang="ts">
import { reactive, ref, onMounted, computed, watch } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info, BadgeDollarSign, Search, Eye, X, Save } from 'lucide-vue-next'
import type { ProductRequest, ProductResponse, FormErrors, ProductDto } from '../types/Product';
import { getAllProduct, retrievedProduct, updateProductStatus, createProduct, updateProduct } from '../services/productService';
import { uploadProductImages } from '../services/importProductService';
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

export interface ProductFormState {
	brandId: string;
	name: string;
	categoryId: string;
	colourIds: string[];
	description: string;
	availableStock: number | string;
	salePrice: number | string;
	discountPrice: number | string;
	thumbnail: string;
	image: File | null;
	isActive: boolean;
}

const isEditing = ref(false);
const editingProductId = ref<string | null>(null);

const form = reactive<ProductFormState>({
	brandId: '',
	name: '',
	categoryId: '',
	colourIds: [],
	description: '',
	availableStock: 0,
	salePrice: 0,
	discountPrice: 0,
	thumbnail: '',
	image: null,
	isActive: true
})

const errors = reactive({
	name: '',
	brandId: '',
	categoryId: '',
	colourIds: '',
	description: '',
	availableStock: '',
	salePrice: '',
	discountPrice: '',
	image: null as File | null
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

const toggleActive = async (id: string, event?: Event) => {
	const checkbox = event?.target as HTMLInputElement | undefined
	if (checkbox) checkbox.disabled = true
	try {
		const res = await updateProductStatus(id)
		productResponse.value = productResponse.value.map(c =>
			c.id === id ? { ...c, isActive: !c.isActive } : c
		)
		if (selectedProduct.value && selectedProduct.value.id === id) {
			selectedProduct.value = { ...selectedProduct.value, isActive: !selectedProduct.value.isActive }
		}
		Swal.fire({
			toast: true,
			position: "top-end",
			icon: "success",
			title: res.message,
			timer: 2000,
			showConfirmButton: false,
		})
	} catch (error: any) {
		console.error('Failed to update product status:', error)
		if (checkbox) checkbox.checked = !checkbox.checked
	} finally {
		if (checkbox) checkbox.disabled = false
	}
}

// Mobile inspect drawer & stock status helpers
type StockStatus = 'Active' | 'Low Stock' | 'Out of Stock'
const selectedProduct = ref<ProductResponse | null>(null)
const isInspectOpen = ref(false)

function inspectProduct(p: ProductResponse): void {
	selectedProduct.value = p
	isInspectOpen.value = true
}

function closeInspect(): void {
	isInspectOpen.value = false
}

function getProductStatus(p: ProductResponse): StockStatus {
	if (p.availableStock === 0) return 'Out of Stock'
	if (p.availableStock <= 10) return 'Low Stock'
	return p.isActive ? 'Active' : 'Out of Stock'
}

const statusBadgeClasses: Record<StockStatus, string> = {
	'Active': 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
	'Low Stock': 'bg-amber-50 text-amber-700 border border-amber-200/80',
	'Out of Stock': 'bg-rose-50 text-rose-600 border border-rose-200/80',
}

function stockBadgeClass(p: ProductResponse): string {
	if (p.availableStock === 0) return 'bg-rose-600 text-white'
	if (p.availableStock <= 10) return 'bg-amber-500 text-white'
	return 'bg-color text-white'
}

function editProduct(p: ProductResponse) {
	isEditing.value = true
	editingProductId.value = p.id
	isActiveForm.value = true

	form.name = p.name || ''
	form.brandId = p.brandId || ''
	form.categoryId = p.categoryId || ''
	form.description = p.description || ''
	form.availableStock = p.availableStock ?? 0
	form.salePrice = p.salePrice ?? 0
	form.discountPrice = p.discountPrice ?? 0
	form.thumbnail = p.thumbnail || ''
	form.image = null
	form.isActive = p.isActive ?? true
	form.colourIds = p.colourIds && p.colourIds.length > 0
		? [...p.colourIds]
		: (p.colourDto ? p.colourDto.map(c => c.id) : [])

	errors.name = ''
	errors.brandId = ''
	errors.categoryId = ''
	errors.colourIds = ''
	errors.description = ''
	errors.availableStock = ''
	errors.salePrice = ''
	errors.discountPrice = ''
	errors.image = null

	window.scrollTo({ top: 0, behavior: 'smooth' })
}

function handleDrawerAction(p: ProductResponse | null) {
	if (!p) return
	if (p.availableStock <= 10) {
		Swal.fire({
			icon: 'info',
			title: 'Restock Notice',
			text: `Product "${p.name}" requires restocking. Current available stock: ${p.availableStock} units.`,
			confirmButtonColor: '#15803d'
		})
	} else {
		toggleActive(p.id)
	}
	closeInspect()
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
	if (isActiveForm.value && isEditing.value) {
		resetForm()
		isActiveForm.value = true
	} else {
		if (!isActiveForm.value) {
			resetForm()
		}
		isActiveForm.value = !isActiveForm.value
	}
}

function validate(): boolean {
	let valid = true
	if (!form.name.trim()) {
		errors.name = 'Product name is required.'
		valid = false
	} else {
		errors.name = ''
	}
	if (!form.colourIds || form.colourIds.length === 0) {
		errors.colourIds = 'At least one colour is required.'
		valid = false
	} else {
		errors.colourIds = ''
	}
	if (!form.brandId.trim()) {
		errors.brandId = 'Brand is required.'
		valid = false
	} else {
		errors.brandId = ''
	}
	if (!form.categoryId.trim()) {
		errors.categoryId = 'Category is required.'
		valid = false
	} else {
		errors.categoryId = ''
	}
	return valid
}

async function handleSubmit() {
	if (!validate()) return

	isLoading.value = true
	try {
		if (isEditing.value && editingProductId.value) {
			// Update product using PUT /product/{id} with JSON ProductDto
			const updatePayload: ProductDto = {
				name: form.name.trim(),
				description: form.description ? form.description.trim() : '',
				salePrice: Number(form.salePrice) || 0,
				discountPrice: form.discountPrice !== '' && form.discountPrice !== null ? Number(form.discountPrice) : 0,
				thumbnail: form.thumbnail ? form.thumbnail.trim() : '',
				brandId: form.brandId,
				categoryId: form.categoryId,
				colourIds: form.colourIds,
				isActive: form.isActive !== undefined ? form.isActive : true,
			}

			if (form.availableStock !== '' && form.availableStock !== undefined && form.availableStock !== null && Number(form.availableStock) >= 0) {
				updatePayload.availableStock = Number(form.availableStock)
			}

			const response = await updateProduct(editingProductId.value, updatePayload)

			// If user selected a new file during edit, upload it
			if (form.image) {
				try {
					await uploadProductImages(editingProductId.value, [form.image])
				} catch (imgErr) {
					console.warn('Image upload note:', imgErr)
				}
			}

			Swal.fire({
				toast: true,
				position: 'top-end',
				icon: 'success',
				title: response.message || 'Product updated successfully',
				timer: 2000,
				showConfirmButton: false,
			})
			await getData()
			resetForm()
			isActiveForm.value = false
		} else {
			// Create Product using multipart FormData
			const req: ProductRequest = {
				name: form.name.trim(),
				brandId: form.brandId,
				categoryId: form.categoryId,
				colourIds: form.colourIds,
				description: form.description || '',
				image: form.image
			}
			const response = await createProduct(req)

			if (response.success) {
				Swal.fire({
					toast: true,
					position: 'top-end',
					icon: 'success',
					title: response.message || 'Product created successfully',
					timer: 2000,
					showConfirmButton: false,
				})
				await getData()
				resetForm()
				isActiveForm.value = false
			} else {
				Swal.fire({
					toast: true,
					position: 'top-end',
					icon: 'error',
					title: response.message || 'Failed to create product',
					timer: 2000,
					showConfirmButton: false,
				})
			}
		}
	} catch (error: any) {
		const status = error?.status || error?.response?.status
		const errorMessage = error?.message || error?.response?.data?.message || 'An error occurred'

		if (status === 409 || errorMessage.includes('409') || errorMessage.toLowerCase().includes('already exists') || errorMessage.includes('Duplicate')) {
			Swal.fire({
				icon: 'warning',
				title: 'Duplicate Product Name',
				text: errorMessage || 'A product with this name already exists in the system. Please choose a different name.',
			})
		} else {
			Swal.fire({
				icon: 'error',
				title: isEditing.value ? 'Failed to update product' : 'Failed to create product',
				text: errorMessage,
			})
		}
	} finally {
		isLoading.value = false
	}
}

function resetForm() {
	isEditing.value = false
	editingProductId.value = null
	Object.assign(form, {
		name: '',
		brandId: '',
		categoryId: '',
		colourIds: [],
		description: '',
		availableStock: 0,
		salePrice: 0,
		discountPrice: 0,
		thumbnail: '',
		image: null,
		isActive: true,
	})
	errors.name = ''
	errors.brandId = ''
	errors.categoryId = ''
	errors.colourIds = ''
	errors.description = ''
	errors.availableStock = ''
	errors.salePrice = ''
	errors.discountPrice = ''
	errors.image = null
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
		<div class="grid grid-cols-3 gap-2 sm:gap-4 px-1 sm:px-2 pb-2">
			<StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
		</div>
		<!-- Header -->
		<div class="mb-6 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
			<div>
				<h1 class="text-lg font-bold text-slate-800">Products Management</h1>
				<p class="text-xs text-slate-400">View, create, update, and manage inventory and pricing</p>
			</div>
			<div class="flex items-center gap-2">
				<button v-if="isEditing && isActiveForm" type="button" aria-label="edit"
					class="btn btn-outline btn-warning btn-sm gap-1.5 cursor-pointer shadow-xs"
					@click="resetForm(); isActiveForm = false">
					<X :size="14" aria-hidden="true" /> Cancel Edit
				</button>
				<button type="button" aria-label="add product"
					class="btn bg-green-500 text-white btn-sm gap-2 hover:bg-green-600 cursor-pointer shadow-xs"
					@click="ModelForm">
					<Plus :size="16" aria-hidden="true" /> Add Products
				</button>
			</div>
		</div>

		<!-- Form Card -->
		<div class="border border-base-200 bg-white rounded-md">
			<div class="card-body p-6" :class="{ hidden: !isActiveForm }">

				<div class="flex items-center justify-between mb-6 pb-4 border-b border-base-200">
					<div class="flex items-center gap-2">
						<div class="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
							:class="isEditing ? 'bg-amber-500/10 text-amber-600' : 'bg-green-500/10 text-green-500'">
							<SquarePen aria-hidden="true" v-if="isEditing" :size="16" />
							<Info aria-hidden="true" v-else :size="16" />
						</div>
						<div>
							<div class="flex items-center gap-2">
								<p class="text-sm font-bold text-base-content">
									{{ isEditing ? 'Update Product' : 'Product information' }}
								</p>
								<span v-if="isEditing" class="badge badge-sm badge-warning font-semibold">Editing
									Mode</span>
							</div>
							<p class="text-xs text-base-content/50">
								{{ isEditing ? `Editing ID: ${editingProductId?.slice(0, 8)} — modify fields and click
								Update` : 'Fill in all required fields' }}
							</p>
						</div>
					</div>
					<button v-if="isEditing" type="button" aria-label="Cancel product edit"
						@click="resetForm(); isActiveForm = false"
						class="btn btn-ghost btn-xs btn-circle text-slate-400 hover:text-slate-700" title="Cancel edit">
						<X :size="16" aria-hidden="true" />
					</button>
				</div>

				<form @submit.prevent="handleSubmit" novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5">

						<!-- Product Name -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Product name <span
										class="text-error">*</span></span></label>
							<input aria-label="Product Name" v-model="form.name" type="text"
								placeholder="e.g. Ceramide Cream" class="input input-bordered input-sm focus:input-green-500 w-full rounded-md  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500" :class="{ 'input-error': errors.name }" />
							<label v-if="errors.name" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.name }}</span>
							</label>
						</div>

						<!-- Brand -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Brand <span
										class="text-error">*</span></span></label>
							<select aria-label="Brand" v-model="form.brandId" class="select select-bordered select-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" :class="{ 'select-error': errors.brandId }">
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
							<select aria-label="Category" v-model="form.categoryId" class="select select-bordered select-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" :class="{ 'select-error': errors.categoryId }">
								<option value="" disabled>Select category</option>
								<option v-for="c in categoryResponse" :key="c.id" :value="c.id">{{ c.name }}</option>
							</select>
							<label v-if="errors.categoryId" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.categoryId }}</span>
							</label>
						</div>

						<!-- Available Stock -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Available
									Stock</span></label>
							<input aria-label="Available Stock" v-model.number="form.availableStock" type="number"
								min="0" step="1" placeholder="e.g. 50" class="input input-bordered input-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" />
						</div>

						<!-- Sale Price -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Sale Price
									($)</span></label>
							<input aria-label="Sale Price" v-model.number="form.salePrice" type="number" min="0"
								step="0.01" placeholder="e.g. 25.00" class="input input-bordered input-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" />
						</div>

						<!-- Discount Price -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Discount Price
									($)</span></label>
							<input aria-label="Discount Price" v-model.number="form.discountPrice" type="number" min="0"
								step="0.01" placeholder="e.g. 20.00 (optional)" class="input input-bordered input-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" />
						</div>

						<!-- Description -->
						<div class="form-control">
							<label class="label pb-1"><span
									class="label-text text-sm font-medium">Description</span></label>
							<input aria-label="Product Description" v-model="form.description" type="text"
								placeholder="Short description" class="input input-bordered input-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" :class="{ 'input-error': errors.description }" />
							<label v-if="errors.description" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.description }}</span>
							</label>
						</div>

						<!-- Thumbnail URL -->
						<div class="form-control">
							<label class="label pb-1">
								<span class="label-text text-sm font-medium">Thumbnail URL</span>
							</label>
							<input aria-label="Thumbnail URL" v-model="form.thumbnail" type="text"
								placeholder="https://res.cloudinary.com/..." class="input input-bordered input-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" />
						</div>

						<!-- Upload Image File -->
						<div class="form-control">
							<label class="label pb-1">
								<span class="label-text text-sm font-medium">
									{{ isEditing ? 'Upload / Replace File' : 'Or Upload File' }}
								</span>
							</label>
							<input aria-label="Product Thumbnail File" type="file" accept="image/*"
								@change="handleImageChange" class="input input-bordered input-sm  focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500 w-full rounded-md" :class="{ 'input-error': errors.image }" />
							<label v-if="errors.image" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.image }}</span>
							</label>
						</div>

						<!-- Product Status (Open / Freeze) -->
						<div class="form-control">
							<label class="label pb-1">
								<span class="label-text text-sm font-medium">Product Status</span>
							</label>
							<div class="flex items-center gap-2.5 pt-1.5">
								<input aria-label="Toggle Product Active Status" type="checkbox" v-model="form.isActive"
									class="toggle toggle-primary toggle-sm cursor-pointer" />
								<span class="text-xs font-bold"
									:class="form.isActive ? 'text-green-500' : 'text-slate-400'">
									{{ form.isActive ? 'Open (Active)' : 'Freeze (Inactive)' }}
								</span>
							</div>
						</div>

						<!-- Thumbnail Preview banner if URL exists -->
						<div v-if="form.thumbnail"
							class="col-span-1 sm:col-span-2 lg:col-span-4 bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-center justify-between gap-3">
							<div class="flex items-center gap-2.5 min-w-0">
								<img :src="form.thumbnail" fetchpriority="high"
									class="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
									alt="Thumbnail Preview" />
								<div class="min-w-0">
									<p class="text-xs font-semibold text-slate-700">Thumbnail Preview</p>
									<p class="text-[11px] text-slate-400 truncate max-w-sm">{{ form.thumbnail }}</p>
								</div>
							</div>
							<button type="button" aria-label="clear" @click="form.thumbnail = ''"
								class="btn btn-ghost btn-xs text-rose-500 hover:bg-rose-50">
								Clear
							</button>
						</div>
					</div>

					<!-- Product Colours (multi-select) -->
					<div class="form-control mt-4">
						<label class="label pb-1"><span class="label-text text-sm font-medium">Colours <span
									class="text-error">*</span></span></label>
						<div class="flex flex-wrap gap-3">
							<label v-for="colour in colourResponse" :key="colour.id"
								class="flex items-center gap-2 px-3 py-1.5 border rounded-full cursor-pointer transition"
								:class="form.colourIds.includes(colour.id) ? 'border-green-500 bg-green-500/10' : 'border-base-300'">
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
							@click="resetForm(); isActiveForm = false">
							Cancel
						</button>
						<button aria-label="save" type="submit"
							class="btn text-white btn-sm gap-2 transition-colors cursor-pointer shadow-xs"
							:class="isEditing ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-500 hover:bg-green-600'">
							<SquarePen v-if="isEditing" :size="14" aria-hidden="true" />
							<CloudUpload v-else :size="14" aria-hidden="true" />
							{{ isEditing ? 'Update product' : 'Save product' }}
						</button>
					</div>
				</form>

			</div>

			<!-- Search & Filter Bar -->
			<div
				class="px-6 py-4 bg-base-100 border-b border-base-200 flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-wrap items-center gap-2.5 flex-1 max-w-2xl">
					<div class="relative flex-1 min-w-50">
						<input aria-label="Search products" v-model="searchQuery" type="search"
							placeholder="Search product name, category, brand..." class="input input-bordered input-sm w-full rounded-md pl-9
           focus:outline-none focus:border-green-500
           focus:ring-1 focus:ring-green-500" />
						<Search aria-hidden="true"
							class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
					</div>
					<select aria-label="Filter by category" v-model="filterCategory" class="select select-bordered focus:border-green-500
           focus:ring-1 focus:ring-green-500 select-sm rounded-md text-[14px]">
						<option value="">All Categories</option>
						<option v-for="c in categoryResponse" :key="c.id" :value="c.id">{{ c.name }}</option>
					</select>
					<select aria-label="Filter by brand" v-model="filterBrand" class="select select-bordered focus:border-green-500
           focus:ring-1 focus:ring-green-500 select-sm rounded-md text-[14px]">
						<option value="">All Brands</option>
						<option v-for="b in brandResponse" :key="b.id" :value="b.id">{{ b.name }}</option>
					</select>
				</div>
				<div class="text-[14px] text-slate-500 font-medium">
					Total Products: <span class="font-bold text-green-500">{{ totalElements }}</span>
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
							<td class="truncate max-w-25">{{ item.name }}</td>
							<td>
								<img decoding="async" class="w-12 h-12 object-cover" fetchpriority="high"
									:src="item.thumbnail" :alt="item.name">
							</td>
							<td>{{ item.categoryName }}</td>
							<td>{{ item.brandName }}</td>
							<td>
								<span
									:class="[item.availableStock <= 10 ? 'text-red-500 font-semibold' : 'text-green-600']">
									{{ item.availableStock <= 10 ? "ស្តុកតិចជាង" : "ស្តកច្រើនជាង" }}​ {{
										item.availableStock }}</span>
							</td>
							<td>{{ item.salePrice || "NA" }}
								<DollarSign aria-hidden="true" class="w-4 h-4 text-gray-600 inline-block" />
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
							<td class="text-xs max-w-37.5 truncate">{{ item.description }}</td>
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
									<button aria-label="set sale price" type="button"
										class="bg-green-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-green-600 transition-colors flex items-center justify-center cursor-pointer"
										title="Set Sale Price" @click="editProduct(item)">
										<BadgeDollarSign :size="13" aria-hidden="true" />
									</button>
									<button aria-label="edit" type="submit"
										class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
										title="កែប្រែ (Edit)" @click="editProduct(item)">
										<SquarePen :size="13" aria-hidden="true" />
									</button>
									<button aria-label="delete" type="button"
										class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
										title="លុប">
										<Trash :size="13" aria-hidden="true" />
									</button>
									<input aria-label="Toggle Active" type="checkbox" :checked="item.isActive"
										@change="toggleActive(item.id, $event)" class="toggle toggle-primary toggle-sm"
										:title="item.isActive ? 'Product is Open (Click to Freeze)' : 'Product is Frozen (Click to Open)'" />
								</div>
							</td>
						</tr>
					</tbody>
				</table>
			</div>
			<!-- mobile responsive -->
			<div class="sm:hidden p-3 mt-0 mb-2">
				<div v-if="isLoading" class="py-4">
					<AnimatedLoadingSkeleton />
				</div>
				<div v-else-if="filteredProducts.length === 0" class="text-center py-10 text-slate-400 text-sm">
					No products available
				</div>
				<div v-else class="mx-auto max-w-md flex flex-col space-y-3">
					<article v-for="p in paginatedProducts" :key="p.id"
						class="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-100 flex flex-col gap-3">
						<div class="flex gap-3">
							<!-- Thumbnail & Stock Badge -->
							<div class="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100"
								:class="{ 'opacity-75': p.availableStock === 0 }">
								<img v-if="p.thumbnail" class="w-full h-full object-cover" fetchpriority="high"
									:src="p.thumbnail" :alt="p.name" decoding="async" />
								<div v-else
									class="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400 font-bold text-xs uppercase">
									{{ p.name.slice(0, 2) }}
								</div>
								<span
									class="absolute top-1 left-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold shadow-xs tracking-tight"
									:class="stockBadgeClass(p)">
									{{ p.availableStock }} left
								</span>
							</div>

							<!-- Details -->
							<div class="flex flex-col justify-between flex-1 min-w-0">
								<div class="flex items-start justify-between gap-1">
									<div class="min-w-0 pr-1">
										<span
											class="text-[11px] text-green-500 font-bold uppercase tracking-tight block truncate">{{
												p.brandName || 'Skincare' }}</span>
										<h3 class="text-sm font-bold text-slate-800 truncate leading-snug">{{ p.name }}
										</h3>
									</div>
									<span
										class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 uppercase tracking-wide"
										:class="statusBadgeClasses[getProductStatus(p)]">
										{{ getProductStatus(p) }}
									</span>
								</div>

								<div
									class="flex items-center gap-1.5 text-slate-400 text-xs font-medium truncate mt-0.5">
									<span>SKU: {{ p.id.slice(0, 8).toUpperCase() }}</span>
									<span>•</span>
									<span class="truncate">{{ p.categoryName || 'General' }}</span>
								</div>

								<div class="flex items-baseline justify-between mt-1">
									<div class="flex items-baseline gap-1.5">
										<span class="text-sm font-bold text-slate-900 tabular-nums"
											:class="p.discountPrice ? 'text-color' : ''">
											${{ p.salePrice ?? '0.00' }}
										</span>
										<span v-if="p.discountPrice" class="text-xs text-slate-400 line-through">
											${{ p.discountPrice }}
										</span>
									</div>
									<span class="text-xs text-slate-400 font-mono">
										#{{ p.barCode || p.id.slice(0, 8) }}
									</span>
								</div>
							</div>
						</div>

						<!-- Action Row -->
						<div
							class="flex items-center justify-between bg-slate-50/90 rounded-xl p-1.5 border border-slate-100">
							<button type="button"
								class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/70 text-xs font-semibold text-slate-700 shadow-xs hover:text-green-500 transition-colors cursor-pointer"
								@click="inspectProduct(p)">
								<Eye aria-hidden="true" :size="13" class="text-slate-400" />
								<span>Inspect</span>
							</button>

							<div class="flex items-center gap-2">
								<button v-if="p.availableStock <= 10" type="button" aria-label="insect product"
									class="px-2 py-1 rounded-lg bg-green-500 text-white text-xs font-bold shadow-xs hover:bg-green-600 transition-colors cursor-pointer"
									@click="inspectProduct(p)">
									Restock
								</button>
								<button type="button" aria-label="edit product"
									class="px-2 py-1 rounded-lg bg-white border border-slate-200/70 text-slate-700 text-xs font-semibold shadow-xs hover:text-green-500 transition-colors cursor-pointer"
									@click="editProduct(p)">
									Edit
								</button>

								<!-- Toggle switch to Open and Close (Freeze) product -->
								<div class="flex items-center gap-1.5 pl-2 border-l border-slate-200/80">
									<span class="text-[10px] font-bold"
										:class="p.isActive ? 'text-emerald-700' : 'text-slate-400'">
										{{ p.isActive ? 'Open' : 'Freeze' }}
									</span>
									<input aria-label="Toggle Open and Close Freeze Product" type="checkbox"
										:checked="p.isActive" @change="toggleActive(p.id, $event)"
										class="toggle toggle-primary toggle-sm cursor-pointer"
										:title="p.isActive ? 'Product is Open (Click to Freeze)' : 'Product is Frozen (Click to Open)'" />
								</div>
							</div>
						</div>
					</article>
				</div>

				<!-- Inspect Drawer (Bottom Sheet) -->
				<div v-show="isInspectOpen"
					class="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs transition-opacity duration-300"
					@click="closeInspect"></div>
				<div class="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-md bg-white rounded-t-2xl shadow-xl border-t border-slate-200 p-5 flex flex-col space-y-4 transition-transform duration-300"
					:class="isInspectOpen ? 'translate-y-0' : 'translate-y-full'">
					<div class="w-12 h-1 rounded-full bg-slate-200 mx-auto shrink-0"></div>
					<template v-if="selectedProduct">
						<div class="flex items-start justify-between">
							<div class="min-w-0 pr-2">
								<span class="text-xs text-green-500 uppercase font-bold tracking-tight">
									{{ selectedProduct.brandName || 'Skincare' }} • {{ selectedProduct.categoryName ||
										'General' }}
								</span>
								<h2 class="text-base font-bold text-slate-900 leading-tight mt-0.5 truncate">
									{{ selectedProduct.name }}
								</h2>
							</div>
							<button type="button" aria-label="close insect"
								class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
								@click="closeInspect">
								<X :size="16" aria-hidden="true" />
							</button>
						</div>

						<div class="grid grid-cols-2 gap-2 text-left">
							<div class="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
								<span class="text-[11px] text-slate-400 font-medium">SKU Code</span>
								<p class="text-xs font-bold font-mono text-slate-800 mt-0.5 truncate">
									{{ selectedProduct.id.slice(0, 8).toUpperCase() }}
								</p>
							</div>
							<div class="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
								<span class="text-[11px] text-slate-400 font-medium">Barcode</span>
								<p class="text-xs font-bold font-mono text-slate-800 mt-0.5 truncate">
									{{ selectedProduct.barCode || selectedProduct.id.slice(0, 8) }}
								</p>
							</div>
							<div class="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
								<span class="text-[11px] text-slate-400 font-medium">Price</span>
								<p class="text-xs font-bold text-color mt-0.5 tabular-nums">
									${{ selectedProduct.salePrice ?? '0.00' }}
								</p>
							</div>
							<div class="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
								<span class="text-[11px] text-slate-400 font-medium">Current Stock</span>
								<p class="text-xs font-bold text-slate-800 mt-0.5">
									{{ selectedProduct.availableStock }} units
								</p>
							</div>
						</div>

						<div v-if="selectedProduct.description"
							class="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-600">
							<span class="text-[11px] text-slate-400 font-medium block mb-0.5">Description</span>
							<p class="leading-relaxed line-clamp-3">{{ selectedProduct.description }}</p>
						</div>

						<!-- Freeze / Open Toggle Switch Row in Drawer -->
						<div
							class="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center justify-between">
							<div>
								<p class="text-xs font-bold text-slate-800">Product Status</p>
								<p class="text-[11px] text-slate-400">
									{{ selectedProduct.isActive ? 'Open for sales' : 'Frozen (Hidden / Inactive)' }}
								</p>
							</div>
							<div class="flex items-center gap-2">
								<span class="text-xs font-bold"
									:class="selectedProduct.isActive ? 'text-emerald-700' : 'text-slate-400'">
									{{ selectedProduct.isActive ? 'Open' : 'Freeze' }}
								</span>
								<input aria-label="Toggle Freeze Product Drawer" type="checkbox"
									:checked="selectedProduct.isActive"
									@change="toggleActive(selectedProduct.id, $event)"
									class="toggle toggle-primary toggle-sm cursor-pointer" />
							</div>
						</div>

						<div class="flex items-center gap-2 pt-2">
							<button type="button" aria-label="close inspect"
								class="flex-1 py-2.5 rounded-xl bg-slate-100 font-bold text-xs text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
								@click="closeInspect">
								Close
							</button>
							<button type="button" aria-label="edit"
								class="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
								@click="closeInspect(); editProduct(selectedProduct)">
								<SquarePen :size="14" aria-hidden="true" />
								Edit
							</button>
							<button type="button" aria-label="toogle"
								class="flex-1 py-2.5 rounded-xl text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
								:class="selectedProduct.isActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-green-500 hover:bg-green-600'"
								@click="toggleActive(selectedProduct.id)">
								{{ selectedProduct.isActive ? 'Freeze' : 'Open' }}
							</button>
						</div>
					</template>
				</div>
			</div>
			<!-- Pagination -->
			<div
				class="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100">
				<p class="text-xs text-slate-500">
					Showing {{ paginatedProducts.length ? (currentPage - 1) * pageSize + 1 : 0 }} –
					{{ Math.min(currentPage * pageSize, totalElements) }} of {{ totalElements }} products
				</p>
				<div class="flex items-center gap-2">
					<select aria-label="Products per page" v-model="pageSize"
						class="select select-bordered select-xs rounded-lg text-xs">
						<option :value="5">5 / page</option>
						<option :value="10">10 / page</option>
						<option :value="20">20 / page</option>
						<option :value="50">50 / page</option>
					</select>
					<div class="flex items-center gap-1">
						<button aria-label="previous page"
							class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
							:disabled="currentPage === 1" @click="goToPage(currentPage - 1)">
							<svg aria-hidden="true" class="w-4 h-4" fill="none" stroke="currentColor"
								viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
									d="M15 19l-7-7 7-7" />
							</svg>
						</button>
						<button aria-label="page" v-for="page in displayedPages" :key="page"
							@click="typeof page === 'number' && goToPage(page)" :disabled="typeof page !== 'number'"
							:class="[
								'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
								currentPage === page
									? 'bg-green-500 text-white'
									: typeof page === 'number'
										? 'text-slate-500 hover:bg-slate-100 cursor-pointer'
										: 'text-slate-400 cursor-default'
							]">{{ page }}</button>
						<button aria-label="next page"
							class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
							:disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">
							<svg aria-hidden="true" class="w-4 h-4" fill="none" stroke="currentColor"
								viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
									d="M9 5l7 7-7 7" />
							</svg>
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>
