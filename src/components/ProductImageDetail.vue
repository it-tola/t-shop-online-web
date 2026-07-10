<template>
  <div class="space-y-6 px-3  animate-fade-in animation-delay-1700">
    <!-- Top bar: breadcrumb + page title + actions -->
    <div class="flex items-start justify-between mt-2">
      <div>
        <div class="breadcrumbs text-xs p-0 min-h-0">
          <ul>
            <li><a class="text-base-content/50 hover:text-base-content">Inventory</a></li>
            <li class="font-medium">Image Uploader</li>
          </ul>
        </div>
        <h2 class="text-xl font-semibold mt-1">Image Uploader</h2>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" class="btn btn-outline btn-sm" @click=" handleCancel ">
          Cancel
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click=" handleSave ">
          Save Product
        </button>
      </div>
    </div>

    <!-- Media & Assets card -->
    <section class="card bg-base-100 shadow-sm border border-base-300">
      <div class="card-body gap-4">
        <h2 class="flex items-center gap-2 text-primary font-semibold">
          <ImagePlusIcon class="w-4 h-4" />
          Media &amp; Assets
        </h2>

        <div
          class="rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center text-center py-12 px-6 cursor-pointer"
          :class=" isDragging ? 'border-primary bg-primary/5' : 'border-base-300 bg-base-200/40 hover:bg-base-200/70' "
          @dragover.prevent="isDragging = true" @dragleave.prevent="isDragging = false" @drop.prevent=" handleDrop "
          @click="fileInput?.click()">
          <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" multiple class="hidden"
            @change=" handleFileSelect " />
          <div class="bg-base-100 shadow rounded-full p-3 mb-3">
            <CloudUpload class="w-5 h-5 text-primary" />
          </div>
          <p class="font-medium text-sm">
            Drag and drop up to {{ maxFiles }} images here or
            <span class="text-primary">click to browse</span>
          </p>
          <p class="text-xs text-base-content/50 mt-1">
            Supports JPG, PNG and WebP up to 10MB per file
          </p>
        </div>

        <p v-if=" limitMessage " class="text-xs text-error">{{ limitMessage }}</p>

        <div v-if=" assets.length " class="space-y-2">
          <p class="text-xs font-medium text-base-content/60">
            Uploading Assets ({{ assets.length }})
          </p>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div v-for=" asset in assets " :key=" asset.id "
              class="flex items-center gap-2 border border-base-300 rounded-lg px-3 py-2 bg-base-100">
              <div
                class="w-8 h-8 rounded-md overflow-hidden bg-base-200 flex-shrink-0 flex items-center justify-center">
                <img loading="lazy" v-if=" asset.previewUrl " :src=" asset.previewUrl " :alt=" asset.name "
                  class="w-full h-full object-cover" />
                <ImageIcon v-else class="w-4 h-4 text-base-content/40" />
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs truncate">{{ asset.name }}</span>
                  <span class="text-xs flex-shrink-0"
                    :class=" asset.status === 'error' ? 'text-error' : 'text-primary' ">
                    {{ asset.status === 'waiting' ? 'Waiting...' : `${ asset.progress }%` }}
                  </span>
                </div>
                <progress class="progress progress-primary w-full h-1 mt-1"
                  :class=" { 'progress-error': asset.status === 'error' } " :value=" asset.progress " max="100" />
              </div>
              <button type="button" class="btn btn-ghost btn-xs btn-circle flex-shrink-0" aria-label="Remove asset"
                @click="removeAsset( asset.id )">
                <Trash2Icon class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Footer actions -->
    <div class="flex justify-end items-center gap-3 pt-2 border-t border-base-300 mt-2">
      <button type="button" class="btn btn-ghost btn-sm" @click=" handleCancel ">
        Cancel Changes
      </button>
      <button type="button" class="btn btn-primary btn-sm" @click=" handleCreate ">
        Create Product
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Trash2Icon, ImagePlusIcon, CloudUpload } from 'lucide-vue-next'

/* ---------- Inline icon components (no external icon dependency) ---------- */
// const ImageIcon = { template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5a2 2 0 0 0-2.8 0L5 19"/></svg>` }
// const UploadIcon = { template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/></svg>` }
// const XIcon = { template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>` }

/* ---------- Types ---------- */
interface AssetItem
{
  id: string
  name: string
  progress: number
  status: 'uploading' | 'waiting' | 'done' | 'error'
  previewUrl?: string
}

/* ---------- State ---------- */
const maxFiles = 50
const isDragging = ref( false )
const fileInput = ref<HTMLInputElement | null>( null )
const assets = ref<AssetItem[]>( [] )
const limitMessage = ref( '' )

/* ---------- File handling ---------- */
function addFiles ( files: FileList | File[] )
{
  const incoming = Array.from( files )
  const remaining = maxFiles - assets.value.length

  if ( incoming.length > remaining )
  {
    limitMessage.value = `You can only upload up to ${ maxFiles } images at once. ${ remaining > 0 ? `Added the first ${ remaining }.` : 'No more images can be added.'
      }`
  } else
  {
    limitMessage.value = ''
  }

  incoming.slice( 0, Math.max( remaining, 0 ) ).forEach( ( file ) =>
  {
    const id = `${ file.name }-${ Date.now() }-${ Math.random().toString( 36 ).slice( 2, 7 ) }`
    const previewUrl = file.type.startsWith( 'image/' ) ? URL.createObjectURL( file ) : undefined
    const item: AssetItem = { id, name: file.name, progress: 0, status: 'waiting', previewUrl }
    assets.value.push( item )
    simulateUpload( item )
  } )
}

function simulateUpload ( item: AssetItem )
{
  // Stagger start slightly so not all uploads visually begin at once
  setTimeout( () =>
  {
    item.status = 'uploading'
    const interval = setInterval( () =>
    {
      item.progress = Math.min( 100, item.progress + Math.round( Math.random() * 16 ) )
      if ( item.progress >= 100 )
      {
        item.progress = 100
        item.status = 'done'
        clearInterval( interval )
      }
    }, 350 )
  }, Math.random() * 600 )
}

function handleDrop ( e: DragEvent )
{
  isDragging.value = false
  if ( e.dataTransfer?.files?.length ) addFiles( e.dataTransfer.files )
}

function handleFileSelect ( e: Event )
{
  const target = e.target as HTMLInputElement
  if ( target.files?.length ) addFiles( target.files )
  target.value = ''
}

function removeAsset ( id: string )
{
  const asset = assets.value.find( ( a ) => a.id === id )
  if ( asset?.previewUrl ) URL.revokeObjectURL( asset.previewUrl )
  assets.value = assets.value.filter( ( a ) => a.id !== id )
}

/* ---------- Page actions ---------- */
function handleCancel ()
{
  assets.value.forEach( ( a ) => a.previewUrl && URL.revokeObjectURL( a.previewUrl ) )
  assets.value = []
  limitMessage.value = ''
}

function handleSave ()
{
  // Wire up to your save/persist endpoint
  console.log( 'Saving product with assets:', assets.value )
}

function handleCreate ()
{
  // Wire up to your create-product endpoint
  console.log( 'Creating product with assets:', assets.value )
}
</script>