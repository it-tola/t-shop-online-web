<script setup lang="ts">
import { ref } from 'vue'

interface Product {
  id: number
  image: string
  name: string
  brand: string
  category: string
  type: string
  costPrice: number
  salePrice: number
  stock: number
  status: 'active' | 'inactive' | 'low'
}

const products = ref<Product[]>([
  {
    id: 1,
    image: 'HA',
    name: 'Hyaluronic Acid 2% + B5',
    brand: 'The Ordinary',
    category: 'មុខ (Serum)',
    type: 'Serum',
    costPrice: 12.50,
    salePrice: 18.00,
    stock: 142,
    status: 'active',
  },
  {
    id: 2,
    image: 'WB',
    name: 'Water Bank Blue Hyaluronic',
    brand: 'Laneige',
    category: 'ផ្ទៃមុខ',
    type: 'Moisturizer',
    costPrice: 28.00,
    salePrice: 35.00,
    stock: 8,
    status: 'low',
  },
  {
    id: 3,
    image: 'AU',
    name: 'Anthelios UVmune 400',
    brand: 'La Roche-Posay',
    category: 'ប្រើក្រោមភ្នែក',
    type: 'Sunscreen',
    costPrice: 19.00,
    salePrice: 24.00,
    stock: 56,
    status: 'inactive',
  },
  {
    id: 4,
    image: 'GR',
    name: 'Glow Recipe Avocado Cleanser',
    brand: 'Glow Recipe',
    category: 'ស្អាតមុខ',
    type: 'Cleanser',
    costPrice: 22.00,
    salePrice: 30.00,
    stock: 204,
    status: 'active',
  },
])

const filterBrand = ref('ទាំងអស់')
const filterType = ref('ទាំងអស់')
const currentPage = ref(1)
const totalPages = 3

const statusConfig = {
  active:   { label: 'សកម្ម',     bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  inactive: { label: 'មិនសកម្ម', bg: 'bg-slate-100',   text: 'text-slate-500',   dot: 'bg-slate-400' },
  low:      { label: 'ស្តុកតិច',  bg: 'bg-red-100',    text: 'text-red-600',     dot: 'bg-red-500' },
}

const imageColors: Record<string, string> = {
  HA: 'bg-teal-600',
  WB: 'bg-sky-500',
  AU: 'bg-slate-600',
  GR: 'bg-green-600',
}
</script>

<template>
  <!-- Page title + filters -->
  <div class="flex items-start justify-between mb-6">
    <div>
      <h1 class="text-2xl font-semibold text-slate-800">បញ្ជីផលិតផល និងសារពើភ័ណ្ឌ</h1>
      <p class="text-sm text-slate-400 mt-1">គ្រប់គ្រងផលិតផល ដំណើរការ និងតម្លៃទំនិញរបស់អ្នក</p>
    </div>
    <div class="flex items-center gap-3">
      <div class="flex flex-col gap-1">
        <label class="text-xs text-slate-400">ម៉ាក</label>
        <select
          v-model="filterBrand"
          class="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500 min-w-[120px]"
        >
          <option>ទាំងអស់</option>
          <option>The Ordinary</option>
          <option>Laneige</option>
          <option>La Roche-Posay</option>
          <option>Glow Recipe</option>
        </select>
      </div>
      <div class="flex flex-col gap-1">
        <label class="text-xs text-slate-400">ប្រភេទ</label>
        <select
          v-model="filterType"
          class="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500 min-w-[120px]"
        >
          <option>ទាំងអស់</option>
          <option>Serum</option>
          <option>Moisturizer</option>
          <option>Sunscreen</option>
          <option>Cleanser</option>
        </select>
      </div>
    </div>
  </div>

  <!-- Table -->
  <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
    <table class="w-full text-sm">
      <thead>
        <tr class="border-b border-slate-100 bg-slate-50">
          <th class="text-left px-5 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide w-16">រូបភាព</th>
          <th class="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">ឈ្មោះផលិតផល</th>
          <th class="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">ម៉ាកយីហោ</th>
          <th class="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">ប្រភេទ</th>
          <th class="text-right px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">តម្លៃដើម</th>
          <th class="text-right px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">តម្លៃលក់</th>
          <th class="text-right px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">ស្តុក</th>
          <th class="text-center px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">សកម្មភាព</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-50">
        <tr
          v-for="product in products"
          :key="product.id"
          class="hover:bg-slate-50 transition-colors group"
        >
          <!-- Image -->
          <td class="px-5 py-3.5">
            <div
              :class="[imageColors[product.image], 'w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0']"
            >
              {{ product.image }}
            </div>
          </td>

          <!-- Name -->
          <td class="px-4 py-3.5">
            <p class="font-medium text-slate-800 leading-tight">{{ product.name }}</p>
            <p class="text-xs text-slate-400 mt-0.5">{{ product.category }}</p>
          </td>

          <!-- Brand -->
          <td class="px-4 py-3.5 text-slate-500">{{ product.brand }}</td>

          <!-- Type -->
          <td class="px-4 py-3.5">
            <span class="inline-block px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
              {{ product.type }}
            </span>
          </td>

          <!-- Cost -->
          <td class="px-4 py-3.5 text-right text-slate-500">${{ product.costPrice.toFixed(2) }}</td>

          <!-- Sale price -->
          <td class="px-4 py-3.5 text-right font-semibold text-teal-600">${{ product.salePrice.toFixed(2) }}</td>

          <!-- Stock -->
          <td class="px-4 py-3.5 text-right">
            <span :class="[product.stock <= 10 ? 'text-red-500 font-semibold' : 'text-slate-600']">
              {{ product.stock }}
            </span>
          </td>

          <!-- Status + actions -->
          <td class="px-4 py-3.5">
            <div class="flex items-center justify-center gap-2">
              <span :class="[statusConfig[product.status].bg, statusConfig[product.status].text, 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium']">
                <span :class="[statusConfig[product.status].dot, 'w-1.5 h-1.5 rounded-full']"></span>
                {{ statusConfig[product.status].label }}
              </span>
              <button class="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-slate-600 p-1 rounded">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
              </button>
              <button class="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-500 p-1 rounded">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Pagination -->
    <div class="flex items-center justify-between px-5 py-3.5 border-t border-slate-100">
      <p class="text-xs text-slate-400">បង្ហាញ 4 ផលិតផល ក្នុង 10 សរុប</p>
      <div class="flex items-center gap-1">
        <button
          class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors"
          :disabled="currentPage === 1"
          @click="currentPage = Math.max(1, currentPage - 1)"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
        </button>
        <button
          v-for="page in totalPages"
          :key="page"
          @click="currentPage = page"
          :class="[
            'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
            currentPage === page
              ? 'bg-teal-600 text-white'
              : 'text-slate-500 hover:bg-slate-100'
          ]"
        >{{ page }}</button>
        <button
          class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors"
          :disabled="currentPage === totalPages"
          @click="currentPage = Math.min(totalPages, currentPage + 1)"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  </div>
</template>
