<template>
	<div class="p-2 animate-fade-in animation-delay-1700">

		<!-- Header -->
		<div class="mb-6 flex flex-col-1 sm:flex-row gap-2 justify-between items-start sm:items-center">
			<h1 class="font-semibold text-xl text-base-content">All Suppliers</h1>
			<button class="btn bg-[#14A44D] hover:bg-[#14A44D]/80 transition-colors btn-sm gap-2​ text-base text-white"
				@click=" ModelForm ">
				<Plus :size=" 16 " /> បង្កើតការនាំចូលទំនិញ
			</button>
		</div>

		<!-- Form Card -->
		<div class="card bg-base-100 border border-base-200 shadow-sm" :class=" { hidden: !isActiveForm } ">
			<div class="card-body p-6">

				<div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
					<div class="w-8 h-8 rounded-lg bg-[#14A44D]/10 text-[#14A44D] flex items-center justify-center">
						<Info :size=" 16 " />
					</div>
					<div>
						<p class="text-base font-medium text-base-content">ព័ត៍មានការនាំចូលទំនិញ</p>
						<p class="text-base text-base-content/50">សូមបំពេញព័ត៍មានឲ្យបានត្រឺមត្រូវ</p>
					</div>
				</div>

				<form @submit.prevent=" handleSubmit " novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-x-4 gap-y-5">

						<!-- Product Name -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">ឈ្មោះទំនិញ<span
										class="text-error">*</span></span></label>
							<select v-model=" form.productId "
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class=" { 'select-error': errors.productId } ">
								<option value="" disabled selected>Select Product</option>
								<option v-for=" ( item, index ) in productResponse " :key=" index " :value=" item.id ">
									{{ item.name
									}}
								</option>
							</select>
							<label v-if=" errors.productId " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.productId }}</span>
							</label>
						</div>
						<!-- Supplier Phone -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">អ្នកផ្គត់ផ្គង់ទំនិញ
									<span class="text-error">*</span></span></label>
							<select v-model=" form.supplierId "
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class=" { 'select-error': errors.supplierId } ">
								<option value="" disabled selected>Select gender</option>
								<option v-for=" supplier in supplierResponse?.data " :value=" supplier.id ">{{
									supplier.supplierName
								}}</option>
							</select>
							<label v-if=" errors.supplierId " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.supplierId }}</span>
							</label>
						</div>

						<!-- Supplier Gender -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Import Price <span
										class="text-error">*</span></span></label>
							<input v-model=" form.importPrice " type="text" placeholder="012 345 678"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class=" { 'input-error': errors.importPrice } " />
							<label v-if=" errors.importPrice " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.importPrice }}</span>
							</label>
						</div>

						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">stockQuanity <span
										class="text-error">*</span></span></label>
							<input v-model=" form.stockQuantity " type="text" placeholder="012 345 678"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class=" { 'input-error': errors.stockQunatity } " />
							<label v-if=" errors.stockQunatity " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.stockQunatity }}</span>
							</label>
						</div>
					</div>

					<!-- Actions -->
					<div class="flex justify-end gap-2 mt-8 pt-4 border-t border-base-200">
						<button type="button" class="btn btn-ghost btn-sm text-base-content/60" @click=" resetForm ">
							Cancel
						</button>
						<button type="button" @click="handleSubmit()"
							class="btn bg-[#14A44D] hover:bg-[#14A44D]/80 transition-colors btn-sm gap-2 text-white">
							<CloudUpload :size=" 14 " /> Save Brand
						</button>
					</div>
				</form>

			</div>
		</div>

		<div class="hidden sm:block overflow-x-auto">
			<table class="table">
				<!-- head -->
				<thead>
					<tr>
						<th>No</th>
						<th>Brand name</th>
						<th>Supplier Gender</th>
						<th>Supplier Name</th>
						<th>Supplier PhoneNumber</th>
						<th>Product Name</th>
						<th>Status</th>
						<th>Created At</th>
						<th>Updated At</th>
						<th>Action</th>
					</tr>
				</thead>
				<tbody>
					<tr v-if=" isLoading ">
						<td colspan="6">
							<CoreSpinLoader />
						</td>
					</tr>
					<tr v-else-if=" data.length === 0 ">
						<td colspan="6" class="text-center py-8 text-base-content/50">
							No data available
						</td>
					</tr>
					<!-- row 1 -->
					<tr v-else v-for=" ( item, index ) in data " :key=" index ">
						<td>{{ index + 1 }}</td>
						<td>{{ item.productName }}</td>
						<td>{{ item.supplierGender == 0 ? "FEMALE" : "MALE" }}</td>
						<td>{{ item.supplierName }}</td>
						<td>{{ item.supplierPhoneNumber }}</td>
						<td>{{ item.productName }}</td>
						<td>
							<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
								:class=" { 'bg-green-100 text-green-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive } ">
								{{ item.isActive ? 'Active' : 'Inactive' }}
							</span>
						</td>
						<td>{{ item.createdAt }}</td>
						<td>{{ item.updatedAt }}</td>
						<td>
							<div class="flex items-center gap-2 mt-2">

								<button
									class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
									title="កែប្រែ">
									<SquarePen :size=" 13 " />
								</button>
								<button
									class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
									title="លុប">
									<Trash :size=" 13 " />
								</button>
								<input type="checkbox" @change=" toggleActive( item.id )" :checked=" !item.isActive "
									class="toggle toggle-primary" />
							</div>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<!-- mobile responsive -->
		<div class="sm:hidden p-1 mt-5">
			<div class="grid grid-cols-2 gap-2">
				<div v-for=" ( item, index ) in data " :key=" index " class=" bg-white rounded shadow p-2 border
        border-gray-200 text-xs">
					<div class="flex flex-col h-full">
						<div class="space-y-0.5 grow">
							<div class="truncate font-medium first-letter:uppercase">
								{{ item.productName }} </div>
							<div class="text-gray-500 first-letter:uppercase">
								{{ item.supplierGender }}</div>
							<div class="text-gray-500">{{ item.supplierName }}</div>
							<div class="truncate text-gray-500">
								<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
									:class=" { 'bg-green-100 text-green-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive } ">
									{{ item.isActive ? 'Active' : 'Inactive' }}
								</span>
							</div>
							<div class="text-gray-500">{{ item.createdAt }}</div>
							<div class="text-gray-500">{{ item.updatedAt }}</div>
						</div>
						<div class="flex items-center gap-2 mt-2">
							<button
								class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
								title="កែប្រែ">
								<SquarePen :size=" 13 " />
							</button>
							<button
								class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
								title="លុប">
								<Trash :size=" 13 " />
							</button>
							<input type="checkbox" class="toggle toggle-primary" />
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info, Eye } from 'lucide-vue-next'
import type { ImportProductRequest, ImportProductResponse, FormImportProductErrors } from '@/types/importProduct.ts';
import { create, deletedImportProduct, getImportProduct, updateImportProduct } from '../services/importProductService.ts';
import type { ProductResponse } from '@/types/Product.ts';
import Swal from 'sweetalert2';
import CoreSpinLoader from "../utils/CoreSpinLoader.vue"
import * as SupplierService from '../services/supplierService.ts'
import type { SingleResponse } from '@/types/auth.ts';
import type { SupplierReponse } from '@/types/Supplier.ts';
import { retrievedProduct } from '../services/productService.ts';
const isActiveForm = ref( false );
const data = reactive<ImportProductResponse[]>( [] )
const isLoading = ref( false )
const productResponse = ref<ProductResponse[]>( [] );
const supplierResponse = ref<SingleResponse<SupplierReponse[]> | null>( null );
const form = reactive<ImportProductRequest>( {
	supplierId: '',
	productId: '',
	importPrice: 0,
	stockQuantity: 0
} )

const errors = reactive<FormImportProductErrors>( {
	supplierId: '',
	productId: '',
	stockQunatity: 0,
	importPrice: 0
} )

onMounted( async () =>
{
	try
	{
		supplierResponse.value = await SupplierService.retrievedData();
	} catch ( error )
	{

	}
} )

const toggleActive = async ( id: string ) =>
{
	try
	{
		const res = await deletedImportProduct( id )
		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "success",
			title: res.message,
			timer: 3000,
			showConfirmButton: false,
		} )
		await getAllImportProduct()

	} catch ( error: any )
	{
		console.error( error );
		Swal.mixin( {
			toast: true,
			position: "top-end",
			showConfirmButton: false,
			timer: 3000,
			timerProgressBar: true,
			didOpen: ( toast ) =>
			{
				toast.onmouseenter = Swal.stopTimer;
				toast.onmouseleave = Swal.resumeTimer;
			}

		} ).fire( {

			icon: "error",
			title: error.message
		} );
	}
}

function ModelForm ()
{
	isActiveForm.value = !isActiveForm.value;
}

function validate (): boolean
{
	let valid = true
	if ( !form.supplierId.trim() )
	{
		errors.supplierId = 'supplier is required.'
		valid = false
	} else
	{
		errors.supplierId = ''
	}
	if ( !form.productId.trim() )
	{
		errors.productId = 'Product is required.'
		valid = false
	} else
	{
		errors.productId = ''
	}
	if ( !form.stockQuantity.valueOf() || form.stockQuantity < 0 )
	{
		errors.stockQunatity = 0
		valid = false
	} else
	{
		errors.stockQunatity = 0
	}
	if ( !form.importPrice.valueOf() || form.stockQuantity < 0 )
	{
		errors.importPrice = 0
		valid = false
	} else
	{
		errors.importPrice = 0
	}
	return valid
}

const handleSubmit = async () =>
{
	if ( !validate() ) return
	try
	{
		const data = await create( form )
		Swal.mixin( {
			toast: true,
			position: "top-end",
			showConfirmButton: false,
			timer: 3000,
			timerProgressBar: true,
			didOpen: ( toast ) =>
			{
				toast.onmouseenter = Swal.stopTimer;
				toast.onmouseleave = Swal.resumeTimer;
			}

		} ).fire( {

			icon: "success",

			title: data.message
		} );
		await getAllImportProduct();
		resetForm();
	} catch ( error: any )
	{
		Swal.mixin( {
			toast: true,
			position: "top-end",
			showConfirmButton: false,
			timer: 3000,
			timerProgressBar: true,
			didOpen: ( toast ) =>
			{
				toast.onmouseenter = Swal.stopTimer;
				toast.onmouseleave = Swal.resumeTimer;
			}

		} ).fire( {

			icon: "error",

			title: error.message
		} );

	}
	resetForm()
}
const getAllImportProduct = async () =>
{
	isLoading.value = true
	try
	{
		const response: any = await getImportProduct()
		data.splice( 0, data.length, ...response.content ) // handle paginated response
	} finally
	{
		setTimeout( () =>
		{
			isLoading.value = false
		}, 1000 )
	}
}
getAllImportProduct()

const getAllProduct = async () =>
{
	try
	{
		const response: any = await retrievedProduct( 0, 5 );
		productResponse.value.splice(
			0,
			productResponse.value.length,
			...response.content
		);
	} catch ( ErrorResponse: any )
	{
		console.error( ErrorResponse.message )
	}
}
getAllProduct();
function resetForm ()
{
	Object.assign( form, {
		supplierName: '', supplierEmail: '', supplierPhone: '',
		supplierAddress: '', supplierCity: '', supplierState: '',
		supplierZip: '', supplierCountry: '', supplierStatus: 'active',
	} )
	Object.assign( errors, { supplierName: '', supplierEmail: '', supplierPhone: '' } )
}
</script>