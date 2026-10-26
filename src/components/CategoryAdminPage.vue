<template>
  <div class="p-4 animate-fade-in animation-delay-1700">

    <!-- Header -->
    <div class="mb-6 flex flex-col-1 sm:flex-row gap-2 justify-between items-start sm:items-center">
      <h1 class="font-semibold text-xl text-base-content">All Category</h1>
      <button aria-label="modelForm"
        class="btn bg-[#14A44D] text-white btn-sm gap-2 hover:bg-[#14A44D]/90 cursor-pointer" @click="ModelForm">
        <Plus :size="16" /> Add Category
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
            <p class="text-sm font-medium text-base-content">Category information</p>
            <p class="text-xs text-base-content/50">Fill in all required fields</p>
          </div>
        </div>
        <form @submit.prevent="handleSubmit" novalidate>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5">

            <!-- Supplier Name -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">Category name <span
                    class="text-error">*</span></span></label>
              <input aria-label="Category Name" v-model="form.name" type="text" placeholder="e.g. John Smith"
                class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
                :class="{ 'input-error': errors.name }" />
              <label v-if="errors.name" class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.name }}</span>
              </label>
            </div>

            <!-- Supplier Phone -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">Slug <span
                    class="text-error">*</span></span></label>
              <input aria-label="Category Slug" v-model="form.slug" type="text" placeholder="012 345 678"
                class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
                :class="{ 'input-error': errors.slug }" />
              <label v-if="errors.slug" class="label pt-1">
                <span class="label-text-alt text-error">{{ errors.slug }}</span>
              </label>
            </div>

            <!-- Supplier Gender -->
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-sm font-medium">description <span
                    class="text-error">*</span></span></label>
              <input aria-label="Category Description" v-model="form.description" type="text" placeholder="012 345 678"
                class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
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
            <button type="button" aria-label="save" aria-describedby="save-button" @click="handleSubmit()"
              class="btn bg-[#14A44D] text-white btn-sm gap-2 hover:bg-[#14A44D]/90 cursor-pointer">
              <CloudUpload :size="14" /> Save Category
            </button>
          </div>
        </form>
      </div>
    </div>

    <div class="grid grid-cols-3 gap-2 sm:gap-4 pt-3 sm:pt-5" :class="{ hidden: isActiveForm }">
      <StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
    </div>
    <div class="hidden sm:block overflow-x-auto pt-5" v-show="!isActiveForm">
      <table class="table">
        <thead>
          <tr>
            <th>No</th>
            <th>Category</th>
            <th>Category slug</th>
            <th>Category description</th>
            <th>Status</th>
            <th>Created At</th>
            <th>Updated At</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <SkealatonTable v-if="isLoading" :rows="5" />
          <tr v-else-if="retrievedCategory?.data.length === 0">
            <td colspan=" 8 " class="text-center py-8 text-base-content/50">
              No data available
            </td>
          </tr>
          <tr v-else v-for="(category, index) in retrievedCategory?.data" :key="category.id">
            <td>{{ index + 1 }}</td>
            <td>{{ category.name }}</td>
            <td>{{ category.slug }}</td>
            <td>{{ category.description }}</td>
            <td>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                :class="{ 'bg-green-100 text-green-800': category.isActive, 'bg-red-100 text-red-800': !category.isActive }">
                {{ category.isActive ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td>{{ category.createdAt }}</td>
            <td>{{ category.updatedAt }}</td>
            <td>
              <div class="flex items-center gap-2 mt-2">
                <button
                  class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Edit" title="កែប្រែ">
                  <SquarePen :size="13" />
                </button>
                <button
                  class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                  title="លុប">
                  <Trash :size="13" />
                </button>
                <input aria-label="Toggle Active" type="checkbox" :checked="!category.isActive" @change="toggleActive(category.id, $event)"
                  class="toggle toggle-primary" />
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
        <div v-for="(item, index) in retrievedCategory?.data" :key="item.id" class=" bg-white rounded shadow p-2 border
        border-gray-200 text-xs">
          <div class="flex flex-col h-full">
            <div class="space-y-0.5 grow">
              <div class="truncate font-medium first-letter:uppercase">
                {{ item.name }} </div>
              <div class="text-gray-500 first-letter:uppercase">
                {{ item.slug }}</div>
              <div class="text-gray-500">{{ item.description }}</div>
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
              <button
                class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
                title="កែប្រែ">
                <SquarePen :size="13" />
              </button>
              <button
                class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                title="លុប">
                <Trash :size="13" />
              </button>
              <input aria-label="Toggle Active" type="checkbox" :checked="!item.isActive" @change="toggleActive(item.id, $event)"
                class="toggle toggle-primary" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { Plus, CloudUpload, SquarePen, Trash, Info, CircleDollarSign, DollarSign, Users } from 'lucide-vue-next'
import type { CategoryRequest } from '../types/category.ts';
import type { FormErrors } from '../types/category.ts';
import { create } from '../services/categoryService.ts';
import * as categoryService from '../services/categoryService.ts'
import Swal from 'sweetalert2';
import type { SingleResponse } from '../types/auth.ts';
import type { CategoryResponse } from '../types/category.ts';
import StatCard from './ThreeStatCard.vue'
import type { StatCard as StatCardType } from '../types'
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue';
import SkealatonTable from '../utils/SkealatonTable.vue';

const isActiveForm = ref(false);
const retrievedCategory = ref<SingleResponse<CategoryResponse[]> | null>(null);
const isLoading = ref(false)
const stats = ref<StatCardType[]>([
  {
    label: 'Total Category',
    value: 0,
    prefix: DollarSign,
    change: 15,
    icon: CircleDollarSign,
    trend: 'up'
  },
  {
    label: 'Total NotUse',
    value: 0,
    prefix: DollarSign,
    change: 12,
    icon: CircleDollarSign,
    trend: 'up'
  },
  {
    label: 'Total Daily',
    value: 0,
    change: -10,
    icon: Users,
    trend: 'down'
  }
])

const form = reactive<CategoryRequest>({
  name: '',
  slug: '',
  description: ''
})

const errors = reactive<FormErrors>({
  name: '',
  slug: '',
  description: '',
})
const loadCategories = async () => {
  const res = await categoryService.getAllCategory();

  if (res?.data) {
    retrievedCategory.value = res;

    const total = res.data.length;
    const active = res.data.filter(item => item.isActive).length;
    const inactive = res.data.filter(item => !item.isActive).length;

    stats.value[0].value = total;
    stats.value[1].value = inactive;
    stats.value[2].value = active;
  }
}

const toggleActive = async (id: string, event: Event) => {
  const checkbox = event.target as HTMLInputElement
  checkbox.disabled = true
  try {
    const res = await categoryService.updateCategoryStatus(id)
    if (retrievedCategory.value?.data) {
      retrievedCategory.value.data = retrievedCategory.value.data.map(c =>
        c.id === id ? { ...c, isActive: !c.isActive } : c
      )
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
    console.error('Failed to update category status:', error)
    checkbox.checked = !checkbox.checked
  } finally {
    checkbox.disabled = false
  }
}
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

const handleSubmit = async () => {
  if (!validate()) return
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
    await categoryService.getCategory();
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

  }
  resetForm()
}

onMounted(async () => {
  isLoading.value = true;
  try {
    await loadCategories();
  } catch (error) {
    console.error(error);
  } finally {
    setTimeout(() => {
      isLoading.value = false
    }, 1000)
  }
});
function resetForm() {
  Object.assign(form, {
    supplierName: '', supplierEmail: '', supplierPhone: '',
    supplierAddress: '', supplierCity: '', supplierState: '',
    supplierZip: '', supplierCountry: '', supplierStatus: 'active',
  })
  Object.assign(errors, { supplierName: '', supplierEmail: '', supplierPhone: '' })
}
</script>