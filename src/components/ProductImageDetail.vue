<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { Trash2Icon, ImagePlusIcon, CloudUpload, CopyIcon, CheckIcon } from 'lucide-vue-next'
import { useProductStore } from '../stores/product.store'
import { useImportProductResponse } from '../stores/importProduct.store'
import Swal from 'sweetalert2'

const ImageIcon = {
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5a2 2 0 0 0-2.8 0L5 19"/></svg>`
}

interface AssetItem {
  id: string
  name: string
  progress: number
  status: 'uploading' | 'waiting' | 'done' | 'error'
  previewUrl?: string
  imageId?: string
  url?: string
  label: string
  file: File
}

const maxFiles = 50
const isDragging = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const assets = ref<AssetItem[]>([])
const limitMessage = ref('')
const copiedId = ref<string | null>(null)
const copiedAll = ref(false)
const selectedProductId = ref<string>('')
const isCreating = ref(false)

const productStore = useProductStore()
const importProductStore = useImportProductResponse()
const productList = computed(() => productStore.productResponse ?? [])
const productDetail = computed(() => productStore.productDetail)
const loadingDetail = computed(() => productStore.loadingDetail)

const completedAssets = computed(() => assets.value.filter((a) => a.status === 'done' && a.imageId))
const hasUploadingAssets = computed(() => assets.value.some((a) => a.status === 'uploading' || a.status === 'waiting'))
const hasFailedAssets = computed(() => assets.value.some((a) => a.status === 'error'))

onMounted(async () => {
  await productStore.fetchAllProduct()
})

// Fetch product detail whenever the selected product changes
watch(selectedProductId, async (newId) => {
  if (!newId) {
    productStore.setProductDetail(null)
    return
  }
  await productStore.filterProduct(newId)
})

function onDragOver() {
  if (!selectedProductId.value) return
  isDragging.value = true
}

function onDrop(e: DragEvent) {
  isDragging.value = false
  if (!selectedProductId.value) {
    limitMessage.value = 'Please select a product before uploading images.'
    return
  }
  if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files)
}

function onZoneClick() {
  if (!selectedProductId.value) {
    limitMessage.value = 'Please select a product before uploading images.'
    return
  }
  fileInput.value?.click()
}

function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  if (target.files?.length) addFiles(target.files)
  target.value = ''
}

function addFiles(files: FileList | File[]) {
  const incoming = Array.from(files)
  const remaining = maxFiles - assets.value.length

  if (incoming.length > remaining) {
    limitMessage.value = `You can only upload up to ${maxFiles} images at once. ${remaining > 0 ? `Added the first ${remaining}.` : 'No more images can be added.'
      }`
  } else {
    limitMessage.value = ''
  }

  incoming.slice(0, Math.max(remaining, 0)).forEach((file) => {
    const id = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
    const item: AssetItem = { id, name: file.name, progress: 0, status: 'waiting', previewUrl, label: '', file }
    assets.value.push(item)
    uploadAsset(item)
  })
}

async function uploadAsset(item: AssetItem) {
  item.status = 'uploading'
  item.progress = 0

  const progressTimer = setInterval(() => {
    if (item.progress < 90) item.progress += Math.round(Math.random() * 8)
  }, 250)

  try {
    const response = await importProductStore.handleUploadImageProductImage(
      selectedProductId.value,
      [item.file]
    )
    clearInterval(progressTimer)
    item.progress = 100
    item.status = 'done'
    const result = response?.data?.[0]
    item.imageId = result?.id
    item.url = result?.url

    // Refresh product detail so the newly uploaded image shows up
    // in the "existing images" gallery immediately.
    await productStore.filterProduct(selectedProductId.value)
  } catch (err) {
    clearInterval(progressTimer)
    item.status = 'error'
    console.error('Upload failed for', item.file.name, err)
  }
}

function retryAsset(item: AssetItem) {
  uploadAsset(item)
}

function removeAsset(id: string) {
  const asset = assets.value.find((a) => a.id === id)
  if (asset?.previewUrl) URL.revokeObjectURL(asset.previewUrl)
  assets.value = assets.value.filter((a) => a.id !== id)
}

function copyId(imageId: string) {
  navigator.clipboard.writeText(imageId)
  copiedId.value = imageId
  setTimeout(() => (copiedId.value = null), 1200)
}

function copyAllIds() {
  const ids = completedAssets.value.map((a) => a.imageId).join('\n')
  if (!ids) return
  navigator.clipboard.writeText(ids)
  copiedAll.value = true
  setTimeout(() => (copiedAll.value = false), 1200)
}

function handleCancel() {
  assets.value.forEach((a) => a.previewUrl && URL.revokeObjectURL(a.previewUrl))
  assets.value = []
  limitMessage.value = ''
  selectedProductId.value = ''
}

async function handleCreate() {
  if (!selectedProductId.value) {
    Swal.fire({ icon: 'warning', title: 'No product selected', text: 'Please choose a product before continuing.', confirmButtonColor: '#3085d6' })
    return
  }

  if (hasUploadingAssets.value) {
    Swal.fire({ icon: 'info', title: 'Please wait', text: 'Some images are still uploading. Try again once they finish.', confirmButtonColor: '#3085d6' })
    return
  }

  if (hasFailedAssets.value) {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Some uploads failed',
      text: 'One or more images failed to upload. Continue anyway?',
      showCancelButton: true,
      confirmButtonText: 'Continue',
      cancelButtonText: 'Go back',
      confirmButtonColor: '#3085d6'
    })
    if (!result.isConfirmed) return
  }

  if (!completedAssets.value.length) {
    Swal.fire({ icon: 'warning', title: 'No images uploaded', text: 'Add at least one image before creating the product.', confirmButtonColor: '#3085d6' })
    return
  }

  isCreating.value = true
  try {
    await Swal.fire({
      icon: 'success',
      title: 'Product updated!',
      text: `${completedAssets.value.length} image${completedAssets.value.length > 1 ? 's' : ''} attached successfully.`,
      confirmButtonColor: '#3085d6',
      timer: 2500,
      timerProgressBar: true
    })
    // console.log('Product finalized with assets:', assets.value)
  } catch (err) {
    console.error('Failed to finalize product', err)
    Swal.fire({ icon: 'error', title: 'Something went wrong', text: 'Could not create the product. Please try again.', confirmButtonColor: '#3085d6' })
  } finally {
    isCreating.value = false
  }
}
</script>

<template>
  <div class="space-y-6 px-4 animate-fade-in animation-delay-1700">
    <!-- Media & Assets card -->
    <section class="card bg-base-100 border border-base-300">
      <div class="card-body gap-4">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <h2 class="flex shrink-0 items-center gap-2 text-primary font-semibold">
            <ImagePlusIcon aria-hidden="true" class="w-4 h-4" />
            Media &amp; Assets
          </h2>

          <select v-model="selectedProductId" aria-label="Select a product"
            class="w-full min-w-0 sm:w-64 truncate text-sm border border-border rounded-md px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-success cursor-pointer">
            <option value="" disabled>Select a product</option>
            <option v-for="pro in productList" :key="pro.id" :value="pro.id">
              {{ pro.name }}
            </option>
          </select>
        </div>
        <!-- Product detail preview, shown once a product is selected -->
        <div v-if="selectedProductId" class="rounded-md border border-base-300 bg-base-200/30 p-3">
          <div v-if="loadingDetail" class="flex items-center gap-2 text-sm text-base-content/60">
            <span class="loading loading-spinner loading-xs"></span>
            Loading product…
          </div>

          <div v-else-if="productDetail" class="flex gap-3">
            <img fetchpriority="high" :src="productDetail.thumbnail" :alt="productDetail.name"
              class="w-16 h-16 rounded-md object-cover shrink-0 bg-base-300" />
            <div class="min-w-0 flex-1">
              <p class="font-medium text-sm truncate">{{ productDetail.name }}</p>
              <p class="text-xs text-base-content/60">
                {{ productDetail.brandName }} · {{ productDetail.categoryName }}
              </p>
              <p class="text-xs text-base-content/60">
                Stock: {{ productDetail.availableStock }} · ${{ productDetail.salePrice?.toFixed(2) }}
              </p>

              <!-- Existing images already on this product -->
              <div v-if="productDetail.productImages.length" class="flex gap-1.5 mt-2 flex-wrap">
                <img v-for="img in productDetail.productImages" fetchpriority="high" :key="img.id" :src="img.url"
                  class="w-8 h-8 rounded object-cover border border-base-300" :alt="productDetail.name" />
              </div>
              <p v-else class="text-xs text-base-content/40 mt-2">No images yet for this product.</p>
            </div>
          </div>

          <p v-else class="text-sm text-base-content/50">Product not found.</p>
        </div>

        <div
          class="rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center text-center py-12 px-6 cursor-pointer"
          :class="[
            isDragging ? 'border-primary bg-primary/5' : 'border-base-300 bg-base-200/40 hover:bg-base-200/70',
            !selectedProductId ? 'opacity-50 cursor-not-allowed' : ''
          ]" @dragover.prevent="onDragOver" @dragleave.prevent="isDragging = false" @drop.prevent="onDrop"
          @click="onZoneClick">
          <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" multiple class="hidden"
            @change="handleFileSelect" />
          <div class="bg-base-100 shadow rounded-full p-3 mb-3">
            <CloudUpload aria-hidden="true" class="w-5 h-5 text-primary" />
          </div>
          <p class="font-medium text-sm">
            Drag and drop up to {{ maxFiles }} images here or
            <span class="text-primary">click to browse</span>
          </p>
          <p class="text-xs text-base-content/50 mt-1">
            Supports JPG, PNG and WebP up to 10MB per file
          </p>
        </div>

        <p v-if="limitMessage" class="text-xs text-error">{{ limitMessage }}</p>

        <div v-if="assets.length" class="space-y-2">
          <div class="flex items-center justify-between">
            <p class="text-xs font-medium text-base-content/60">
              Uploading Assets ({{ assets.length }})
            </p>
            <button aria-label="Copy all IDs" v-if="completedAssets.length" type="button"
              class="btn btn-ghost btn-xs gap-1" @click="copyAllIds">
              <CheckIcon aria-hidden="true" v-if="copiedAll" class="w-3 h-3 text-success" />
              <CopyIcon aria-hidden="true" v-else class="w-3 h-3" />
              {{ copiedAll ? 'Copied!' : 'Copy all IDs' }}
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div v-for="asset in assets" :key="asset.id"
              class="flex flex-col gap-2 border border-base-300 rounded-lg px-3 py-2 bg-base-100">
              <div class="flex items-center gap-2">
                <div
                  class="w-8 h-8 rounded-md overflow-hidden bg-base-200 shrink-0 flex items-center justify-center">
                  <img v-if="asset.previewUrl" fetchpriority="high" decoding="async" :src="asset.previewUrl" :alt="asset.label || asset.name"
                    class="w-full h-full object-cover" />
                  <ImageIcon v-else class="w-4 h-4 text-base-content/40" />
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs truncate">{{ asset.name }}</span>
                    <span class="text-xs shrink-0"
                      :class="asset.status === 'error' ? 'text-error' : 'text-primary'">
                      {{ asset.status === 'waiting' ? 'Waiting...' : asset.status === 'error' ? 'Failed' :
                        `${asset.progress}%` }}
                    </span>
                  </div>
                  <progress class="progress progress-primary w-full h-1 mt-1"
                    :class="{ 'progress-error': asset.status === 'error' }" :value="asset.progress" max="100" />
                </div>
                <button type="button" class="btn btn-ghost btn-xs btn-circle shrink-0" aria-label="Remove asset"
                  @click="removeAsset(asset.id)">
                  <Trash2Icon aria-hidden="true" class="w-3.5 h-3.5" />
                </button>
              </div>

              <div v-if="asset.status === 'error'" class="pl-10">
                <button type="button" aria-label="Retry upload" class="btn btn-ghost btn-xs text-error"
                  @click="retryAsset(asset)">
                  Retry upload
                </button>
              </div>

              <div v-if="asset.status === 'done'" class="space-y-1.5 pl-10">
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] font-mono text-base-content/50 truncate">{{ asset.imageId }}</span>
                  <button aria-label="Copy image ID" type="button" class="btn btn-ghost btn-xs btn-circle"
                    :class="copiedId === asset.imageId && 'text-success'" @click="copyId(asset.imageId!)">
                    <CheckIcon v-if="copiedId === asset.imageId" class="w-3 h-3" aria-hidden="true" />
                    <CopyIcon v-else class="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
                <input aria-label="Image alt text" v-model="asset.label" type="text" placeholder="Add alt text / label…"
                  class="input input-xs input-ghost w-full px-0 focus:px-2 focus:input-bordered" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="flex justify-end items-center gap-3 pt-2 border-t border-base-300 mt-2">
      <button type="button" class="btn btn-ghost btn-sm" @click="handleCancel">
        Cancel Changes
      </button>
      <button type="button" aria-label="saving" class="btn btn-primary btn-sm" :disabled="isCreating" @click="handleCreate">
        {{ isCreating ? 'Saving…' : 'Update Product' }}
      </button>
    </div>
  </div>
</template>