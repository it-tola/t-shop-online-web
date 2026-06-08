<template>
  <div class="p-2 animate-fade-in animation-delay-1700">

    <!-- Header -->
    <div class="mb-6 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
      <h1 class="font-semibold text-xl text-base-content">All Suppliers</h1>
      <button class="btn btn-success btn-sm gap-2 text-white" @click=" ModelForm ">
        <Plus :size=" 16 " /> Add Supplier
      </button>
    </div>

    <!-- Form Card -->
    <div class="card bg-base-100 border border-base-200 shadow-sm" :class=" { hidden: !isActiveForm } ">
      <div class="card-body p-6">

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
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5">

            <!-- Supplier Name -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">Supplier name <span
                    class="text-error">*</span></span></label>
              <input v-model=" form.supplierName " type="text" placeholder="e.g. John Smith"
                class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
                :class=" { 'input-error': errors.supplierName } " />
              <label v-if=" errors.supplierName " class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.supplierName }}</span>
              </label>
            </div>



            <!-- Supplier Phone -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">Phone number <span
                    class="text-error">*</span></span></label>
              <input v-model=" form.supplierPhone " type="tel" placeholder="012 345 678"
                class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
                :class=" { 'input-error': errors.supplierPhone } " />
              <label v-if=" errors.supplierPhone " class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.supplierPhone }}</span>
              </label>
            </div>

            <!-- Supplier Gender -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">Gender <span
                    class="text-error">*</span></span></label>
              <select v-model=" form.supplierGender "
                class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
                :class=" { 'select-error': errors.supplierGender } ">
                <option value="" disabled selected>Select gender</option>
                <option value=0>Male</option>
                <option value=1>Female</option>
              </select>
              <label v-if=" errors.supplierGender " class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.supplierGender }}</span>
              </label>
            </div>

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
                <button type="button"
                  class="bg-success text-white px-2 py-1.5 rounded text-xs w-full hover:bg-success/80 transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="View">
                  <Eye :size=" 13 " />
                </button>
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

    <!-- mobile responsive -->
    <div class="sm:hidden p-1 mt-5">
      <div class="grid grid-cols-2 gap-2">
        <div class=" bg-white rounded shadow p-2 border
        border-gray-200 text-xs">
          <div class="flex flex-col h-full">
            <div class="space-y-0.5 grow">
              <div class="truncate font-medium first-letter:uppercase">
                Name </div>
              <div class="text-gray-500 first-letter:uppercase">
                Test</div>
              <div class="text-gray-500">Test</div>
              <div class="truncate text-gray-500">
                <!-- <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                :class=" statusClass( row.status ) ">
                <span class="w-1.5 h-1.5 rounded-full" :class=" statusDot( row.status ) "></span>
                {{ row.status }}
              </span> -->
              </div>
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
import { Plus, CloudUpload, SquarePen, Trash, Info, Eye } from 'lucide-vue-next'
import type { SupplierForm } from '../types/Supplier'

type supplierForm = SupplierForm;
const isActiveForm = ref( false );

interface FormErrors
{
  supplierName: string
  supplierGender: string
  supplierPhone: string
}

const form = reactive<supplierForm>( {
  supplierName: '',
  supplierGender: '',
  supplierPhone: '',
  supplierAddress: '',
  supplierCity: '',
  supplierState: '',
  supplierZip: '',
  supplierCountry: '',
  supplierStatus: 'active',
} )

const errors = reactive<FormErrors>( {
  supplierName: '',
  supplierGender: '',
  supplierPhone: '',
} )


function ModelForm ()
{
  isActiveForm.value = !isActiveForm.value;
}

function validate (): boolean
{
  let valid = true
  if ( !form.supplierName.trim() )
  {
    errors.supplierName = 'Name is required.'
    valid = false
  } else
  {
    errors.supplierName = ''
  }
  if ( !form.supplierGender.trim() )
  {
    errors.supplierGender = 'Valid gender is required.'
    valid = false
  } else
  {
    errors.supplierGender = ''
  }
  if ( !form.supplierPhone.trim() || !/^\d{6,15}$/.test( form.supplierPhone.replace( /\s/g, '' ) ) )
  {
    errors.supplierPhone = 'Valid phone number is required.'
    valid = false
  } else
  {
    errors.supplierPhone = ''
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
    supplierName: '', supplierEmail: '', supplierPhone: '',
    supplierAddress: '', supplierCity: '', supplierState: '',
    supplierZip: '', supplierCountry: '', supplierStatus: 'active',
  } )
  Object.assign( errors, { supplierName: '', supplierEmail: '', supplierPhone: '' } )
}
</script>