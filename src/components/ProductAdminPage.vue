<template>
	<div class="p-4 animate-fade-in animation-delay-1700">

		<!-- Header -->
		<div class="mb-6 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
			<h1 class="text-xl text-base-content">All Suppliers</h1>
			<button class="btn btn-success btn-sm gap-2 text-white" @click=" ModelForm ">
				<Plus :size=" 16 " /> Add Products
			</button>
		</div>

		<!-- Form Card -->
		<div class="card bg-base-100 border border-base-200 shadow-sm">
			<div class="card-body p-6" :class=" { hidden: !isActiveForm } ">

				<div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
					<div class="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
						<Info :size=" 16 " />
					</div>
					<div>
						<p class="text-sm font-medium text-base-content">Supplier information</p>
						<p class="text-xs text-base-content/50">Fill in all required fields</p>
					</div>
				</div>

				<form @submit.prevent=" handleSubmit " novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5">

						<!-- Product Name -->
						<div class="form-control">
							<label class="label pb-1"><span class="label-text text-sm font-medium">Supplier name <span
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
							<label class="label pb-1"><span class="label-text text-sm font-medium">ctegory <span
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
						<button type="submit" class="btn btn-primary btn-sm gap-2">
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
							<th>Supplier name</th>
							<th>Supplier Gender</th>
							<th>Supplier Phone</th>
							<th>Status</th>
							<th>Action</th>
						</tr>
					</thead>
					<tbody>
						<!-- row 1 -->
						<tr>
							<th>1</th>
							<td>Cy Ganderton</td>
							<td>Male</td>
							<td>012 345 678</td>
							<td>Active</td>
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
								</div>
							</td>
						</tr>
						<!-- row 2 -->
						<tr>
							<th>2</th>
							<td>Hart Hagerty</td>
						</tr>
						<!-- row 3 -->
						<tr>
							<th>3</th>
							<td>Brice Swyre</td>
							<td>Tax Accountant</td>
							<td>Red</td>
						</tr>
					</tbody>
				</table>
			</div>
		</div>

		<!-- mobile responsive -->
		<div class="sm:hidden p-0 mt-0 mb-2">
			<div class="grid grid-cols-2 gap-1">
				<div class="bg-white rounded shadow p-2">

					<div class="font-medium first-letter:uppercase mt-1">
						Supplier Name : <span class="font-bold">John Doe Supplies</span>
					</div>

					<div class="text-gray-500 first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
						<span>Gender :</span>
						<span class="text-gray-900">Male</span>
					</div>

					<div class="text-gray-500 first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
						<span>Phone :</span>
						<span class="text-gray-900 break-all">+1234567890</span>
					</div>

					<div class="text-gray-500 first-letter:uppercase flex flex-wrap gap-x-1 mt-1">
						<span>Status :</span>
						<span class="text-gray-900">Active</span>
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
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info } from 'lucide-vue-next'
import type { ProductRequest } from '../types/Product';

type productRequest = ProductRequest;
const isActiveForm = ref( false );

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