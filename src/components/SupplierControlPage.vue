<template>
  <div class="p-4 animate-fade-in animation-delay-1700">

    <!-- Header -->
    <div class="mb-6 flex flex-col-1 sm:flex-row gap-2 justify-between items-start sm:items-center">
      <h1 class="font-semibold text-xl text-base-content">All Suppliers</h1>
      <button aira-label="add supplier" class="btn bg-color text-white btn-sm gap-2 hover:bg-green-500/90"
        @click="ModelForm">
        <Plus aria-hidden="true" :size="16" /> Add Supplier
      </button>
    </div>

    <!-- Analysis Stat Cards -->
    <AnalysisStatCards :items="analysisStats" class="mb-6" />

    <!-- Form Card -->
    <div class="card bg-base-100 border border-base-200 shadow-sm" :class="{ hidden: !isActiveForm }">
      <div class="card-body p-6">

        <div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
          <div class="w-8 h-8 rounded-lg bg-green-500 text-green-500 flex items-center justify-center">
            <Info aria-hidden="true" :size="16" />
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
              <label class="label pb-1"><span class="label-text text-sm font-medium">Supplier name <span
                    class="text-error">*</span></span></label>
              <input aria-label="Supplier Name" v-model="form.supplierName" type="text" placeholder="e.g. John Smith"
                class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
                :class="{ 'input-error': errors.supplierName }" />
              <label v-if="errors.supplierName" class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.supplierName }}</span>
              </label>
            </div>
            <!-- Supplier Phone -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">Phone number <span
                    class="text-error">*</span></span></label>
              <input aria-label="Supplier Phone Number" v-model="form.supplierPhoneNumber" type="tel"
                placeholder="012 345 678" class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
                :class="{ 'input-error': errors.supplierPhone }" />
              <label v-if="errors.supplierPhone" class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.supplierPhone }}</span>
              </label>
            </div>

            <!-- Supplier Gender -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">Gender <span
                    class="text-error">*</span></span></label>
              <select aria-label="Supplier gender" v-model="form.supplierGender"
                class="select select-bordered select-sm focus:select-success w-full rounded-2xl"
                :class="{ 'select-error': errors.supplierGender }">
                <option value="" disabled selected>Select gender</option>
                <option :value="0">Male</option>
                <option :value="1">Female</option>
              </select>
              <label v-if="errors.supplierGender" class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.supplierGender }}</span>
              </label>
            </div>
          </div>
          <!-- Actions -->
          <div class="flex justify-end gap-2 mt-8 pt-4 border-t border-base-200">
            <button aria-label="Cancel" type="button" class="btn btn-ghost btn-sm text-base-content/60"
              @click="resetForm">
              Cancel
            </button>
            <button aria-label="Save Supplier" type="submit" class="btn bg-green-500 text-white btn-sm gap-2">
              <CloudUpload aria-hidden="true" :size="14" /> Save supplier
            </button>
          </div>
        </form>

      </div>
    </div>

    <div class="hidden sm:block overflow-x-auto bg-white">
      <table class="table">
        <thead>
          <tr>
            <th>No</th>
            <th>Supplier name</th>
            <th>Supplier Gender</th>
            <th>Supplier Phone</th>
            <th>Status</th>
            <th>Created At</th>
            <th>Updated At</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <SkealatonTable v-if="isLoading" :rows="5" />
          <tr v-else-if="retrievedSupplier?.data.length === 0">
            <td colspan="8" class="text-center py-8 text-base-content/50">
              No data available
            </td>
          </tr>
          <tr v-else v-for="(supplier, index) in retrievedSupplier?.data" :key="supplier.id">
            <th>{{ index + 1 }}</th>
            <td>{{ supplier.supplierName }}</td>
            <td>{{ supplier.supplierGender === 1 ? 'Female' : 'Male' }}</td>
            <td>{{ supplier.supplierPhoneNumber }}</td>
            <td><span class="badge badge-sm rounded-full px-3 py-2 text-xs font-semibold border-0 text-white"
                :class="[supplier.isActive ? 'bg-green-500' : 'badge-error']">{{ supplier.isActive ? 'Active' :
                  'Inactive' }}</span>
            </td>
            <td>{{ supplier.createdAt }}</td>
            <td>{{ supplier.updatedAt }}</td>
            <td>
              <div class="flex items-center gap-2 mt-2">
                <button aria-label="Edit" type="button"
                  class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                  title="កែប្រែ">
                  <SquarePen aria-hidden="true" :size="13" />
                </button>
                <button aria-label="Delete" type="button"
                  class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                  title="លុប">
                  <Trash aria-hidden="true" :size="13" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- mobile responsive -->
    <div class="sm:hidden p-1 mt-5">
      <div v-if="isLoading" class="col-span-2">
        <AnimatedLoadingSkeleton />
      </div>
      <div v-else class="grid grid-cols-2 gap-2">
        <div v-for="(supplier, index) in retrievedSupplier?.data" :key="supplier.id"
          class="bg-white rounded p-2 border border-gray-200 text-xs">
          <div class="flex flex-col h-full">
            <div class="space-y-0.5 grow">
              <div class="truncate font-medium first-letter:uppercase">
                {{ supplier.supplierName }}</div>
              <div class="text-gray-500 first-letter:uppercase">
                {{ supplier.supplierPhoneNumber }}</div>
              <div class="text-gray-500">{{ supplier.supplierGender == 1 ? "MALE" : "FEMALE" }}</div>
              <div class="truncate text-gray-500">
                <span class="badge badge-sm rounded-full px-3 py-2 text-xs font-semibold border-0 text-white"
                  :class="[supplier.isActive ? 'badge-success' : 'badge-error']">{{ supplier.isActive ? 'Active'
                    : 'Inactive' }}</span>
              </div>
              <div class="truncate font-medium first-letter:uppercase">
                {{ supplier.createdAt }}</div>
              <div class="truncate font-medium first-letter:uppercase">
                {{ supplier.updatedAt }}</div>
            </div>
            <div class="flex items-center gap-2 mt-2">
              <button aria-label="Edit" type="button"
                class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                title="កែប្រែ">
                <SquarePen aria-hidden="true" :size="13" />
              </button>
              <button aria-label="Delete" type="button"
                class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                title="លុប">
                <Trash aria-hidden="true" :size="13" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info, Users, CircleCheck, Ban, CalendarPlus } from 'lucide-vue-next'
import type { SupplierRequest, SupplierReponse, FormErrors } from '../types/Supplier'
import type { AnalysisStatItem } from '../types/ui'
import * as supplierService from '../services/supplierService'
import type { SingleResponse } from '../types/auth'
import Swal from 'sweetalert2'
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue'
import SkealatonTable from '../utils/SkealatonTable.vue'
import AnalysisStatCards from './AnalysisStatCards.vue'

const isActiveForm = ref(false)
const isLoading = ref(false)

const form = reactive<SupplierRequest>({
  supplierName: '',
  supplierGender: 1,
  supplierPhoneNumber: '',
})

const errors = reactive<FormErrors>({
  supplierName: '',
  supplierGender: '',
  supplierPhone: '',
})

const retrievedSupplier = ref<SingleResponse<SupplierReponse[]> | null>(null)

const analysisStats = computed<AnalysisStatItem[]>(() => {
  const list = retrievedSupplier.value?.data ?? []
  const now = new Date()
  const active = list.filter((s) => s.isActive).length
  const inactive = list.length - active
  const thisMonth = list.filter((s) => {
    const d = new Date(s.createdAt)
    return !Number.isNaN(d.getTime()) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  }).length
  return [
    { id: 'total', label: 'Suppliers', value: list.length, subtitle: 'Recorded suppliers', icon: Users, tone: 'primary' },
    { id: 'active', label: 'Active', value: active, subtitle: 'Ready for orders', subtitleTone: 'success', icon: CircleCheck, tone: 'success' },
    { id: 'inactive', label: 'Inactive', value: inactive, subtitle: 'Disabled suppliers', icon: Ban, tone: 'warning' },
    { id: 'recent', label: 'This month', value: thisMonth, subtitle: 'Recently added', icon: CalendarPlus, tone: 'info' },
  ]
})

onMounted(async () => {
  isLoading.value = true
  try {
    retrievedSupplier.value = await supplierService.retrievedData()
  } catch (error) {
    console.error(error)
  } finally {
    setTimeout(() => {
      isLoading.value = false
    }, 1000)
  }
})

function ModelForm() {
  isActiveForm.value = !isActiveForm.value
}

function validate(): boolean {
  let valid = true

  if (!form.supplierName.trim()) {
    errors.supplierName = 'Name is required.'
    valid = false
  } else {
    errors.supplierName = ''
  }

  if (form.supplierGender === 0 || form.supplierGender === 1) {
    errors.supplierGender = ''
  } else {
    errors.supplierGender = 'Valid gender is required.'
    valid = false
  }

  if (!form.supplierPhoneNumber.trim() || !/^\d{6,10}$/.test(form.supplierPhoneNumber.replace(/\s/g, ''))) {
    errors.supplierPhone = 'Valid phone number is required.'
    valid = false
  } else {
    errors.supplierPhone = ''
  }

  return valid
}

async function handleSubmit() {
  if (!validate()) return
  try {
    const result = await supplierService.createSupplier(form)
    Swal.fire({
      icon: 'success',
      title: result.message,
      showConfirmButton: true,
      timer: 1500,
    })
    retrievedSupplier.value = await supplierService.retrievedData()
    resetForm()
  } catch (error: any) {
    const message = error?.message || 'Something went wrong. Please try again.'
    Swal.fire({
      icon: 'error',
      title: message,
      showConfirmButton: true,
      timer: 1500,
    })
  } finally {
    setTimeout(() => {
      isLoading.value = false
    }, 1000)
  }
}

function resetForm() {
  // Fixed to match the actual SupplierRequest shape — the previous
  // version reset fields (supplierEmail, supplierAddress, etc.) that
  // don't exist on this form, while leaving supplierPhoneNumber unset.
  Object.assign(form, {
    supplierName: '',
    supplierGender: 1,
    supplierPhoneNumber: '',
  })
  Object.assign(errors, {
    supplierName: '',
    supplierGender: '',
    supplierPhone: '',
  })
}
</script>