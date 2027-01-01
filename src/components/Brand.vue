<template>
	<div class="p-2 animate-fade-in animation-delay-1700">

		<!-- Header -->
		<div class="mb-6 flex flex-col-1 sm:flex-row gap-2 justify-between items-start sm:items-center">
			<h1 class="font-semibold text-[16px] text-base-content">All Brands</h1>
			<button type="button" aria-label="addBrand" @click="ModelForm"
				class="btn bg-color hover:bg-brand-green/80 transition-colors btn-sm gap-2 text-white">
				<Plus :size="16" aria-hidden="true" /> Add Brand
			</button>
		</div>

		<!-- Analysis Stat Cards -->
		<AnalysisStatCards :items="analysisStats" class="mb-6" />

		<!-- Form Card -->
		<div class="card bg-base-100 border border-base-200 shadow-sm" :class="{ hidden: !isActiveForm }">
			<div class="card-body p-6">
				<div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
					<div class="w-8 h-8 rounded-md bg-brand-green/10 text-green-500 flex items-center justify-center">
						<Info :size="16" aria-hidden="true" />
					</div>
					<div>
						<p class="text-sm font-medium text-base-content">Supplier information</p>
						<p class="text-xs text-base-content/50">Fill in all required fields</p>
					</div>
				</div>

				<form @submit.prevent="handleSubmit" novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5">

						<!-- Supplier Name -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Brand name <span
										class="text-error">*</span></span></label>
							<input aria-label="Brand Name" v-model="form.name" type="text" placeholder="e.g. John Smith"
								class="input input-bordered input-sm focus:input-success w-full rounded-md"
								:class="{ 'input-error': errors.name }" />
							<label v-if="errors.name" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.name }}</span>
							</label>
						</div>



						<!-- Supplier Phone -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Slug <span
										class="text-error">*</span></span></label>
							<input aria-label="Brand slug" v-model="form.slug" type="text" placeholder="012 345 678"
								class="input input-bordered input-sm focus:input-success w-full rounded-md"
								:class="{ 'input-error': errors.slug }" />
							<label v-if="errors.slug" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.slug }}</span>
							</label>
						</div>

						<!-- Supplier Gender -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">description <span
										class="text-error">*</span></span></label>
							<input aria-label="Brand description" v-model="form.description" type="text"
								placeholder="012 345 678"
								class="input input-bordered input-sm focus:input-success w-full rounded-md"
								:class="{ 'input-error': errors.description }" />
							<label v-if="errors.description" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.description }}</span>
							</label>
						</div>

					</div>

					<!-- Actions -->
					<div class="flex justify-end gap-2 mt-8 pt-4 border-t border-base-200">
						<button type="button" aria-label="cancel" aria-describedby="cancel-button"
							class="btn btn-ghost btn-sm text-base-content/60" @click="resetForm">
							Cancel
						</button>
						<button type="button" aria-label="save" aria-describedby="save-button" @click="handleSubmit"
							:disabled="isSubmitting"
							class="btn bg-color hover:bg-brand-green/80 transition-colors btn-sm gap-2 text-white disabled:opacity-60 disabled:cursor-not-allowed">
							<template v-if="!isSubmitting">
								<CloudUpload :size="14" aria-hidden="true" />
								Save Brand
							</template>

							<template v-else>
								<span class="loading loading-spinner loading-xs"></span>
								Saving...
							</template>
						</button>
					</div>
				</form>
			</div>
		</div>

		<div class="hidden sm:block overflow-x-auto bg-white">
			<table class="table">
				<!-- head -->
				<thead>
					<tr>
						<th>No</th>
						<th>Brand name</th>
						<th>Brand slug</th>
						<th>Brand description</th>
						<th>Status</th>
						<th>Created At</th>
						<th>Updated At</th>
						<th>Action</th>
					</tr>
				</thead>
				<tbody>
					<SkealatonMore v-if="isLoading" :rows="5" :columns="categoryColumns" />
					<tr v-else-if="data.length === 0">
						<td colspan="6" class="text-center py-8 text-base-content/50">
							No data available
						</td>
					</tr>
					<!-- row 1 -->
					<tr v-else v-for="(item, index) in data" :key="index">
						<td>{{ index + 1 }}</td>
						<td>{{ item.name }}</td>
						<td>{{ item.slug }}</td>
						<td>{{ item.description }}</td>
						<td>
							<span class="inline-flex items-center px-2.5 py-1 rounded-md text-base"
								:class="{ 'bg-green-200 text-slate-800': item.isActive, 'bg-red-300 text-red-600': !item.isActive }">
								{{ item.isActive ? 'Active' : 'Inactive' }}
							</span>
						</td>
						<td>{{ item.createdAt }}</td>
						<td>{{ item.updatedAt }}</td>
						<td>
							<div class="flex items-center gap-2 mt-2">
								<button type="button"
									class="bg-green-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-green-600 transition-colors flex items-center justify-center cursor-pointer"
									aria-label="View">
									<Eye :size="13" aria-hidden="true" />
								</button>
								<button type="button"
									class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
									aria-label="Edit" title="កែប្រែ">
									<SquarePen :size="13" aria-hidden="true" />
								</button>
								<button type="button"
									class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
									aria-label="Delete" title="លុប">
									<Trash :size="13" aria-hidden="true" />
								</button>
							</div>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<!-- mobile responsive -->
		<div class="sm:hidden p-1 mt-5">
			<div class="grid grid-cols-2 gap-2">
				<div v-for="(item, index) in data" :key="index"
					class=" bg-white rounded p-2 border border-gray-200 text-base">
					<div class="flex flex-col h-full">
						<div class="space-y-0.5 grow">
							<div class="truncate font-medium first-letter:uppercase">
								{{ item.name }} </div>
							<div class="text-gray-500 first-letter:uppercase">
								{{ item.slug }}</div>
							<div class="text-gray-500">{{ item.description }}</div>
							<div class="truncate text-gray-500">
								<span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-base"
									:class="{ 'bg-green-200 text-slate-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive }">
									{{ item.isActive ? 'Active' : 'Inactive' }}
								</span>
							</div>
							<div class="flex flex-1 items-center justify-between gap-4">
								<div class="text-gray-500">{{ item.createdAt }}</div>
								<div class="text-gray-500">{{ item.updatedAt }}</div>
							</div>
						</div>
						<div class="flex items-center gap-2 mt-2">
							<button type="button"
								class="bg-warning text-white px-2 py-1.5 rounded text-[16px] w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
								title="កែប្រែ" aria-label="Edit">
								<SquarePen :size="13" aria-hidden="true" />
							</button>
							<button type="button"
								class="bg-red-500 text-white px-2 py-1.5 rounded text-[16px] w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
								title="លុប" aria-label="Delete">
								<Trash :size="13" aria-hidden="true" />
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info, Eye, Tag, CircleCheck, Ban, CalendarPlus } from 'lucide-vue-next'
import type { BrandRequest, BrandResponse, FormErrors } from '../types/brand';
import type { AnalysisStatItem } from '../types/ui';
import { create, retrievedData } from '../services/brandService';
import Swal from 'sweetalert2';
import SkealatonMore from '../utils/SkealatonMore.vue';
import type { SkeletonColumn } from '../types/types.ts';
import AnalysisStatCards from './AnalysisStatCards.vue';
const isActiveForm = ref(false);
const data = reactive<BrandResponse[]>([])
const isLoading = ref(false)

const analysisStats = computed<AnalysisStatItem[]>(() => {
	const now = new Date()
	const active = data.filter((b) => b.isActive).length
	const inactive = data.length - active
	const thisMonth = data.filter((b) => {
		const d = new Date(b.createdAt)
		return !Number.isNaN(d.getTime()) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
	}).length
	return [
		{ id: 'total', label: 'Brands', value: data.length, subtitle: 'Recorded brands', icon: Tag, tone: 'primary' },
		{ id: 'active', label: 'Active', value: active, subtitle: 'Visible in catalog', subtitleTone: 'success', icon: CircleCheck, tone: 'success' },
		{ id: 'inactive', label: 'Inactive', value: inactive, subtitle: 'Hidden brands', icon: Ban, tone: 'warning' },
		{ id: 'recent', label: 'This month', value: thisMonth, subtitle: 'Recently added', icon: CalendarPlus, tone: 'info' },
	]
})


const form = reactive<BrandRequest>({
	name: '',
	slug: '',
	description: ''
})

const errors = reactive<FormErrors>({
	name: '',
	slug: '',
	description: '',
})


function ModelForm() {
	isActiveForm.value = !isActiveForm.value;
}

function validate(): boolean {
	let valid = true
	if (!form.name.trim()) {
		errors.name = 'Name is required.'
		valid = false
	} else {
		errors.name = ''
	}
	if (!form.slug.trim()) {
		errors.slug = 'slug is required.'
		valid = false
	} else {
		errors.slug = ''
	}
	if (!form.description.trim()) {
		errors.description = 'Valid description is required.'
		valid = false
	} else {
		errors.description = ''
	}
	return valid
}
const isSubmitting = ref(false)
const handleSubmit = async () => {
	if (!validate()) return
	if (isSubmitting.value) return

	isSubmitting.value = true
	try {
		const data = await create(form)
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

			icon: "success",

			title: data.message
		});
		await getAllBrand();
		resetForm();


	} catch (error: any) {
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

	} finally {
		isSubmitting.value = false
	}
	resetForm()
}

const getAllBrand = async () => {
	isLoading.value = true
	try {
		const response = await retrievedData() // Automatically fetches, decrypts, and parses JSON
		if (response?.data && Array.isArray(response.data)) {
			data.splice(0, data.length, ...response.data)
		}
	} catch (error) {
		console.error("Error loading brands:", error)
	} finally {
		setTimeout(() => {
			isLoading.value = false
		}, 1000)
	}
}

getAllBrand()
// const getAllBrand = async () => {
// 	isLoading.value = true
// 	try {
// 		const response = await retrievedData()
// 		data.splice(0, data.length, ...response.data)
// 	} finally {
// 		setTimeout(() => {
// 			isLoading.value = false
// 		}, 1000)
// 	}
// }
// getAllBrand()
function resetForm() {
	Object.assign(form, {
		supplierName: '', supplierEmail: '', supplierPhone: '',
		supplierAddress: '', supplierCity: '', supplierState: '',
		supplierZip: '', supplierCountry: '', supplierStatus: 'active',
	})
	Object.assign(errors, { supplierName: '', supplierEmail: '', supplierPhone: '' })
}

const categoryColumns: SkeletonColumn[] = [
	{ class: 'h-4 w-6' },          // No
	{ class: 'h-4 w-28' },         // name
	{ class: 'h-4 w-24' },         // slug
	{ class: 'h-4 w-40' },         // description
	{ type: 'badge' },             // status
	{ class: 'h-4 w-24' },         // createdAt
	{ class: 'h-4 w-24' },         // updatedAt
	{ type: 'actions', count: 3 }, // actions (view / edit / delete)
]
</script>
