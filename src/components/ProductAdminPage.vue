<template>
	<div class="p-4 animate-fade-in animation-delay-1700">

		<!-- Header -->
		<div class="mb-6 flex flex-col-1 sm:flex-row gap-2 justify-between items-start sm:items-center">
			<h1 class="text-xl text-base-content">All Products</h1>
			<button class="btn bg-[#14A44D] text-white btn-sm gap-2 hover:bg-[#14A44D]/90 cursor-pointer"
				@click=" ModelForm ">
				<Plus :size=" 16 " /> Add Products
			</button>
		</div>

		<!-- Form Card -->
		<div class="card bg-base-100 border border-base-200 shadow-sm">
			<div class="card-body p-6" :class=" { hidden: !isActiveForm } ">

				<div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
					<div class="w-8 h-8 rounded-lg bg-[#14A44D]/10 text-[#14A44D] flex items-center justify-center">
						<Info :size=" 16 " />
					</div>
					<div>
						<p class="text-sm font-medium text-base-content">Product information</p>
						<p class="text-xs text-base-content/50">Fill in all required fields</p>
					</div>
				</div>

				<form @submit.prevent=" handleSubmit " novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5">

						<!-- Product Name -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Product name <span
										class="text-error">*</span></span></label>
							<input v-model=" form.name " type="text" placeholder="e.g. John Smith"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class=" { 'input-error': errors.name } " />
							<label v-if=" errors.name " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.name }}</span>
							</label>
						</div>

						<!-- brand -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Brand <span
										class="text-error">*</span></span></label>
							<select v-model=" form.brandId "
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class=" { 'select-error': errors.brandId } ">
								<option value="" disabled selected>Select gender</option>
								<option value=0>Male</option>
								<option value=1>Female</option>
							</select>
							<label v-if=" errors.brandId " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.brandId }}</span>
							</label>
						</div>


						<!-- category -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">category <span
										class="text-error">*</span></span></label>
							<select v-model=" form.categoryId "
								class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
								:class=" { 'select-error': errors.categoryId } ">
								<option value="" disabled selected>Select gender</option>
								<option value=0>Male</option>
								<option value=1>Female</option>
							</select>
							<label v-if=" errors.categoryId " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.categoryId }}</span>
							</label>
						</div>

						<!-- Product description -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Supplier name <span
										class="text-error">*</span></span></label>
							<input v-model=" form.description " type="text" placeholder="e.g. John Smith"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class=" { 'input-error': errors.description } " />
							<label v-if=" errors.description " class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.description }}</span>
							</label>
						</div>
					</div>
					<!-- Product Colour -->
					<div class="form-control mt-4">
						<label class="label pb-1"><span class="label-text text-sm font-medium">Colour Products <span
									class="text-error">*</span></span></label>
						<input v-model=" form.colourIds " type="checkbox" class="checkbox"
							:class=" { 'input-error': errors.colourIds } " />
						<label v-if=" errors.colourIds " class="label pt-1">
							<span class="label-text-alt text-error">{{ errors.colourIds }}</span>
						</label>
					</div>
					<!-- Actions -->
					<div class="flex justify-end gap-2 mt-8 pt-4 border-t border-base-200">
						<button type="button" class="btn btn-ghost btn-sm text-base-content/60" @click=" resetForm ">
							Cancel
						</button>
						<button type="submit"
							class="btn bg-[#14A44D] text-white btn-sm gap-2 hover:bg-[#14A44D]/90 cursor-pointer">
							<CloudUpload :size=" 14 " /> Save supplier
						</button>
					</div>
				</form>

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
						<tr v-if=" isLoading ">
							<td colspan="6">
								<CoreSpinLoader />
							</td>
						</tr>
						<tr v-else-if=" productResponse.length === 0 ">
							<td colspan="6" class="text-center py-8 text-base-content/50">
								No data available
							</td>
						</tr>
						<!-- row 1 -->
						<tr v-else v-for=" ( item, index ) in productResponse " :key=" item.id ">
							<td>{{ index + 1 }}</td>
							<td>{{ item.name }}</td>
							<td>{{ item.thumbnail || "NA" }}</td>
							<td>{{ item.categoryName }}</td>
							<td>{{ item.brandName }}</td>
							<td>
								<span
									:class=" [ item.availableStock <= 10 ? 'text-red-500 font-semibold' : 'text-green-800' ] ">
									{{ item.availableStock <= 10 ? "ស្តុកតិចជាង" : "ស្តកច្រើនជាង" }}​ {{
										item.availableStock }}</span>
							</td>
							<td>{{ item.salePrice || "NA" }}</td>
							<td>{{ item.discountPrice || "NA" }}</td>
							<td>
								<span v-for=" colour in item.colourNames " class="text-sm text-green-800">
									​ {{ colour }}</span>
							</td>
							<td>{{ item.description }}</td>
							<td>
								<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
									:class=" { 'bg-green-100 text-green-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive } ">
									{{ item.isActive ? 'Active' : 'Inactive' }}
								</span>
							</td>
							<td class="text-sm">{{ item.createdDate || "NA" }}</td>
							<td>{{ item.updatedAt || "NA" }}</td>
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
									<input type="checkbox" :checked=" !item.isActive "
										@change="toggleActive( item.id, $event )" class="toggle toggle-primary" />
								</div>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<!-- mobile responsive -->
			<div class="sm:hidden p-0 mt-0 mb-2">
				<div class="grid grid-cols-2 gap-1">
					<div v-for=" product in productResponse " :key=" product.id " class="bg-white rounded shadow p-2">
						<div class="font-sm first-letter:uppercase mt-1">
							Productname :
							<span class="font-bold">{{ product.name }}</span>
						</div>
						<div class="text-gray-500 first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
							CategoryName :
							<span class="text-gray-900">{{ product.categoryName }}</span>
						</div>
						<div class="text-gray-500 first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
							description :
							<span class="text-gray-900 break-all">{{ product.description }}</span>
						</div>
						<div class="text-gray-500 first-letter:uppercase">
							<span
								:class=" [ product.availableStock <= 10 ? 'text-red-500 font-semibold' : 'text-green-600' ] ">
								{{ product.availableStock <= 10 ? "ស្តុកតិចជាង" : "ស្តកច្រើនជាង" }}​ {{
									product.availableStock }}</span>
						</div>
						<div class="text-gray-500 first-letter:uppercase">
							{{ product.salePrice }}</div>
						<div class="text-gray-500 first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
							Status :
							<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
								:class=" { 'bg-green-100 text-green-800': product.isActive, 'bg-red-100 text-red-800': !product.isActive } ">
								{{ product.isActive ? 'Active' : 'Inactive' }}
							</span>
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
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info } from 'lucide-vue-next'
import type { ProductRequest, ProductReponse } from '../types/Product';
import { getAllProduct, retrievedProduct, updateProductStatus } from '../services/productService';
import CoreSpinLoader from "../utils/CoreSpinLoader.vue"
import type { ErrorResponse } from '../types';
import Swal from 'sweetalert2';
const errormessage = ref<ErrorResponse | null>( null )
type productRequest = ProductRequest;
const isActiveForm = ref( false );
const productResponse = ref<ProductReponse[]>( [] );
const isLoading = ref( false )

interface FormErrors
{
	name: string
	brandId: string
	categoryId: string
	colourIds: String
	description: String
}

const form = reactive<productRequest>( {
	brandId: '',
	name: '',
	categoryId: '',
	colourIds: '',
	description: '',
} )

const errors = reactive<FormErrors>( {
	name: '',
	brandId: '',
	categoryId: '',
	colourIds: '',
	description: '',
} )

// const getData = async () =>
// {
// 	isLoading.value = true;
// 	try
// 	{
// 		const response = await retrievedProduct( 0, 5 );

// 		productResponse.value.splice(
// 			0,
// 			productResponse.value.length,
// 			...response.content
// 		);
// 		// console.log( productResponse )
// 	} catch ( error: any )
// 	{
// 		errormessage.value = error.message;
// 	} finally
// 	{
// 		setTimeout( () =>
// 		{
// 			isLoading.value = false
// 		}, 1000 )
// 	}
// };
const toggleActive = async ( id: string, event: Event ) =>
{
	const checkbox = event.target as HTMLInputElement
	checkbox.disabled = true
	try
	{
		const res = await updateProductStatus( id )
		productResponse.value = productResponse.value.map( c =>
			c.id === id ? { ...c, isActive: !c.isActive } : c
		)
		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "success",
			title: res.message,
			timer: 2000,
			showConfirmButton: false,
		} )
	} catch ( error: any )
	{
		console.error( 'Failed to update category status:', error )
		checkbox.checked = !checkbox.checked
	} finally
	{
		checkbox.disabled = false
	}
}
const getData = async () =>
{
	isLoading.value = true;
	try
	{
		const response = await getAllProduct();

		productResponse.value.splice(
			0,
			productResponse.value.length,
			...response.data
		);
		// console.log( productResponse )
	} catch ( error: any )
	{
		errormessage.value = error.message;
		console.log( error.message )
	} finally
	{
		setTimeout( () =>
		{
			isLoading.value = false
		}, 1000 )
	}
};


getData();

function ModelForm ()
{
	isActiveForm.value = !isActiveForm.value;
}

function validate (): boolean
{
	let valid = true
	if ( !form.name.trim() )
	{
		errors.name = 'Name Products is required.'
		valid = false
	} else
	{
		errors.name = ''
	}
	if ( !form.colourIds.trim() )
	{
		errors.colourIds = 'colour is required.'
		valid = false
	} else
	{
		errors.colourIds = ''
	}
	if ( !form.categoryId.trim() )
	{
		errors.brandId = 'Valid brand is required.'
		valid = false
	} else
	{
		errors.brandId = ''
	}
	if ( !form.categoryId.trim() )
	{
		errors.description = 'Valid description is required.'
		valid = false
	} else
	{
		errors.description = ''
	}
	if ( !form.categoryId.trim() )
	{
		errors.categoryId = 'Valid category number is required.'
		valid = false
	} else
	{
		errors.categoryId = ''
	}
	return valid
}

function handleSubmit ()
{
	if ( !validate() ) return
	console.log( 'Payload:', { ...form } )
	// TODO: await supplierService.create(form)
	resetForm()
}

function resetForm ()
{
	Object.assign( form, {
		name: '', brandId: '', colourIds: '',
		description: '', categoryId: ''
	} )
	Object.assign( errors, { name: '', brandId: '', colourIds: '', categoryId: '', description: '' } )
}
</script>