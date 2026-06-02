<template>
  <div class="p-4 animate-fade-in animation-delay-1700">

    <!-- Header -->
    <div class="mb-6 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
      <h1 class="font-semibold text-xl text-base-content">All Suppliers</h1>
      <button class="btn btn-primary btn-sm gap-2" @click=" ModelForm ">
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

    <div class="card bg-base-100 border border-base-200 shadow-sm" :class=" { hidden: isActiveForm } ">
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
                <div class="flex items-center gap-2">
                  <button class="btn btn-warning btn-sm gap-2 text-white" title="កែប្រែ">
                    <SquarePen :size=" 14 " />
                  </button>
                  <button class="btn btn-error btn-sm gap-2 text-white" title="លុប">
                    <Trash :size=" 14 " />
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

        <div class="flex justify-between mt-1 space-x-1">
          <button type="button"
            class="bg-yellow-500 text-white px-1 py-0.5 rounded text-[10px] w-full flex items-center justify-center"
            aria-label="Edit">
            <SquarePen :size=" 16 " />
          </button>
          <button type="button"
            class="bg-red-500 text-white px-1 py-0.5 rounded text-[10px] w-full flex items-center justify-center"
            aria-label="Delete">
            <Trash :size=" 16 " />
          </button>
        </div>

      </div>


      <!-- Add More card unchanged -->
      <div
        class="border-2 border-dashed border-slate-200 rounded-[2.5rem] bg-slate-50/40 flex flex-col items-center justify-center p-12 text-center group cursor-pointer hover:bg-white hover:border-slate-300 transition-colors">
        <div class="bg-white p-5 rounded-2xl shadow-sm mb-4 group-hover:scale-110 transition-transform">
          <Plus :size=" 32 " class="text-slate-400" />
        </div>
        <h4 class="font-bold text-slate-600 text-sm">Add More</h4>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info } from 'lucide-vue-next'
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

function clearError ( field: keyof FormErrors )
{
  errors[ field ] = ''
}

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