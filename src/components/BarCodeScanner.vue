<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAllProduct } from '../services/productService'
import { submitBarcodeScan, type BarcodeScanRequest } from '../services/barcodeService'
import type { ProductResponse } from '../types/Product'
import {
  Camera,
  CameraOff,
  Scan,
  QrCode,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  CheckCircle2,
  ArrowLeft,
  Package,
  Search,
  AlertCircle,
  Copy,
  Send,
  Sparkles,
  X,
  ChevronDown
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()

// ---------- State ----------
const products = ref<ProductResponse[]>([])
const isLoadingProducts = ref(false)
const selectedProductId = ref<string>('')
const productSearchQuery = ref<string>('')
const isProductDropdownOpen = ref(false)

// Scanned barcodes list
const barcodeList = ref<string[]>([])
const manualBarcodeInput = ref<string>('')

// Scanner Camera State
const videoEl = ref<HTMLVideoElement | null>(null)
const isRunning = ref(false)
const cameraError = ref<string | null>(null)
const scanSuccessFlash = ref(false)
const focusPoint = ref<{ x: number; y: number } | null>(null)
const facingMode = ref<'environment' | 'user'>('environment')
const isTorchOn = ref(false)
const hasTorch = ref(false)
const zoomCaps = ref<{ min: number; max: number; step?: number } | null>(null)
const zoomValue = ref(1)

// Submission State
const isSubmitting = ref(false)
const submitSuccess = ref(false)
const submitMessage = ref<string | null>(null)
const submitError = ref<string | null>(null)

// UI Feedback
const toastMessage = ref<string | null>(null)
const copied = ref(false)

let mediaStream: MediaStream | null = null
let animationFrameId: number | null = null
let barcodeDetector: any = null
let zxingReader: any = null
let zxingControls: any = null

let lastScannedCode = ''
let lastScannedTime = 0

// ---------- Helpers ----------
function showToast(msg: string) {
  toastMessage.value = msg
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = null
  }, 2500)
}

function playBeep() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.12)
  } catch { }
}

function triggerHaptic() {
  if (navigator.vibrate) {
    navigator.vibrate([40])
  }
}

// Selected product computed
const selectedProduct = computed(() => {
  if (!selectedProductId.value) return null
  return products.value.find(p => p.id === selectedProductId.value) || null
})

// Filtered products list for search
const filteredProducts = computed(() => {
  const q = productSearchQuery.value.trim().toLowerCase()
  if (!q) return products.value
  return products.value.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.id.toLowerCase().includes(q) ||
    (p.categoryName && p.categoryName.toLowerCase().includes(q)) ||
    (p.brandName && p.brandName.toLowerCase().includes(q))
  )
})

// Current JSON payload preview matching user's spec
const payloadPreview = computed<BarcodeScanRequest>(() => ({
  productId: selectedProductId.value || 'b972dfed-96ad-42bb-bf5b-e0c08345ac89',
  barcode: barcodeList.value.length > 0 ? barcodeList.value : ['CA-001', 'AC-002', 'AC-003']
}))

// ---------- Barcode Queue Operations ----------
function addBarcode(code: string) {
  const clean = code.trim()
  if (!clean) return

  if (barcodeList.value.includes(clean)) {
    showToast(`Barcode "${clean}" already added`)
    return
  }

  barcodeList.value.push(clean)
  playBeep()
  triggerHaptic()

  // Visual scan flash
  scanSuccessFlash.value = true
  setTimeout(() => (scanSuccessFlash.value = false), 600)

  showToast(`Added: ${clean}`)
}

function removeBarcode(index: number) {
  const removed = barcodeList.value[index]
  barcodeList.value.splice(index, 1)
  showToast(`Removed ${removed}`)
}

function clearAllBarcodes() {
  if (barcodeList.value.length === 0) return
  barcodeList.value = []
  showToast('Cleared barcode queue')
}

function handleManualAdd() {
  if (!manualBarcodeInput.value.trim()) return
  addBarcode(manualBarcodeInput.value)
  manualBarcodeInput.value = ''
}

function selectProduct(p: ProductResponse) {
  selectedProductId.value = p.id
  isProductDropdownOpen.value = false
  productSearchQuery.value = ''
}

// ---------- Camera & Scanner Control ----------
async function acquireCameraStream(): Promise<MediaStream> {
  const constraints: MediaStreamConstraints = {
    audio: false,
    video: {
      facingMode: facingMode.value,
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    }
  }
  return await navigator.mediaDevices.getUserMedia(constraints)
}

async function checkTorchCapability(track: MediaStreamTrack) {
  try {
    const caps: any = track.getCapabilities ? track.getCapabilities() : {}
    hasTorch.value = !!caps.torch
    if (caps.zoom) {
      zoomCaps.value = { min: caps.zoom.min, max: caps.zoom.max, step: caps.zoom.step }
      const settings: any = track.getSettings ? track.getSettings() : {}
      zoomValue.value = settings.zoom || caps.zoom.min
    } else {
      zoomCaps.value = null
    }
  } catch {
    hasTorch.value = false
    zoomCaps.value = null
  }
}

async function toggleTorch() {
  const track = mediaStream?.getVideoTracks()[0]
  if (!track || !hasTorch.value) return
  try {
    isTorchOn.value = !isTorchOn.value
    await (track as any).applyConstraints({
      advanced: [{ torch: isTorchOn.value }]
    })
  } catch (err) {
    console.warn('Torch toggle failed:', err)
  }
}

async function toggleFacingMode() {
  facingMode.value = facingMode.value === 'environment' ? 'user' : 'environment'
  if (isRunning.value) {
    stopCamera()
    await startCamera()
  }
}

async function applyZoom() {
  const track = mediaStream?.getVideoTracks()[0]
  if (!track) return
  try {
    await (track as any).applyConstraints({
      advanced: [{ zoom: zoomValue.value }]
    })
  } catch (err) {
    console.warn('Zoom failed:', err)
  }
}

// Tap to focus reticle
function handleTapToFocus(e: MouseEvent) {
  if (!isRunning.value) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  focusPoint.value = { x: e.clientX - rect.left, y: e.clientY - rect.top }
  setTimeout(() => (focusPoint.value = null), 600)
}

// Process detected code with debounce
function onBarcodeDetected(code: string) {
  if (!code) return
  const now = Date.now()
  if (code === lastScannedCode && now - lastScannedTime < 1800) {
    return // debounce duplicate rapid frames
  }
  lastScannedCode = code
  lastScannedTime = now
  addBarcode(code)
}

// Native BarcodeDetector loop
async function startNativeDetector() {
  try {
    const formats = [
      'code_128',
      'code_39',
      'ean_13',
      'ean_8',
      'upc_a',
      'upc_e',
      'qr_code',
      'data_matrix',
      'itf',
      'codabar'
    ]
    barcodeDetector = new (window as any).BarcodeDetector({ formats })
  } catch {
    barcodeDetector = new (window as any).BarcodeDetector()
  }

  const loop = async () => {
    if (!isRunning.value || !videoEl.value) return
    try {
      if (videoEl.value.readyState >= 2) {
        const barcodes = await barcodeDetector.detect(videoEl.value)
        for (const item of barcodes) {
          if (item && item.rawValue) {
            onBarcodeDetected(item.rawValue)
          }
        }
      }
    } catch {
      // frame decode error is non-fatal
    }
    if (isRunning.value) {
      animationFrameId = requestAnimationFrame(loop)
    }
  }
  animationFrameId = requestAnimationFrame(loop)
}

// Fallback ZXing scanner
function loadZXing(): Promise<any> {
  return new Promise((resolve, reject) => {
    if ((window as any).ZXingBrowser) {
      resolve((window as any).ZXingBrowser)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js'
    script.onload = () => resolve((window as any).ZXingBrowser)
    script.onerror = reject
    document.head.appendChild(script)
  })
}

async function startZXingFallback() {
  const ZXingBrowser = await loadZXing()
  zxingReader = new ZXingBrowser.BrowserMultiFormatReader()
  zxingControls = await zxingReader.decodeFromStream(
    mediaStream,
    videoEl.value,
    (result: any) => {
      if (result) {
        const text = result.getText ? result.getText() : result.text
        if (text) onBarcodeDetected(text)
      }
    }
  )
}

// Start Camera stream
async function startCamera() {
  if (isRunning.value) return
  cameraError.value = null

  try {
    mediaStream = await acquireCameraStream()
    if (videoEl.value) {
      videoEl.value.srcObject = mediaStream
      await videoEl.value.play()
    }

    const track = mediaStream.getVideoTracks()[0]
    if (track) await checkTorchCapability(track)

    isRunning.value = true

    if ('BarcodeDetector' in window) {
      await startNativeDetector()
    } else {
      await startZXingFallback()
    }
  } catch (err: any) {
    console.error('Camera startup failed:', err)
    cameraError.value = err?.message || 'Unable to access camera. Check device permissions.'
    isRunning.value = false
  }
}

// Stop Camera stream
function stopCamera() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  if (zxingControls) {
    try {
      zxingControls.stop()
    } catch { }
    zxingControls = null
    zxingReader = null
  }

  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop())
    mediaStream = null
  }
  if (videoEl.value) {
    videoEl.value.srcObject = null
  }

  isRunning.value = false
  isTorchOn.value = false
  hasTorch.value = false
  zoomCaps.value = null
}

// ---------- API Submission (/barCodeScan) ----------
async function handleSubmit() {
  if (!selectedProductId.value) {
    showToast('Please select a product first')
    return
  }
  if (barcodeList.value.length === 0) {
    showToast('Please scan or enter at least one barcode')
    return
  }

  isSubmitting.value = true
  submitError.value = null
  submitMessage.value = null

  const payload: BarcodeScanRequest = {
    productId: selectedProductId.value,
    barcode: [...barcodeList.value]
  }

  try {
    const res = await submitBarcodeScan(payload)
    submitSuccess.value = true
    submitMessage.value = res?.message || 'Barcodes assigned successfully!'
    showToast('Barcodes successfully submitted!')
    // Keep camera running or reset queue if preferred
  } catch (err: any) {
    console.error('Failed to submit /barCodeScan:', err)
    submitError.value = err?.message || 'Failed to submit barcodes. Please check network and retry.'
  } finally {
    isSubmitting.value = false
  }
}

function handleDoneSuccess() {
  submitSuccess.value = false
  submitMessage.value = null
  barcodeList.value = []
}

// Copy JSON Payload
async function copyPayload() {
  try {
    await navigator.clipboard.writeText(JSON.stringify(payloadPreview.value, null, 2))
    copied.value = true
    showToast('JSON payload copied!')
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    showToast('Failed to copy')
  }
}

// Fetch products for selector
async function loadProducts() {
  isLoadingProducts.value = true
  try {
    const res = await getAllProduct()
    const list = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(res)
        ? res
        : Array.isArray((res as any)?.content)
          ? (res as any).content
          : []
    products.value = list

    // Check if productId is in query param
    const queryPid = route.query.productId as string
    if (queryPid) {
      selectedProductId.value = queryPid
    } else if (list.length > 0 && !selectedProductId.value) {
      selectedProductId.value = list[0].id
    }
  } catch (err) {
    console.warn('Could not load products:', err)
  } finally {
    isLoadingProducts.value = false
  }
}

onMounted(async () => {
  await loadProducts()
  // Automatically start camera for instant scanner experience
  await startCamera()
})

onUnmounted(() => {
  stopCamera()
})
</script>

<template>
  <div class="p-4 md:p-6 mx-auto space-y-6">

    <!-- Toast Notification -->
    <div v-if="toastMessage" class="toast toast-top toast-end z-50">
      <div
        class="alert alert-info bg-slate-900 text-white shadow-xl text-sm py-2 px-4 rounded-xl flex items-center gap-2">
        <Check aria-hidden="true" class="w-4 h-4 text-emerald-400" />
        <span>{{ toastMessage }}</span>
      </div>
    </div>

    <!-- Header Section -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div class="flex items-center gap-3">
        <button @click="router.back()" aria-label="Back to previous page"
          class="btn btn-ghost btn-circle btn-sm text-slate-500 hover:text-slate-800 hover:bg-slate-100" title="Back">
          <ArrowLeft class="w-5 h-5" aria-hidden="true" />
        </button>
        <div>
          <div class="flex items-center gap-2.5">
            <h1 class="text-[16px] sm:text-3xl font-extrabold text-slate-800 tracking-tight">
              Product Barcode Scanner
            </h1>
            <!-- <span class="badge badge-sm bg-emerald-50 text-emerald-700 border-emerald-200 font-mono text-[11px] font-semibold">
              POST /barCodeScan
            </span> -->
          </div>
          <p class="text-slate-500 text-[14px] mt-0.5">
            Scan multiple barcodes via camera or input codes manually to assign them to products.
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button v-if="!isRunning" @click="startCamera" aria-label="Start Camera"
          class="btn bg-green-500 hover:bg-green-600 text-white btn-sm sm:btn-md gap-2 rounded-md">
          <Camera class="w-4 h-4" aria-hidden="true" />
          <span>Start Camera</span>
        </button>
        <button v-else @click="stopCamera" aria-label="Stop Camera" class="btn btn-error btn-outline btn-sm sm:btn-md gap-2 rounded-md">
          <CameraOff class="w-4 h-4" aria-hidden="true" />
          <span>Stop Camera</span>
        </button>
      </div>
    </div>

    <!-- Main Grid: Camera Scanner (Left) & Product / Barcode Queue (Right) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- LEFT COLUMN: Sleek Camera Scanner (7 cols) -->
      <div class="lg:col-span-7 space-y-4">

        <!-- CAMERA VIEWPORT -->
        <div class="card bg-slate-900 border border-slate-800 overflow-hidden rounded-3xl relative">

          <!-- Viewport Box -->
          <div id="camera-container"
            class="relative w-full h-90 sm:h-110 bg-black flex items-center justify-center overflow-hidden cursor-crosshair select-none"
            @click="handleTapToFocus">
            <!-- Live HTML5 Video Stream -->
            <video ref="videoEl" v-show="isRunning" class="absolute inset-0 w-full h-full object-cover" autoplay muted
              playsinline />

            <!-- Placeholder when camera stopped -->
            <div v-if="!isRunning"
              class="flex flex-col items-center justify-center text-slate-400 p-6 text-center space-y-3 z-10">
              <div
                class="w-16 h-16 rounded-3xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300 shadow-inner">
                <Camera class="w-8 h-8" aria-hidden="true" />
              </div>
              <div>
                <p class="text-base font-bold text-white">Camera is currently paused</p>
                <p class="text-xs text-slate-400 mt-1 max-w-xs">
                  {{ cameraError || 'Tap "Start Camera" to scan 1D/2D barcodes (Code 128, QR, EAN, etc.)' }}
                </p>
              </div>
              <button @click="startCamera"
                class="btn btn-md bg-green-500 hover:bg-green-600 text-white rounded-md gap-2 mt-2 px-4" aria-label="Start Camera">
                <Camera class="w-4 h-4" aria-hidden="true" />
                <span>Activate Camera</span>
              </button>
            </div>

            <!-- SCANNING OVERLAY (Only visible when active) -->
            <template v-if="isRunning">
              <!-- Vignette Frosted Darkening Mask Outside Reticle -->
              <div class="absolute inset-0 pointer-events-none bg-radial-gradient"></div>

              <!-- Reticle Scanner Box -->
              <div
                class="relative w-64 sm:w-80 h-44 sm:h-52 rounded-md border transition-all duration-200 z-10 pointer-events-none flex items-center justify-center"
                :class="scanSuccessFlash ? 'border-green-500 bg-green-500' : 'border-white/30 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">
                <!-- Glowing Corners -->
                <span
                  class="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 rounded-tl-xl border-green-500"></span>
                <span
                  class="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 rounded-tr-xl border-green-500"></span>
                <span
                  class="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 rounded-bl-xl border-green-500"></span>
                <span
                  class="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 rounded-br-xl border-green-500"></span>

                <!-- Animated Laser Scan Line -->
                <div
                  class="absolute left-2 right-2 h-0.5 bg-linear-to-r from-transparent via-green-500 to-transparent laser-line shadow-[0_0_8px_#34d399]">
                </div>

                <!-- Center Crosshair Target -->
                <div class="w-3 h-3 border-t border-l border-white/40"></div>
              </div>

              <!-- Tap to Focus Reticle -->
              <div v-if="focusPoint"
                class="absolute w-12 h-12 border-2 border-yellow-400 rounded-full pointer-events-none z-30 focus-ping"
                :style="{ left: focusPoint.x + 'px', top: focusPoint.y + 'px', transform: 'translate(-50%, -50%)' }">
              </div>

              <!-- Camera Controls Header Overlay -->
              <div class="absolute top-4 inset-x-4 flex items-center justify-between z-20 pointer-events-auto">
                <div
                  class="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-xs text-white">
                  <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                  <span class="font-medium">Live Scanner</span>
                </div>

                <div class="flex items-center gap-2">
                  <!-- Flashlight Toggle -->
                  <button v-if="hasTorch" @click="toggleTorch" type="button" aria-label="Toggle Flashlight"
                    class="btn btn-circle btn-sm bg-slate-900/80 backdrop-blur-md border border-white/10 text-white hover:bg-slate-800"
                    :class="{ 'text-yellow-400 border-yellow-400/50': isTorchOn }" title="Toggle Flashlight">
                    <Flashlight v-if="!isTorchOn" class="w-4 h-4" aria-hidden="true" />
                    <FlashlightOff v-else class="w-4 h-4"  aria-hidden="true"/>
                  </button>

                  <!-- Flip Camera (Front/Rear) -->
                  <button @click="toggleFacingMode" aria-label="Switch Camera" type="button"
                    class="btn btn-circle btn-sm bg-slate-900/80 backdrop-blur-md border border-white/10 text-white hover:bg-slate-800"
                    title="Switch Camera">
                    <RefreshCw class="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <!-- Scan Prompt Hint Overlay -->
              <div class="absolute bottom-4 inset-x-0 flex justify-center z-20 pointer-events-none">
                <div
                  class="bg-slate-900/85 backdrop-blur-md text-slate-200 text-xs px-4 py-1.5 rounded-full border border-white/10 shadow-lg flex items-center gap-2">
                  <Scan aria-hidden="true" class="w-3.5 h-3.5 text-green-400 animate-pulse" />
                  <span>Align barcode inside the glowing reticle</span>
                </div>
              </div>
            </template>
          </div>

          <!-- Zoom Slider (If Supported by hardware) -->
          <div v-if="isRunning && zoomCaps"
            class="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center gap-3">
            <span class="text-xs text-slate-400 font-medium">Zoom</span>
            <input type="range" :min="zoomCaps.min" :max="zoomCaps.max" :step="zoomCaps.step || 0.1"
              v-model.number="zoomValue" @input="applyZoom" class="range range-xs range-primary flex-1" />
            <span class="text-xs font-mono text-slate-300 w-8 text-right">{{ zoomValue.toFixed(1) }}x</span>
          </div>
        </div>

        <!-- MANUAL BARCODE ENTRY BOX -->
        <div class="card bg-gray-50 border border-slate-100 shadow-sm p-4 rounded-md space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <QrCode aria-hidden="true" class="w-4 h-4 text-slate-500" />
              <span>Manual Barcode Input</span>
            </div>
            <span class="text-[14px] text-slate-400">Can't scan? Type code directly</span>
          </div>

          <div class="flex items-center gap-2">
            <input aria-label="Barcode" v-model="manualBarcodeInput" @keyup.enter="handleManualAdd" type="text"
              placeholder="e.g. CA-001 or AC-002"
              class="input input-sm sm:input-md input-bordered w-full rounded-md text-[14px] focus:border-success focus:ring-1 focus:ring-success" />
            <button @click="handleManualAdd" type="button" aria-label="Add Barcode"
              class="btn btn-md sm:btn-md bg-green-500 hover:bg-green-600 text-white rounded-md gap-1.5 px-4">
              <Plus class="w-4 h-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>

      </div>

      <!-- RIGHT COLUMN: Product Selector & Scanned Queue (5 cols) -->
      <div class="lg:col-span-5 space-y-4">

        <!-- 1. PRODUCT SELECTOR CARD -->
        <div class="card bg-gray-50 border border-slate-100 p-6 rounded-md space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div class="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Package aria-hidden="true" class="w-4 h-4 text-green-500" />
              <span>Target Product</span>
            </div>
            <span class="text-xs text-slate-400">Step 1</span>
          </div>

          <!-- Product Picker Dropdown -->
          <div class="relative">
            <label class="block text-xs font-bold text-slate-600 mb-1.5">Select Product *</label>

            <div @click="isProductDropdownOpen = !isProductDropdownOpen"
              class="border border-slate-200 hover:border-slate-300 rounded-md p-3 bg-slate-50/60 cursor-pointer flex items-center justify-between gap-3 transition-colors">
              <div v-if="selectedProduct" class="flex items-center gap-3 min-w-0">
                <div
                  class="w-10 h-10 rounded-xl bg-gray-50 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                  <img
                    v-if="selectedProduct.thumbnail || (selectedProduct.productImages && selectedProduct.productImages[0]?.url)"
                    :src="selectedProduct.thumbnail || selectedProduct.productImages[0]?.url"
                    :alt="selectedProduct.name" class="w-full h-full object-cover" />
                  <Package aria-hidden="true" v-else class="w-5 h-5 text-slate-400" />
                </div>
                <div class="min-w-0">
                  <p class="font-bold text-slate-800 text-sm truncate">{{ selectedProduct.name }}</p>
                  <p class="text-xs text-slate-400 truncate font-mono">ID: {{ selectedProduct.id.slice(0, 14) }}...</p>
                </div>
              </div>
              <div v-else class="text-slate-400 text-sm">
                {{ isLoadingProducts ? 'Loading products...' : 'Choose a product to assign barcodes' }}
              </div>
              <ChevronDown aria-hidden="true" class="w-4 h-4 text-slate-400 shrink-0 transition-transform"
                :class="{ 'rotate-180': isProductDropdownOpen }" />
            </div>

            <!-- Dropdown Menu -->
            <div v-if="isProductDropdownOpen"
              class="absolute top-full left-0 right-0 mt-2 bg-gray-50 border border-slate-100 rounded-2xl shadow-xl z-50 p-2 space-y-2 max-h-72 overflow-y-auto">
              <div class="relative">
                <Search aria-hidden="true" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input aria-label="Search products by name or ID" v-model="productSearchQuery" type="text" placeholder="Search product by name or ID..."
                  class="input input-md sm:input-sm input-bordered w-full pl-9 rounded-md text-[16px]" />
              </div>

              <div class="space-y-1">
                <div v-for="p in filteredProducts" :key="p.id" @click="selectProduct(p)"
                  class="flex items-center gap-4 p-2 rounded-md hover:bg-slate-50 cursor-pointer transition-colors"
                  :class="{ 'bg-emerald-50/70 border border-emerald-200': p.id === selectedProductId }">
                  <div
                    class="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    <img v-if="p.thumbnail || (p.productImages && p.productImages[0]?.url)"
                      :src="p.thumbnail || p.productImages[0]?.url" fetchpriority="high" class="w-full h-full object-cover" />
                    <Package aria-hidden="true" v-else class="w-4 h-4 text-slate-400" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="text-xs font-bold text-slate-800 truncate">{{ p.name }}</p>
                    <p class="text-[10px] text-slate-400 font-mono truncate">{{ p.id }}</p>
                  </div>
                  <Check aria-hidden="true" v-if="p.id === selectedProductId" class="w-4 h-4 text-emerald-600 shrink-0" />
                </div>

                <div v-if="filteredProducts.length === 0" class="text-center py-4 text-xs text-slate-400">
                  No products found.
                </div>
              </div>
            </div>
          </div>

          <!-- Or Manual Product ID input -->
          <div class="pt-1 hidden">
            <div class="flex items-center justify-between text-[14px] text-slate-400 mb-1">
              <span>Product ID (UUID):</span>
              <button type="button" aria-label="Clear Product ID" v-if="selectedProductId" @click="selectedProductId = ''" class="text-primary hover:underline">
                Clear
              </button>
            </div>
            <input aria-label="Product ID" v-model="selectedProductId" type="text" placeholder="e.g. b972dfed-96ad-42bb-bf5b-e0c08345ac89"
              class="input input-sm w-full rounded-md hidden text-xs focus:border-success focus:ring-1 focus:ring-success" />
          </div>
        </div>

        <!-- 2. SCANNED BARCODES QUEUE CARD -->
        <div class="card bg-gray-50 border border-slate-100 p-6 rounded-md space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div class="flex items-center gap-2">
              <span class="text-sm font-bold text-slate-800">Scanned Barcodes</span>
              <span class="badge badge-sm font-bold"
                :class="barcodeList.length > 0 ? 'bg-green-500 text-white' : 'badge-ghost text-slate-400'">
                {{ barcodeList.length }}
              </span>
            </div>

            <button v-if="barcodeList.length > 0" @click="clearAllBarcodes" type="button" aria-label="Clear All Barcodes"
              class="btn btn-ghost btn-xs text-slate-400 hover:text-error gap-1">
              <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <!-- Empty State -->
          <div v-if="barcodeList.length === 0"
            class="py-8 px-4 border-2 border-dashed border-slate-100 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 text-slate-400">
            <QrCode aria-hidden="true" class="w-8 h-8 text-slate-300" />
            <p class="text-sm font-medium text-slate-600">No barcodes scanned yet</p>
            <p class="text-[14px] text-slate-400">
              Point camera at product barcodes or enter them above.
            </p>
          </div>

          <!-- Barcode Chips Grid -->
          <div v-else class="space-y-2 max-h-56 overflow-y-auto pr-1">
            <div v-for="(code, idx) in barcodeList" :key="code + idx"
              class="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl hover:border-slate-200 transition-colors group">
              <div class="flex items-center gap-2.5 min-w-0">
                <span
                  class="w-5 h-5 rounded-full bg-green-100 text-emerald-700 text-[14px] flex items-center justify-center font-bold shrink-0">
                  {{ idx + 1 }}
                </span>
                <span class="font-mono text-xs font-bold text-slate-800 truncate">{{ code }}</span>
              </div>

              <button @click="removeBarcode(idx)" type="button" aria-label="Remove barcode"
                class="btn btn-circle btn-ghost btn-xs text-slate-400 hover:text-error hover:bg-error/10">
                <X class="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <!-- SUBMIT ACTION BUTTON -->
          <div class="pt-2">
            <button @click="handleSubmit" type="submit" aria-label="Handle submit" :disabled="isSubmitting || !selectedProductId || barcodeList.length === 0"
              class="btn bg-green-500 hover:bg-green-600 text-white w-full rounded-md hover:shadow-green-500/25 transition-all text-sm gap-2">
              <RefreshCw aria-hidden="true" v-if="isSubmitting" class="w-4 h-4 animate-spin" />
              <Send v-else class="w-4 h-4" aria-hidden="true" />
              <span>
                {{ isSubmitting ? 'Submitting to /barCodeScan...' : `Assign ${barcodeList.length} Barcode(s)` }}
              </span>
            </button>

            <!-- Error Banner -->
            <div v-if="submitError"
              class="alert bg-red-50 border border-red-200 text-red-800 text-xs py-2.5 px-3 rounded-xl flex items-center gap-2 mt-3">
              <AlertCircle aria-hidden="true" class="w-4 h-4 text-red-600 shrink-0" />
              <span>{{ submitError }}</span>
            </div>
          </div>
        </div>
        <!-- <div class="collapse collapse-arrow bg-gray-50 border border-slate-100 shadow-sm rounded-3xl">
          <input type="checkbox" />
          <div class="collapse-title text-xs font-bold text-slate-700 flex items-center gap-2">
            <Sparkles aria-hidden="true" class="w-3.5 h-3.5 text-[#14A44D]" />
            <span>API Request Preview ({ "productId", "barcode": [...] })</span>
          </div>
          <div class="collapse-content text-xs space-y-2">
            <div class="flex items-center justify-between pb-1">
              <span class="text-[11px] text-slate-400 font-mono">POST {{ route.path ? '/barCodeScan' : '' }}</span>
              <button @click="copyPayload" class="btn btn-ghost btn-xs text-slate-500 hover:text-primary gap-1">
                <Check aria-hidden="true" v-if="copied" class="w-3 h-3 text-emerald-500" />
                <Copy aria-hidden="true" v-else class="w-3 h-3" />
                <span>{{ copied ? 'Copied' : 'Copy JSON' }}</span>
              </button>
            </div>
            <pre class="p-3 bg-slate-900 text-emerald-300 rounded-xl text-[11px] font-mono overflow-x-auto select-all">{{ JSON.stringify(payloadPreview, null, 2) }}</pre>
          </div>
        </div> -->
      </div>
    </div>
    <!-- SUCCESS MODAL -->
    <div v-if="submitSuccess" class="modal modal-open">
      <div class="modal-box max-w-sm bg-gray-50 p-6 rounded-3xl text-center space-y-4 shadow-2xl">
        <div
          class="w-16 h-16 rounded-full bg-green-400 text-green-500 flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle2 class="w-8 h-8" aria-hidden="true" />
        </div>

        <div>
          <h3 class="font-extrabold text-lg text-slate-800">Scan Complete!</h3>
          <p class="text-xs text-slate-500 mt-1">
            {{ submitMessage || 'Barcodes have been successfully assigned to the product.' }}
          </p>
        </div>

        <div class="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-left space-y-1">
          <p class="text-[11px] text-slate-400 font-bold uppercase">Submitted Barcodes:</p>
          <div class="flex flex-wrap gap-1">
            <span v-for="b in barcodeList" :key="b" class="badge badge-sm font-mono bg-gray-50 border border-slate-200">
              {{ b }}
            </span>
          </div>
        </div>

        <div class="flex items-center justify-center gap-3 pt-2">
          <button @click="handleDoneSuccess" type="button" aria-label="Continue Scanning"
            class="btn bg-green-500 hover:bg-green-600 text-white btn-sm rounded-md px-6">
            Continue Scanning
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* Laser Scanning Line Animation */
.laser-line {
  animation: laserSweep 2s ease-in-out infinite alternate;
}

@keyframes laserSweep {
  0% {
    top: 8%;
  }

  100% {
    top: 92%;
  }
}

/* Tap to focus reticle ping */
.focus-ping {
  animation: focusPulse 0.5s ease-out;
}

@keyframes focusPulse {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.4);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}

/* Darkened vignette around camera view */
.bg-radial-gradient {
  background: radial-gradient(circle at center, transparent 35%, rgba(0, 0, 0, 0.65) 90%);
}
</style>