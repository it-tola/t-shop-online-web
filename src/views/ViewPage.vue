<script setup lang="ts">
import { ref } from "vue";
import HeaderPage from "../components/HeaderPage.vue";
// Define the Department interface
interface Department {
  id: number;
  name: string;
  description: string;
  thumbnail: string;
  status: 'ACTIVE' | 'INACTIVE';
}

// Reactive array of departments (mock data)
const getAllDepartment = ref<Department[]>([
  {
    id: 1,
    name: "Facial Care",
    description: "Cleansers, moisturizers, and serums for radiant skin.",
    thumbnail: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=400",
    status: 'ACTIVE'
  },
  {
    id: 2,
    name: "Body Care",
    description: "Lotions, washes, and scrubs for smooth body skin.",
    thumbnail: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=400",
    status: 'ACTIVE'
  },
  {
    id: 3,
    name: "Sun Protection",
    description: "Broad-spectrum SPF sunscreens and after-sun gels.",
    thumbnail: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=400",
    status: 'INACTIVE'
  },
  {
    id: 4,
    name: "Hair Care",
    description: "Nourishing shampoos, conditioners, and hair masks.",
    thumbnail: "https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&q=80&w=400",
    status: 'ACTIVE'
  }
]);

// Modal state
const isModalOpen = ref(false);
const isEditing = ref(false);
const editingId = ref<number | null>(null);

// Form state
const form = ref({
  name: '',
  description: '',
  thumbnail: '',
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE'
});

// Methods
const departmentModal = () => {
  isEditing.value = false;
  editingId.value = null;
  form.value = {
    name: '',
    description: '',
    thumbnail: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&q=80&w=400',
    status: 'ACTIVE'
  };
  isModalOpen.value = true;
};

const openUpdateModal = (dept: Department) => {
  isEditing.value = true;
  editingId.value = dept.id;
  form.value = {
    name: dept.name,
    description: dept.description,
    thumbnail: dept.thumbnail,
    status: dept.status
  };
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const saveDepartment = () => {
  if (isEditing.value && editingId.value !== null) {
    const index = getAllDepartment.value.findIndex(d => d.id === editingId.value);
    if (index !== -1) {
      getAllDepartment.value[index] = {
        id: editingId.value,
        name: form.value.name,
        description: form.value.description,
        thumbnail: form.value.thumbnail,
        status: form.value.status
      };
    }
  } else {
    const newId = getAllDepartment.value.length > 0 
      ? Math.max(...getAllDepartment.value.map(d => d.id)) + 1 
      : 1;
    getAllDepartment.value.push({
      id: newId,
      name: form.value.name,
      description: form.value.description,
      thumbnail: form.value.thumbnail,
      status: form.value.status
    });
  }
  closeModal();
};

const handleDeletedDepartment = (id: number) => {
  if (confirm("Are you sure you want to delete this department?")) {
    getAllDepartment.value = getAllDepartment.value.filter(d => d.id !== id);
  }
};
</script>

<template>
	<HeaderPage />
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-8">
    <div class="max-w-7xl mx-auto space-y-6">
      
      <!-- Admin Header -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 class="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Department Management
          </h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize and manage the categories for the Skin Care Store.
          </p>
        </div>
      </div>

      <!-- Desktop View -->
      <div class="hidden sm:block">
        <div class="grid grid-cols-4 gap-4">
          <div v-for="dept in getAllDepartment" :key="dept.id" class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm p-3 border border-slate-100 dark:border-slate-800 text-xs flex flex-col justify-between hover:shadow-md transition-all duration-200">
            <div class="flex flex-col h-full">
              <div class="w-full h-48 overflow-hidden rounded-xl flex-none">
                <img :src="dept.thumbnail" alt="image" class="w-full h-full object-cover" />
              </div>
              <div class="space-y-1 grow py-3">
                <div class="truncate font-semibold text-sm text-slate-800 dark:text-slate-200 first-letter:uppercase">
                  Department Name: {{ dept.name }}
                </div>
                <div class="text-slate-500 dark:text-slate-400 first-letter:uppercase text-xs line-clamp-2">
                  Description: <span class="text-slate-800 dark:text-slate-200">{{ dept.description }}</span>
                </div>
                <div class="truncate text-slate-500 dark:text-slate-400 pt-1" :title="dept.status">
                  <span class="px-2 py-0.5 rounded text-white text-[10px] font-bold"
                    :class="dept.status === 'INACTIVE' ? 'bg-red-500' : 'bg-green-500'">
                    {{ dept.status === 'INACTIVE' ? 'Inactive' : 'Active' }}
                  </span>
                </div>
              </div>

              <!-- Buttons (bottom) -->
              <div class="flex justify-between space-x-2 pt-2 border-t border-slate-50 dark:border-slate-800 flex-none">
                <button type="button"
                  class="bg-amber-500 text-white px-2 py-1.5 rounded-lg text-xs w-full hover:bg-amber-600 transition-colors flex items-center justify-center cursor-pointer"
                  @click="openUpdateModal(dept)" aria-label="Edit">
                  <i class="fa-solid fa-pen-to-square mr-1"></i> Edit
                </button>
                <button type="button"
                  class="bg-red-500 text-white px-2 py-1.5 rounded-lg text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
                  @click="handleDeletedDepartment(dept.id)" aria-label="Delete">
                  <i class="fa-solid fa-trash mr-1"></i> Delete
                </button>
              </div>
            </div>
          </div>
          
          <div @click="departmentModal()"
            class="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30 flex flex-col items-center justify-center p-8 text-center group cursor-pointer hover:bg-white dark:hover:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 min-h-[300px]">
            <div class="bg-white dark:bg-slate-800 p-4 rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
              <i class="fa-solid fa-circle-plus text-2xl text-slate-400 group-hover:text-emerald-500 transition-colors"></i>
            </div>
            <h4 class="font-bold text-sm text-slate-600 dark:text-slate-300">Add More</h4>
            <p class="text-xs text-slate-400">Expand the department</p>
          </div>
        </div>
      </div>

      <!-- Mobile View -->
      <div class="sm:hidden p-0">
        <div class="grid grid-cols-2 gap-3">
          <div v-for="dept in getAllDepartment" :key="dept.id" class="bg-white dark:bg-slate-900 rounded-xl shadow-sm p-2 border border-slate-100 dark:border-slate-800 text-xs flex flex-col justify-between">
            <div class="flex flex-col h-full">
              <div class="space-y-1.5 grow">
                <div class="h-24 w-full rounded-lg overflow-hidden">
                  <img :src="dept.thumbnail" alt="image" class="w-full h-full object-cover" />
                </div>
                <div class="truncate font-semibold text-slate-800 dark:text-slate-200 first-letter:uppercase">
                  {{ dept.name }}
                </div>
                <div class="text-slate-500 dark:text-slate-400 first-letter:uppercase text-[10px] line-clamp-2">
                  {{ dept.description }}
                </div>
                <div class="truncate text-slate-500" :title="dept.status">
                  <span class="px-2 py-0.5 rounded text-white text-[9px] font-bold"
                    :class="dept.status === 'INACTIVE' ? 'bg-red-500' : 'bg-green-500'">
                    {{ dept.status === 'INACTIVE' ? 'Inactive' : 'Active' }}
                  </span>
                </div>
              </div>
              <div class="flex justify-between mt-2 pt-2 border-t border-slate-50 dark:border-slate-800 space-x-1">
                <button type="button" class="bg-amber-500 text-white px-1 py-1 rounded-md text-[10px] w-full flex items-center justify-center"
                  @click="openUpdateModal(dept)" aria-label="Edit">
                  <i class="fa-solid fa-pen-to-square"></i>
                </button>
                <button type="button" class="bg-red-500 text-white px-1 py-1 rounded-md text-[10px] w-full flex items-center justify-center"
                  @click="handleDeletedDepartment(dept.id)" aria-label="Delete">
                  <i class="fa-solid fa-trash"></i>
                </button>
              </div>
            </div>
          </div>
          
          <div @click="departmentModal()"
            class="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/30 flex flex-col items-center justify-center p-6 text-center group cursor-pointer hover:bg-white dark:hover:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
            <div class="bg-white dark:bg-slate-800 p-3 rounded-full shadow-sm mb-2 group-hover:scale-110 transition-transform">
              <i class="fa-solid fa-circle-plus text-lg text-slate-400 group-hover:text-emerald-500 transition-colors"></i>
            </div>
            <h4 class="font-bold text-xs text-slate-600 dark:text-slate-300">Add More</h4>
          </div>
        </div>
      </div>

    </div>
  </div>

  <!-- Modal Component -->
  <div v-if="isModalOpen" class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-md p-5 overflow-hidden transform scale-100 transition-all animate-in fade-in zoom-in-95 duration-200">
      <div class="flex justify-between items-center mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 class="text-base font-bold text-slate-800 dark:text-slate-100">
          {{ isEditing ? 'Edit Department' : 'Add New Department' }}
        </h3>
        <button @click="closeModal" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer">
          <i class="fa-solid fa-xmark text-base"></i>
        </button>
      </div>
      
      <form @submit.prevent="saveDepartment" class="space-y-3">
        <div>
          <label class="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Department Name
          </label>
          <input 
            v-model="form.name" 
            type="text" 
            required 
            class="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all dark:text-white"
            placeholder="e.g. Skin Care"
          />
        </div>

        <div>
          <label class="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Description
          </label>
          <textarea 
            v-model="form.description" 
            required 
            rows="2"
            class="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all resize-none dark:text-white"
            placeholder="Brief description..."
          ></textarea>
        </div>

        <div>
          <label class="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Thumbnail URL
          </label>
          <input 
            v-model="form.thumbnail" 
            type="url" 
            required 
            class="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all dark:text-white"
            placeholder="https://images.unsplash.com/..."
          />
        </div>

        <div>
          <label class="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Status
          </label>
          <select 
            v-model="form.status" 
            class="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all dark:text-white"
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div class="flex justify-end space-x-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button 
            type="button" 
            @click="closeModal"
            class="px-3 py-1.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button 
            type="submit"
            class="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-lg text-xs font-semibold hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/10 transition-all cursor-pointer"
          >
            {{ isEditing ? 'Save Changes' : 'Create' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
</style>