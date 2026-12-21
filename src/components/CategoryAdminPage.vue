<template>
  <div class="p-4 sm:p-5 md:p-6 space-y-4 sm:space-y-6 animate-fade-in animation-delay-1700">

    <!-- Header Section -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl md:text-3xl text-slate-900 dark:text-slate-100 tracking-tight">
          Category Management
        </h1>
        <p class="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
          Organize skincare product catalog categories, upload image assets, and manage visibility.
        </p>
      </div>

      <div class="flex items-center gap-2 w-full sm:w-auto">
        <button @click="loadCategories" :disabled="isLoading" type="button" aria-label="Refresh Categories"
          class="btn btn-outline btn-sm sm:btn-md gap-1.5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 text-xs sm:text-sm flex-1 sm:flex-none"
          title="Refresh Categories">
          <RefreshCw class="w-3.5 h-3.5 sm:w-4 sm:h-4" :class="{ 'animate-spin': isLoading }" aria-hidden="true"/>
          <span>Refresh</span>
        </button>

        <button aria-label="Add Category" type="button" 
          class="btn bg-green-500 hover:bg-green-600 text-white btn-sm sm:btn-md gap-1.5 transition-all border-0 text-xs sm:text-sm flex-1 sm:flex-none cursor-pointer"
          @click="toggleForm">
          <Plus :size="16" aria-hidden="true"/>
          <span>{{ isActiveForm ? 'Close Form' : 'Add Category' }}</span>
        </button>
      </div>
    </div>

    <!-- Form Card (Add / Edit Category with File Upload) -->
    <div v-show="isActiveForm"
      class="card bg-gray-50 dark:bg-[#111318] border border-slate-100 dark:border-white/5 rounded-md overflow-hidden transition-all">
      <div class="card-body p-4 sm:p-6">

        <div class="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-white/5">
          <div class="flex items-center gap-2.5">
            <div
              class="w-9 h-9 rounded-xl bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-00 flex items-center justify-center">
              <Info :size="18" aria-hidden="true" />5
            </div>
            <div>
              <p class="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {{ isEditing ? 'Edit Category' : 'Create New Category' }}
              </p>
              <p class="text-xs text-slate-400 dark:text-slate-500">
                {{ isEditing ? 'Update category information and upload a new image' : 'Fill in category details and choose an image file to upload' }}
              </p>
            </div>
          </div>

          <button type="button" @click="resetForm" aria-label="cancel"
            class="btn btn-ghost btn-circle btn-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            title="Cancel">
            <X :size="16" aria-hidden="true" />
          </button>
        </div>

        <form @submit.prevent="handleSubmit" novalidate class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            <!-- Category Name -->
            <div class="form-control">
              <label class="label pb-1.5 pt-0">
                <span class="label-text text-[16px] font-bold text-slate-700 dark:text-slate-300">
                  Category Name <span class="text-error">*</span>
                </span>
              </label>
              <input aria-label="Category Name" v-model="form.name" @input="handleNameInput" type="text"
                placeholder="e.g. Sunscreen, Cleanser, Toner"
                class="input input-md w-full rounded-md bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-600 text-[16px] sm:text-sm"
                :class="{ 'input-error': errors.name }" />
              <label v-if="errors.name" class="label pt-1 pb-0">
                <span class="label-text-alt text-error text-[11px]">{{ errors.name }}</span>
              </label>
            </div>

            <!-- Category Slug -->
            <div class="form-control">
              <label class="label pb-1.5 pt-0">
                <span class="label-text text-[16px] font-bold text-slate-700 dark:text-slate-300">
                  Category Slug
                </span>
              </label>
              <input aria-label="Category Slug" v-model="form.slug" type="text" placeholder="e.g. sunscreen, cleanser"
                class="input input-md w-full rounded-md bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-600 text-[16px] sm:text-sm"
                :class="{ 'input-error': errors.slug }" />
              <label v-if="errors.slug" class="label pt-1 pb-0">
                <span class="label-text-alt text-error text-[11px]">{{ errors.slug }}</span>
              </label>
            </div>

            <!-- Description -->
            <div class="form-control sm:col-span-2 lg:col-span-1">
              <label class="label pb-1.5 pt-0">
                <span class="label-text text-[16px] font-bold text-slate-700 dark:text-slate-300">
                  Description <span class="text-error">*</span>
                </span>
              </label>
              <input aria-label="Category Description" v-model="form.description" type="text"
                placeholder="e.g. SPF 50 Protection"
                class="input input-md w-full rounded-md bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100 focus:border-green-500 focus:ring-1 focus:ring-green-600 text-[16px] sm:text-sm"
                :class="{ 'input-error': errors.description }" />
              <label v-if="errors.description" class="label pt-1 pb-0">
                <span class="label-text-alt text-error text-[11px]">{{ errors.description }}</span>
              </label>
            </div>

          </div>

          <!-- Upload Image File Zone (NO INPUT URL) -->
          <div class="form-control">
            <label class="label pb-1.5 pt-0">
              <span class="label-text text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <UploadCloud aria-hidden="true" :size="14" class="text-green-500 dark:text-green-500" />
                Category Image File
              </span>
            </label>

            <!-- Hidden file input -->
            <input ref="fileInputRef" type="file" accept="image/*" @change="handleFileChange" class="hidden" />

            <!-- Case A: A new file is selected -->
            <div v-if="previewUrl"
              class="bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div
                  class="relative w-16 h-16 rounded-xl overflow-hidden bg-white dark:bg-[#161a23] border border-slate-200 dark:border-white/10 shrink-0">
                  <img :src="previewUrl" fetchpriority="high" alt="Selected Preview" class="w-full h-full object-cover" />
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {{ fileInfo?.name || 'Selected Image' }}
                    </span>
                    <span
                      class="badge badge-xs bg-green-100 dark:bg-green-950/60 text-green-600 dark:text-green-300 border-0 font-semibold shrink-0">
                      {{ isEditing && form.imageUrl ? 'New File' : 'Ready to Upload' }}
                    </span>
                  </div>
                  <p class="text-[11px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                    {{ fileInfo?.size || 'Image File' }}
                  </p>
                </div>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" @click="triggerFileInput" aria-label="Change File"
                  class="btn btn-outline btn-xs rounded-lg text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10">
                  Change
                </button>
                <button type="button" @click="removeSelectedFile" aria-label="Remove File"
                  class="btn btn-ghost btn-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg"
                  title="Remove file">
                  <Trash2 :size="14" aria-hidden="true" />
                </button>
              </div>
            </div>

            <!-- Case B: Edit mode with existing image and no new file selected yet -->
            <div v-else-if="isEditing && form.imageUrl"
              class="bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div
                  class="relative w-16 h-16 rounded-xl overflow-hidden bg-white dark:bg-[#161a23] border border-slate-200 dark:border-white/10 shrink-0">
                  <img :src="form.imageUrl" fetchpriority="high" alt="Current Image" class="w-full h-full object-cover" />
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">Current Category
                      Image</span>
                    <span
                      class="badge badge-xs bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 border-0 font-medium">Existing</span>
                  </div>
                  <p class="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-sm font-mono mt-0.5">
                    {{ form.imageUrl }}
                  </p>
                </div>
              </div>

              <button type="button" @click="triggerFileInput" aria-label="Replace File"
                class="btn btn-outline btn-xs rounded-md text-green-500 border-green-500 hover:bg-green-600 dark:hover:bg-emerald-950/40 gap-1 shrink-0">
                <UploadCloud :size="13" aria-hidden="true" />
                <span>Replace File</span>
              </button>
            </div>

            <!-- Case C: Dropzone to select a file -->
            <div v-else @click="triggerFileInput" @dragover.prevent @drop.prevent="handleFileDrop"
              class="border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-green-600 dark:hover:border-green-600 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-white/2 flex flex-col items-center justify-center gap-2 group">
              <div
                class="w-12 h-12 rounded-2xl bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                <UploadCloud aria-hidden="true" :size="24" />
              </div>
              <div>
                <p class="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                  Click to browse image file or drag and drop
                </p>
                <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Supports WEBP, PNG, JPG, JPEG or GIF (Max 10MB)
                </p>
              </div>
            </div>

            <label v-if="errors.image" class="label pt-1 pb-0">
              <span class="label-text-alt text-error text-[11px]">{{ errors.image }}</span>
            </label>
          </div>

          <!-- Actions -->
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-white/5">
            <button type="button" aria-label="Cancel"
              class="btn btn-ghost btn-sm rounded-md text-slate-600 dark:text-slate-300 text-xs" @click="resetForm">
              Cancel
            </button>
            <button type="submit" aria-label="Save" :disabled="isSubmitting"
              class="btn bg-green-500 hover:bg-green-600 text-white btn-sm rounded-md px-4 text-xs border-0 gap-1.5 cursor-pointer disabled:opacity-60">
              <template v-if="!isSubmitting">
                <CloudUpload :size="14" aria-hidden="true" />
                <span>{{ isEditing ? 'Update Category' : 'Save Category' }}</span>
              </template>
              <template v-else>
                <span class="loading loading-spinner loading-xs"></span>
                <span>Saving...</span>
              </template>
            </button>
          </div>
        </form>

      </div>
    </div>

    <!-- Stats Grid: STRICTLY 1 ROW on both Mobile & Desktop -->
    <div class="grid grid-cols-3 gap-2 sm:gap-4" :class="{ 'opacity-60 pointer-events-none': isActiveForm }">
      <StatCard v-for="(stat, i) in stats" :key="stat.label" :stat="stat" :delay="i * 80" />
    </div>

    <!-- Filters & Search Bar -->
    <div
      class="bg-gray-50 dark:bg-[#111318] border border-slate-100 dark:border-white/5 p-6 sm:p-4 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-6 sm:gap-4 transition-colors">
      <!-- Search Input -->
      <div class="relative flex-1 min-w-0">
        <span
          class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500 pointer-events-none">
          <Search aria-hidden="true" class="w-4 h-4" />
        </span>

        <input aria-label="Search categories" v-model="searchQuery" type="text" placeholder="Search by category name, slug, or description..."
          class="input input-sm sm:input-md w-full pl-9 pr-8 rounded-md text-[16px] sm:text-sm bg-gray-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 dark:text-slate-100 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-600" />

        <button v-if="searchQuery" type="button" @click="searchQuery = ''"
          class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          aria-label="Clear search">
          <X class="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <!-- Status Filter Select -->
      <div
        class="flex items-center gap-1.5 bg-gray-50 dark:bg-white/5 rounded-md px-2.5 py-1 sm:py-0 border border-slate-200 dark:border-white/10 shrink-0">
        <Filter aria-hidden="true" class="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
        <!-- <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">Status:</span> -->
        <select aria-label="Filter categories by status" v-model="selectedStatus"
          class="select select-ghost select-md sm:select-sm font-medium text-[16px] focus:outline-none bg-transparent dark:text-slate-200">
          <option value="All">All Categories</option>
          <option value="ACTIVE">Active Only</option>
          <option value="INACTIVE">Inactive Only</option>
        </select>
      </div>
    </div>

    <!-- Desktop Table View (Hidden on mobile < sm) -->
    <div
      class="hidden sm:block card bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/5 overflow-hidden rounded-md transition-colors">
      <div class="overflow-x-auto">
        <table class="table table-zebra w-full text-left">
          <thead>
            <tr
              class="bg-slate-50/80 dark:bg-white/5 border-b border-slate-100 dark:border-white/5 text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              <th class="py-3 px-4 w-12">#</th>
              <th class="py-3 px-4 w-16">Image</th>
              <th class="py-3 px-4">Category</th>
              <th class="py-3 px-4">Slug</th>
              <th class="py-3 px-4">Description</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4">Created At</th>
              <th class="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <!-- Skeletons -->
            <SkealatonTable v-if="isLoading" :rows="5" />

            <!-- Empty State -->
            <tr v-else-if="filteredCategories.length === 0">
              <td colspan="8" class="text-center py-12">
                <div class="flex flex-col items-center justify-center space-y-2">
                  <div class="p-3 bg-slate-50 dark:bg-white/5 rounded-full text-slate-400">
                    <Layers aria-hidden="true" class="w-8 h-8" />
                  </div>
                  <p class="font-bold text-slate-700 dark:text-slate-200 text-sm">No categories found</p>
                  <p class="text-slate-400 dark:text-slate-500 text-xs">
                    {{ searchQuery ? 'No categories match your search query.' : 'Click "Add Category" above to create one.'
                    }}
                  </p>
                </div>
              </td>
            </tr>

            <!-- Category Rows -->
            <tr v-else v-for="(category, index) in filteredCategories" :key="category.id"
              class="hover:bg-slate-50/70 dark:hover:bg-white/2 transition-colors border-b border-slate-50 dark:border-white/5">
              <td class="py-3 px-4 font-mono text-xs text-slate-400">{{ index + 1 }}</td>

              <!-- Category Image Thumbnail -->
              <td class="py-3 px-4">
                <div
                  class="relative w-11 h-11 rounded-xl overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 shrink-0 cursor-pointer hover:opacity-85 transition group"
                  @click="openImageZoom(category)">
                  <img v-if="category.imageUrl" :src="category.imageUrl" :alt="category.name" fetchpriority="high"
                    class="w-full h-full object-cover" decoding="async" />
                  <div v-else
                    class="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-600 bg-slate-50 dark:bg-white/5">
                    <ImageIcon aria-hidden="true" :size="18" />
                  </div>
                  <div
                    class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                    <Eye aria-hidden="true" :size="14" />
                  </div>
                </div>
              </td>

              <!-- Category Name -->
              <td class="py-3 px-4">
                <span class="font-bold text-sm text-slate-800 dark:text-slate-100 block truncate">
                  {{ category.name }}
                </span>
              </td>

              <!-- Slug -->
              <td class="py-3 px-4">
                <span
                  class="badge badge-sm bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 font-mono text-xs">
                  {{ category.slug || '—' }}
                </span>
              </td>

              <!-- Description -->
              <td class="py-3 px-4 max-w-xs">
                <p class="text-xs text-slate-600 dark:text-slate-300 truncate" :title="category.description">
                  {{ category.description || '—' }}
                </p>
              </td>

              <!-- Status -->
              <td>
                <span class="text-[14px] px-2.5 py-1.5 rounded-md border-0"
                  :class="category.isActive ? 'badge-ghost text-green-500' : 'badge-ghost text-red-500 dark:text-red-500'">
                  {{ category.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>

              <!-- Created At -->
              <td class="py-3 px-4 text-xs font-mono text-slate-400 dark:text-slate-500">
                {{ formatDate(category.createdAt) }}
              </td>

              <!-- Actions -->
              <td class="py-3 px-4 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <button @click="editCategory(category)" type="button" aria-label="Edit Category"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 dark:text-slate-300 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                    title="Edit Category">
                    <SquarePen :size="15" aria-hidden="true" />
                  </button>

                  <button @click="handleDelete(category)" type="button" aria-label="Delete Category"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-error hover:bg-error/10"
                    title="Delete Category">
                    <Trash2 :size="15" aria-hidden="true"/>
                  </button>

                  <input aria-label="Toggle Active" type="checkbox" :checked="category.isActive"
                    @change="toggleActive(category.id, $event)"
                    class="toggle toggle-success toggle-sm cursor-pointer ml-1" title="Toggle Status" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mobile View: Clean Card List (visible on mobile < sm) -->
    <div class="sm:hidden space-y-3">
      <div v-if="isLoading" class="space-y-3">
        <AnimatedLoadingSkeleton />
      </div>

      <div v-else-if="filteredCategories.length === 0"
        class="text-center py-12 px-4 bg-white dark:bg-[#111318] rounded-2xl border border-slate-100 dark:border-white/5">
        <div class="w-12 h-12 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center mx-auto mb-3">
          <Layers aria-hidden="true" :size="24" />
        </div>
        <h3 class="font-bold text-sm text-slate-800 dark:text-slate-100 mb-1">No Categories Found</h3>
        <p class="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto mb-4">
          {{ searchQuery ? 'No categories match your search.' : 'Tap "Add Category" above to create one.' }}
        </p>
      </div>

      <div v-else v-for="item in filteredCategories" :key="item.id"
        class="bg-white dark:bg-[#111318] rounded-2xl p-3.5 border border-slate-100 dark:border-white/5 flex flex-col gap-3 transition-all">
        <!-- Top Row: Thumbnail + Name + Status -->
        <div class="flex items-start gap-3">
          <div
            class="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 shrink-0"
            @click="openImageZoom(item)">
            <img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.name" class="w-full h-full object-cover" fetchpriority="high"
              decoding="async" />
            <div v-else class="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-600">
              <ImageIcon aria-hidden="true" :size="20" />
            </div>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1.5">
              <h3 class="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">
                {{ item.name }}
              </h3>
              <span class="badge badge-xs text-[14px] px-2 py-0.5 border-0"
                :class="item.isActive ? 'badge-ghost text-green-500' : 'badge-ghost text-red-500'">
                {{ item.isActive ? 'Active' : 'Inactive' }}
              </span>
            </div>

            <p class="text-[16px] text-slate-400 dark:text-slate-500 mt-0.5">
              /{{ item.slug }}
            </p>

            <p class="text-[16px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
              {{ item.description }}
            </p>
          </div>
        </div>

        <!-- Footer / Action Row -->
        <div class="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
          <span class="text-[14px] text-slate-400 font-mono">
            {{ formatDate(item.createdAt) }}
          </span>

          <div class="flex items-center gap-1.5">
            <button @click="editCategory(item)" type="button" aria-label="Edit Category"
              class="btn btn-ghost btn-xs text-slate-500 dark:text-slate-300 hover:text-yellow-500 px-2" title="Edit">
              <SquarePen :size="14" aria-hidden="true"/>
              <span class="text-[14px]">Edit</span>
            </button>

            <button @click="handleDelete(item)" type="button" aria-label="Delete Category"
              class="btn btn-ghost btn-xs text-slate-400 hover:text-red-600 px-2"
              title="Delete">
              <Trash2 :size="14" aria-hidden="true" />
            </button>

            <input aria-label="Toggle Active" type="checkbox" :checked="item.isActive"
              @change="toggleActive(item.id, $event)" class="toggle toggle-success toggle-xs cursor-pointer ml-1" />
          </div>
        </div>
      </div>
    </div>

    <!-- Image Zoom Modal -->
    <div v-if="zoomImageUrl" class="modal modal-open z-50">
      <div
        class="modal-box p-4 max-w-md bg-white dark:bg-[#111318] rounded-2xl relative border border-slate-100 dark:border-white/10 text-center">
        <button @click="zoomImageUrl = null" type="button"
          class="btn btn-sm btn-circle btn-ghost absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          aria-label="Close modal">
          <X :size="16" aria-hidden="true"/>
        </button>

        <h3 class="font-bold text-sm text-slate-800 dark:text-slate-100 mb-3 text-left">
          {{ zoomCategoryName || 'Category Image' }}
        </h3>

        <div
          class="w-full max-h-80 rounded-xl overflow-hidden bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center">
          <img :src="zoomImageUrl" fetchpriority="high" :alt="zoomCategoryName" class="w-full h-full object-contain max-h-80 rounded-xl" />
        </div>

        <div class="mt-3 flex items-center justify-end">
          <button @click="zoomImageUrl = null" type="button" aria-label="Close modal"
            class="btn bg-green-500 hover:bg-green-600 text-white btn-sm rounded-xl px-4 text-xs border-0">
            Close
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import {
  Plus,
  CloudUpload,
  SquarePen,
  Trash2,
  Info,
  Layers,
  CheckCircle2,
  Folder,
  Image as ImageIcon,
  UploadCloud,
  X,
  Search,
  Filter,
  Eye,
  RefreshCw,
} from 'lucide-vue-next'
import type { CategoryRequest, FormErrors, CategoryResponse } from '../types/category'
import * as categoryService from '../services/categoryService'
import Swal from 'sweetalert2'
import type { SingleResponse } from '../types/auth'
import StatCard from './ThreeStatCard.vue'
import type { StatCard as StatCardType } from '../types'
import AnimatedLoadingSkeleton from '../utils/AnimatedLoadingSkeleton.vue'
import SkealatonTable from '../utils/SkealatonTable.vue'

const isActiveForm = ref(false)
const isEditing = ref(false)
const editCategoryId = ref<string | null>(null)
const retrievedCategory = ref<SingleResponse<CategoryResponse[]> | null>(null)
const isLoading = ref(false)
const isSubmitting = ref(false)

const fileInputRef = ref<HTMLInputElement | null>(null)
const previewUrl = ref<string>('')
const fileInfo = ref<{ name: string; size: string } | null>(null)

const searchQuery = ref('')
const selectedStatus = ref<string>('All')

const zoomImageUrl = ref<string | null>(null)
const zoomCategoryName = ref<string>('')

const stats = ref<StatCardType[]>([
  {
    label: 'Total Categories',
    value: 0,
    change: 10,
    icon: Layers,
    trend: 'up'
  },
  {
    label: 'Active Categories',
    value: 0,
    change: 12,
    icon: CheckCircle2,
    trend: 'up'
  },
  {
    label: 'Inactive Categories',
    value: 0,
    change: 0,
    icon: Folder,
    trend: 'down'
  }
])

const form = reactive<CategoryRequest>({
  name: '',
  slug: '',
  description: '',
  image: null,
  imageUrl: '',
})

const errors = reactive<FormErrors>({
  name: '',
  slug: '',
  description: '',
  image: '',
})

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

// Trigger hidden file picker
function triggerFileInput() {
  fileInputRef.value?.click()
}

// Handle file input change
function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    processSelectedFile(target.files[0])
  }
}

// Handle file drop onto dropzone
function handleFileDrop(event: DragEvent) {
  if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
    processSelectedFile(event.dataTransfer.files[0])
  }
}

function processSelectedFile(file: File) {
  if (!file.type.startsWith('image/')) {
    errors.image = 'Please select a valid image file (PNG, JPG, WEBP, GIF).'
    return
  }

  // 10 MB limit
  if (file.size > 10 * 1024 * 1024) {
    errors.image = 'Image size exceeds 10MB limit.'
    return
  }

  errors.image = ''
  form.image = file

  // Revoke prior blob URL to avoid memory leak
  if (previewUrl.value && previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }

  previewUrl.value = URL.createObjectURL(file)
  fileInfo.value = {
    name: file.name,
    size: formatFileSize(file.size)
  }
}

function removeSelectedFile() {
  if (previewUrl.value && previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }
  previewUrl.value = ''
  fileInfo.value = null
  form.image = null
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

// Auto slugify name when typing if slug hasn't been manually diverged
function handleNameInput() {
  if (!isEditing.value) {
    form.slug = form.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }
}

// Filtered categories
const filteredCategories = computed(() => {
  const list = retrievedCategory.value?.data || []
  return list.filter(item => {
    const q = searchQuery.value.trim().toLowerCase()
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.slug && item.slug.toLowerCase().includes(q)) ||
      (item.description && item.description.toLowerCase().includes(q))

    const matchesStatus =
      selectedStatus.value === 'All' ||
      (selectedStatus.value === 'ACTIVE' && item.isActive) ||
      (selectedStatus.value === 'INACTIVE' && !item.isActive)

    return matchesSearch && matchesStatus
  })
})

const loadCategories = async () => {
  isLoading.value = true
  try {
    const res = await categoryService.getAllCategory()
    if (res?.data) {
      retrievedCategory.value = res

      const total = res.data.length
      const active = res.data.filter(item => item.isActive).length
      const inactive = res.data.filter(item => !item.isActive).length

      stats.value[0].value = total
      stats.value[1].value = active
      stats.value[2].value = inactive
    }
  } catch (error) {
    console.error('Failed to load categories:', error)
  } finally {
    isLoading.value = false
  }
}

function formatDate(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return '—'
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return String(dateStr)
    return d.toISOString().split('T')[0]
  } catch {
    return String(dateStr)
  }
}

function openImageZoom(cat: CategoryResponse) {
  if (cat.imageUrl) {
    zoomImageUrl.value = cat.imageUrl
    zoomCategoryName.value = cat.name
  }
}

function toggleForm() {
  if (isActiveForm.value) {
    resetForm()
  } else {
    isActiveForm.value = true
  }
}

function editCategory(category: CategoryResponse) {
  isEditing.value = true
  editCategoryId.value = category.id
  form.name = category.name
  form.slug = category.slug || ''
  form.description = category.description || ''
  form.imageUrl = category.imageUrl || ''
  form.image = null
  previewUrl.value = ''
  fileInfo.value = null
  isActiveForm.value = true

  // Scroll to top of form
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function validate(): boolean {
  let valid = true
  if (!form.name.trim()) {
    errors.name = 'Category name is required.'
    valid = false
  } else {
    errors.name = ''
  }

  if (!form.description.trim()) {
    errors.description = 'Description is required.'
    valid = false
  } else {
    errors.description = ''
  }

  return valid
}

const handleSubmit = async () => {
  if (!validate()) return

  isSubmitting.value = true

  // Request payload with File upload
  const payload: CategoryRequest = {
    name: form.name.trim(),
    description: form.description.trim(),
    image: form.image || null,
    imageUrl: form.imageUrl || undefined,
  }

  if (form.slug?.trim()) {
    payload.slug = form.slug.trim()
  }

  try {
    let message = ''
    if (isEditing.value && editCategoryId.value) {
      const res = await categoryService.updateCategory(editCategoryId.value, payload)
      message = res?.message || 'Category updated successfully!'
    } else {
      const res = await categoryService.create(payload)
      message = res?.message || 'Category created successfully!'
    }

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: message,
      timer: 3000,
      showConfirmButton: false,
    })

    resetForm()
    await loadCategories()
  } catch (error: any) {
    console.error('Failed to save category:', error)
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'error',
      title: error?.message || 'Failed to save category.',
      timer: 4000,
      showConfirmButton: false,
    })
  } finally {
    isSubmitting.value = false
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
      const active = retrievedCategory.value.data.filter(item => item.isActive).length
      const inactive = retrievedCategory.value.data.filter(item => !item.isActive).length
      stats.value[1].value = active
      stats.value[2].value = inactive
    }
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: res.message || 'Status updated!',
      timer: 2000,
      showConfirmButton: false,
    })
  } catch (error: any) {
    console.error('Failed to update category status:', error)
    checkbox.checked = !checkbox.checked
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'error',
      title: error?.message || 'Failed to update status',
      timer: 3000,
      showConfirmButton: false,
    })
  } finally {
    checkbox.disabled = false
  }
}

const handleDelete = async (category: CategoryResponse) => {
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: `Do you want to delete category "${category.name}"?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Yes, delete it!'
  })

  if (result.isConfirmed) {
    try {
      await categoryService.deleteCategory(category.id)
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Category deleted successfully!',
        timer: 2500,
        showConfirmButton: false,
      })
      await loadCategories()
    } catch (err: any) {
      console.warn('DELETE /category failed:', err)
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: err?.message || 'Could not delete category.',
        timer: 3000,
        showConfirmButton: false,
      })
    }
  }
}

function resetForm() {
  removeSelectedFile()
  form.name = ''
  form.slug = ''
  form.description = ''
  form.imageUrl = ''
  form.image = null

  errors.name = ''
  errors.slug = ''
  errors.description = ''
  errors.image = ''

  isEditing.value = false
  editCategoryId.value = null
  isActiveForm.value = false
}

onMounted(() => {
  loadCategories()
})
</script>
