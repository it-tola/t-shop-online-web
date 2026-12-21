<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useProductStore } from '../stores/product.store'
import { useAuthStore } from '../stores/auth.store'
import { findProductByBarcode } from '../services/barcodeService'
import { getAllProduct } from '../services/productService'
import { payWayService } from '../services/abaService'
import type { PayWayPurchaseRequest } from '../types/aba'
import { createOrder } from '../services/orderItemService'
import { payByCash } from '../services/generateQrService'
import QRCode from 'qrcode'
import JsBarcode from 'jsbarcode' // npm i jsbarcode
import khqrLogo from '../assets/KHQR_Logo.svg.webp'
import {
  Camera,
  CameraOff,
  Scan,
  QrCode,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  Plus,
  Minus,
  Trash2,
  Check,
  CheckCircle2,
  DollarSign,
  CreditCard,
  Banknote,
  Printer,
  X,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
  ShoppingCart,
  User,
  Phone,
  Receipt,
  Clock,
  Smartphone,
  ExternalLink,
  Download
} from 'lucide-vue-next'

const productStore = useProductStore()
const authStore = useAuthStore()

// Tax & Discount constants
const DISCOUNT_RATE = 0.0
const TAX_RATE = 0.0

// Labels follow the real rates, so the receipt never shows a wrong percentage
const discountLabel = `${Math.round(DISCOUNT_RATE * 100)}%`
const taxLabel = `${Math.round(TAX_RATE * 100)}%`

// Item in the sales report list
interface ScannedSaleItem {
  id: string
  productId: string
  name: string
  barcode: string
  status: string
  price: number
  quantity: number
  thumbnail?: string
}

const scannedItems = ref<ScannedSaleItem[]>([])
const lastScannedItem = ref<ScannedSaleItem | null>(null)

// Manual Barcode Input
const barcodeInput = ref('')
const isSearching = ref(false)

// Toast feedback
const toastMessage = ref<string | null>(null)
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
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.12)
  } catch { }
}

function triggerHaptic() {
  if (navigator.vibrate) {
    navigator.vibrate([45])
  }
}

// Totals Calculation
const subtotal = computed(() => {
  return scannedItems.value.reduce((sum, item) => sum + item.price * item.quantity, 0)
})

const discount = computed(() => {
  return subtotal.value * DISCOUNT_RATE
})

const tax = computed(() => {
  return (subtotal.value - discount.value) * TAX_RATE
})

const grandTotal = computed(() => {
  return Number(Math.max(0, subtotal.value - discount.value + tax.value).toFixed(2))
})

const totalUnitsCount = computed(() => {
  return scannedItems.value.reduce((sum, item) => sum + item.quantity, 0)
})

// ---------- Scan & Lookup (/barCodeScan/find/{barcode}) ----------
async function handleScanBarcode(barcode: string) {
  const clean = barcode.trim()
  if (!clean) return

  isSearching.value = true
  try {
    const res = await findProductByBarcode(clean)
    if (res && res.data) {
      const data = res.data
      const code = (data.barcode && data.barcode[0]) || clean

      // The barcode endpoint identifies the product but does not include pricing.
      // Ensure the catalog has loaded, then resolve by ID (preferred) or name.
      // Fetch a fresh catalog when empty. The shared store can be empty on this
      // route, and silently using a fallback price makes the sale incorrect.
      if (!productStore.productResponse.length) {
        const catalog = await getAllProduct()
        productStore.setProductResponse(catalog.data || [])
      }
      const productName = String(data.productName || '').trim().toLocaleLowerCase()
      let matched = productStore.productResponse.find((p) => p.id === data.productId)
      if (!matched && productName) {
        matched = productStore.productResponse.find(
          (p) => String(p.name || '').trim().toLocaleLowerCase() === productName
        )
      }
      // If getAllProduct is paginated or excludes this product, use the product
      // search endpoint as a fallback and retain its exact ID match.
      if (!matched) {
        const searchResult = await productStore.handleFilterProducts(data.productName)
        const candidates = searchResult?.content || []
        const product = candidates.find((p) => p.id === data.productId) || candidates.find(
          (p) => String(p.name || '').trim().toLocaleLowerCase() === productName
        )
        if (product) {
          matched = {
            ...product,
            message: '',
            barCode: undefined,
            discountPrice: product.discountPrice ?? undefined,
            description: product.description || '',
            availableStock: product.availableStock || 0,
            brandId: product.brandId || '',
            brandName: product.brandName || '',
            colourIds: product.colourIds || [],
            colourDto: product.colourDto || [],
            productImages: product.productImages || [],
            categoryId: product.categoryId || '',
            categoryName: product.categoryName || '',
            isActive: product.isActive ?? true,
            createdDate: product.createdDate || '',
            updatedAt: product.updatedAt || ''
          }
        }
      }
      const rawPrice = matched?.discountPrice != null && Number(matched.discountPrice) > 0
        ? matched.discountPrice
        : matched?.salePrice
      const unitPrice = Number(rawPrice)
      if (!matched || !Number.isFinite(unitPrice) || unitPrice < 0) {
        showToast(`Price not found for ${data.productName || clean}. Refresh products and try again.`)
        return false
      }
      const thumb = matched?.thumbnail || matched?.productImages?.[0]?.url

      // Check if already in scanned list
      const existingIdx = scannedItems.value.findIndex(
        (it) => it.barcode === code || (data.productId && it.productId === data.productId)
      )

      if (existingIdx !== -1) {
        scannedItems.value[existingIdx].quantity += 1
        lastScannedItem.value = scannedItems.value[existingIdx]
        showToast(`Increased quantity: ${data.productName} (x${scannedItems.value[existingIdx].quantity})`)
      } else {
        const newItem: ScannedSaleItem = {
          id: data.id || `${data.productId}-${Date.now()}`,
          productId: data.productId,
          name: data.productName,
          barcode: code,
          status: data.status || 'unsold',
          price: unitPrice,
          quantity: 1,
          thumbnail: thumb
        }
        scannedItems.value.push(newItem)
        lastScannedItem.value = newItem
        showToast(`Added: ${data.productName}`)
      }

      playBeep()
      triggerHaptic()
      return true
    } else {
      showToast(`No product found for barcode: ${clean}`)
      return false
    }
  } catch (err: any) {
    console.error('Barcode find failed:', err)
    showToast(`Barcode "${clean}" not found`)
    return false
  } finally {
    isSearching.value = false
  }
}

// Manual Barcode Submit (Keyboard or USB scanner gun)
async function submitManualBarcode() {
  if (!barcodeInput.value.trim()) return
  const code = barcodeInput.value.trim()
  const ok = await handleScanBarcode(code)
  if (ok) {
    barcodeInput.value = ''
  }
}

// Quantity Stepper
function updateItemQuantity(index: number, delta: number) {
  const item = scannedItems.value[index]
  if (!item) return
  const next = item.quantity + delta
  if (next <= 0) {
    removeItem(index)
  } else {
    item.quantity = next
  }
}

function removeItem(index: number) {
  const removed = scannedItems.value[index]
  scannedItems.value.splice(index, 1)
  if (lastScannedItem.value?.barcode === removed.barcode) {
    lastScannedItem.value = scannedItems.value[scannedItems.value.length - 1] || null
  }
  showToast(`Removed "${removed.name}"`)
}

function clearAllScanned() {
  if (scannedItems.value.length === 0) return
  scannedItems.value = []
  lastScannedItem.value = null
  showToast('Cleared all items')
}

// ---------- CAMERA SCANNER IMPLEMENTATION ----------
const videoEl = ref<HTMLVideoElement | null>(null)
const isCameraRunning = ref(false)
const cameraError = ref<string | null>(null)
const hasTorch = ref(false)
const isTorchOn = ref(false)
const facingMode = ref<'environment' | 'user'>('environment')
const scanFlash = ref(false)

let mediaStream: MediaStream | null = null
let animationFrameId: number | null = null
let barcodeDetector: any = null
let zxingReader: any = null
let zxingControls: any = null
let lastScannedCode = ''
let lastScannedTime = 0

async function startCamera() {
  if (isCameraRunning.value) return
  cameraError.value = null

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: facingMode.value,
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    })

    if (videoEl.value) {
      videoEl.value.srcObject = mediaStream
      await videoEl.value.play()
    }

    const track = mediaStream.getVideoTracks()[0]
    if (track) {
      const caps: any = track.getCapabilities ? track.getCapabilities() : {}
      hasTorch.value = !!caps.torch
    }

    isCameraRunning.value = true

    if ('BarcodeDetector' in window) {
      await startNativeDetector()
    } else {
      await startZXingFallback()
    }
  } catch (err: any) {
    console.error('Camera startup error:', err)
    cameraError.value = err?.message || 'Unable to access camera.'
    isCameraRunning.value = false
  }
}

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
    mediaStream.getTracks().forEach((t) => t.stop())
    mediaStream = null
  }
  if (videoEl.value) {
    videoEl.value.srcObject = null
  }
  isCameraRunning.value = false
  isTorchOn.value = false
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
    console.warn('Torch failed:', err)
  }
}

async function toggleFacingMode() {
  facingMode.value = facingMode.value === 'environment' ? 'user' : 'environment'
  if (isCameraRunning.value) {
    stopCamera()
    await startCamera()
  }
}

async function onCodeDetected(code: string) {
  if (!code) return
  const now = Date.now()
  if (code === lastScannedCode && now - lastScannedTime < 2000) {
    return // debounce continuous frames
  }
  lastScannedCode = code
  lastScannedTime = now

  scanFlash.value = true
  setTimeout(() => (scanFlash.value = false), 500)

  await handleScanBarcode(code)
}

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
      'data_matrix'
    ]
    barcodeDetector = new (window as any).BarcodeDetector({ formats })
  } catch {
    barcodeDetector = new (window as any).BarcodeDetector()
  }

  const loop = async () => {
    if (!isCameraRunning.value || !videoEl.value) return
    try {
      if (videoEl.value.readyState >= 2) {
        const barcodes = await barcodeDetector.detect(videoEl.value)
        for (const item of barcodes) {
          if (item && item.rawValue) {
            onCodeDetected(item.rawValue)
          }
        }
      }
    } catch { }
    if (isCameraRunning.value) {
      animationFrameId = requestAnimationFrame(loop)
    }
  }
  animationFrameId = requestAnimationFrame(loop)
}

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
        if (text) onCodeDetected(text)
      }
    }
  )
}

// ---------- PAYMENT MODAL STATE ----------
type PaymentMethod = 'CASH' | 'KHQR' | 'CARD' | 'ABA PayWay'
const isPaymentModalOpen = ref(false)
const selectedPaymentMethod = ref<PaymentMethod>('CASH')
const customerName = ref('Walk-in Customer')
const customerPhone = ref('')
const cashReceived = ref<number>(0)
const cardRefNo = ref('')

// Currency & Exchange Rate (Cambodia POS standard rate: 4,100 KHR / 1 USD)
const KHR_RATE = 4100
const grandTotalKHR = computed(() => Math.round(grandTotal.value * KHR_RATE))

// ABA KHQR State
const activeOrderId = ref('')
const activeBackendOrder = ref<Awaited<ReturnType<typeof createOrder>>['data'] | null>(null)
const isSubmittingPayment = ref(false)
const activeTranId = ref('')
const khqrString = ref('')
const khqrDataUrl = ref('')
const qrDeeplink = ref('')
const isGeneratingQr = ref(false)
const isCheckingPayment = ref(false)
const qrTimeLeft = ref(180)
const recordedTranId = ref('')

let qrTimer: ReturnType<typeof setInterval> | null = null
let pollingTimer: ReturnType<typeof setInterval> | null = null

const formattedQrTime = computed(() => {
  const m = Math.floor(qrTimeLeft.value / 60)
  const s = qrTimeLeft.value % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
})

const quickCashSuggestions = computed(() => {
  const t = Math.ceil(grandTotal.value)
  return [t, Math.ceil(t / 10) * 10, Math.ceil(t / 20) * 20, 50, 100].filter(
    (v, i, a) => v >= t && a.indexOf(v) === i
  )
})

const changeDue = computed(() => {
  if (selectedPaymentMethod.value !== 'CASH') return 0
  const diff = (cashReceived.value || 0) - grandTotal.value
  return diff > 0 ? diff : 0
})

const changeDueKHR = computed(() => Math.round(changeDue.value * KHR_RATE))

const isPaymentValid = computed(() => {
  if (selectedPaymentMethod.value === 'CASH') {
    return (cashReceived.value || 0) >= grandTotal.value
  }
  return true
})

// Cashier name shown on the receipt (falls back to "Admin POS" when no user)
const cashierName = computed(() => {
  const first = authStore.user?.firstName ?? ''
  const last = authStore.user?.lastName ?? ''
  return `${first} ${last}`.trim() || 'Admin POS'
})

function stopQrTimer() {
  if (qrTimer) {
    clearInterval(qrTimer)
    qrTimer = null
  }
}

function startQrTimer() {
  stopQrTimer()
  qrTimeLeft.value = 180
  qrTimer = setInterval(() => {
    if (qrTimeLeft.value <= 1) {
      qrTimeLeft.value = 0
      stopQrTimer()
      stopPollingPayment()
      showToast('KHQR session expired. Please regenerate.')
    } else {
      qrTimeLeft.value--
    }
  }, 1000)
}

function stopPollingPayment() {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
  isCheckingPayment.value = false
}

function startPollingPayment(tranId: string) {
  stopPollingPayment()
  if (!tranId) return
  isCheckingPayment.value = true

  pollingTimer = setInterval(async () => {
    try {
      const res = await payWayService.checkPayment(tranId)
      const pStatus = (res?.paymentStatus || res?.data?.paymentStatus || '').toUpperCase()
      const code = typeof res?.status === 'object' ? res?.status?.code : res?.status

      if (pStatus === 'PAID' || pStatus === 'APPROVED' || code === '00' || code === 0 || code === '0') {
        stopPollingPayment()
        stopQrTimer()
        playBeep()
        triggerHaptic()
        showToast('Payment confirmed by ABA PayWay!')
        confirmPayment('KHQR', tranId)
      }
    } catch {
      // transient network blip: keep polling
    }
  }, 2500)
}

async function generateKhqr() {
  if (grandTotal.value <= 0) {
    showToast('Cannot generate KHQR: sale total must be greater than $0.00')
    return
  }
  isGeneratingQr.value = true
  khqrDataUrl.value = ''
  khqrString.value = ''
  qrDeeplink.value = ''

  try {
    const orderId = `ORD-POS-${Date.now()}`
    activeOrderId.value = orderId

    const nameParts = customerName.value.trim().split(' ')
    const firstName = nameParts[0] || 'Walk-in'
    const lastName = nameParts.slice(1).join(' ') || 'Customer'

    const payload: PayWayPurchaseRequest = {
      orderId: orderId,
      amount: Number(grandTotal.value.toFixed(2)),
      currency: 'USD',
      firstName: firstName,
      lastName: lastName,
      email: 'tshorekh@skincarestore.com',
      phone: customerPhone.value || '012345678',
      paymentMethod: 'ABA',
      paymentOption: 'abapay_khqr'
    }

    const abaRes = await payWayService.purchaseQr(payload)
    const qrStr = abaRes?.qrString || abaRes?.qr_string || abaRes?.data?.qrString || abaRes?.data?.qr_string || ''
    const tranId = abaRes?.tranId || abaRes?.data?.tranId || abaRes?.orderId || orderId
    const deeplink = abaRes?.abapay_deeplink || abaRes?.data?.abapay_deeplink || ''

    activeTranId.value = tranId
    khqrString.value = qrStr
    qrDeeplink.value = deeplink

    const directImg = abaRes?.qrImage || abaRes?.qr_image || abaRes?.data?.qrImage || abaRes?.data?.qr_image || ''
    if (directImg) {
      khqrDataUrl.value = directImg
    } else if (qrStr) {
      khqrDataUrl.value = await QRCode.toDataURL(qrStr, {
        width: 320,
        margin: 1,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#00253A',
          light: '#ffffff'
        }
      })
    } else {
      const mockString = `KHQR:${orderId}:${grandTotal.value.toFixed(2)}:USD:${Date.now()}`
      khqrDataUrl.value = await QRCode.toDataURL(mockString, {
        width: 320,
        margin: 1,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#00253A',
          light: '#ffffff'
        }
      })
    }

    startQrTimer()
    startPollingPayment(tranId)
  } catch (err: any) {
    console.warn('Real ABA KHQR generation notice, using high-res fallback:', err)
    const fallbackString = `KHQR:PAY:MERCHANT=LUMIERE:AMOUNT=${grandTotal.value.toFixed(2)}:TXN=${Date.now()}`
    khqrDataUrl.value = await QRCode.toDataURL(fallbackString, {
      width: 320,
      margin: 1,
      color: { dark: '#00253A', light: '#ffffff' }
    })
    startQrTimer()
  } finally {
    isGeneratingQr.value = false
  }
}

async function manualCheckPayment() {
  if (!activeTranId.value) return
  isCheckingPayment.value = true
  try {
    const res = await payWayService.checkPayment(activeTranId.value)
    const pStatus = (res?.paymentStatus || res?.data?.paymentStatus || '').toUpperCase()
    const code = typeof res?.status === 'object' ? res?.status?.code : res?.status

    if (pStatus === 'PAID' || pStatus === 'APPROVED' || code === '00' || code === 0 || code === '0') {
      stopPollingPayment()
      stopQrTimer()
      playBeep()
      triggerHaptic()
      showToast('Payment verified successfully!')
      confirmPayment('KHQR', activeTranId.value)
    } else {
      showToast(`Status: ${pStatus || 'PENDING'}. Please complete payment on app.`)
    }
  } catch (err: any) {
    showToast(err?.message || 'Verification error. Please retry.')
  } finally {
    isCheckingPayment.value = false
  }
}

function selectTab(method: PaymentMethod) {
  selectedPaymentMethod.value = method
  if (method === 'KHQR') {
    if (!khqrDataUrl.value) {
      generateKhqr()
    }
  } else {
    stopPollingPayment()
    stopQrTimer()
  }
}

function openPaymentModal() {
  if (scannedItems.value.length === 0) {
    showToast('Please scan at least one product before payment')
    return
  }
  if (grandTotal.value <= 0) {
    showToast('Cannot accept payment: sale total must be greater than $0.00')
    return
  }
  cashReceived.value = Number(grandTotal.value.toFixed(2))
  activeBackendOrder.value = null
  activeOrderId.value = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(
    1000 + Math.random() * 9000
  )}`
  isPaymentModalOpen.value = true
  if (selectedPaymentMethod.value === 'KHQR') {
    generateKhqr()
  }
}

function closePaymentModal() {
  stopPollingPayment()
  stopQrTimer()
  isPaymentModalOpen.value = false
}

// ---------- PRINTABLE TRANSCRIPT / RECEIPT STATE ----------
const isTranscriptModalOpen = ref(false)
const invoiceNumber = ref('')
const transactionTime = ref('')
const recordedPaymentMethod = ref<PaymentMethod>('CASH')
const recordedAmountPaid = ref(0)
const recordedChange = ref(0)
const printableItems = ref<ScannedSaleItem[]>([])
const printableTotals = ref({
  subtotal: 0,
  discount: 0,
  tax: 0,
  grandTotal: 0
})

// ---------- REAL (SCANNABLE) RECEIPT BARCODE ----------
// An SVG always prints, because it is not a CSS background.
const barcodeSvg = ref<SVGSVGElement | null>(null)

// ---------- VERIFICATION QR (top-left of the receipt) ----------
// Scanning it opens /verify/:invoice, which shows the receipt details.
const receiptQrDataUrl = ref('')
const transactionIso = ref('')

function buildVerifyUrl() {
  const params = new URLSearchParams({
    amt: printableTotals.value.grandTotal.toFixed(2),
    ts: transactionIso.value
  })
  return `${window.location.origin}/verify/${encodeURIComponent(invoiceNumber.value)}?${params.toString()}`
}

async function renderVerifyQr() {
  if (!invoiceNumber.value) return
  try {
    receiptQrDataUrl.value = await QRCode.toDataURL(buildVerifyUrl(), {
      width: 240,
      margin: 0,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' }
    })
  } catch (e) {
    console.warn('Verify QR failed:', e)
    receiptQrDataUrl.value = ''
  }
}

function renderReceiptBarcode() {
  const svg = barcodeSvg.value
  const value = invoiceNumber.value
  if (!svg || !value) return
  try {
    JsBarcode(svg, value, {
      format: 'CODE128',
      width: 2,
      height: 40,
      displayValue: false,
      margin: 0,
      lineColor: '#000000',
      background: '#ffffff'
    })
    // Make the SVG scale to its container instead of using fixed pixels
    const w = svg.getAttribute('width')
    const h = svg.getAttribute('height')
    if (w && h && !svg.getAttribute('viewBox')) {
      svg.setAttribute('viewBox', `0 0 ${parseFloat(w)} ${parseFloat(h)}`)
    }
    svg.removeAttribute('width')
    svg.removeAttribute('height')
    svg.setAttribute('preserveAspectRatio', 'none')
  } catch (e) {
    console.warn('Barcode render failed:', e)
  }
}

// Render once the receipt modal is in the DOM (it is teleported to body)
watch([isTranscriptModalOpen, invoiceNumber], async ([open]) => {
  if (!open) return
  await renderVerifyQr()
  await nextTick()
  renderReceiptBarcode()
})

async function confirmPayment(methodOverride?: PaymentMethod | string, tranIdOverride?: string) {
  // The existing non-cash confirmation behavior is left for the QR/card flows.
  if (methodOverride || selectedPaymentMethod.value !== 'CASH') {
    await showLocalReceipt(methodOverride, tranIdOverride)
    return
  }

  if (isSubmittingPayment.value) return
  if (scannedItems.value.length === 0 || !authStore.userId) {
    showToast(scannedItems.value.length === 0 ? 'Scan at least one product first.' : 'Please sign in again before taking payment.')
    return
  }

  isSubmittingPayment.value = true
  try {
    let order = activeBackendOrder.value
    if (!order) {
      const orderItems = scannedItems.value.map((item) => ({
        productId: String(item.productId || '').trim(),
        quantity: Math.floor(Number(item.quantity))
      }))
      if (orderItems.some((item) => !item.productId || item.quantity < 1)) {
        throw new Error('A scanned item is missing its product ID or quantity.')
      }
      const created = await createOrder({ userId: authStore.userId, orderItems })
      order = created?.data
      if (!order?.id || !Number.isFinite(Number(order.totalAmount)) || Number(order.totalAmount) <= 0) {
        throw new Error(created?.message || 'The server did not return a valid order and total.')
      }
      activeBackendOrder.value = order
      activeOrderId.value = order.id
    }

    // The backend owns the payable total. Submit that total as the collected cash.
    const amountToCollect = Number(Number(order.totalAmount).toFixed(2))
    const payment = await payByCash(order.id, amountToCollect)
    if (payment?.status !== 'PAID' || !payment.orderId) {
      throw new Error('The server did not confirm the cash payment as PAID.')
    }

    await showLocalReceipt('CASH', payment.paymentId, {
      orderNumber: payment.orderNumber || order.orderNumber,
      total: Number(payment.total),
      received: Number(payment.cashReceived),
      change: Number(payment.changeReturned),
      paidDate: payment.paidDate
    })
  } catch (e: any) {
    console.error('Admin POS cash payment failed:', e)
    showToast(e?.message || 'Cash payment failed. No receipt was created.')
  } finally {
    isSubmittingPayment.value = false
  }
}

async function showLocalReceipt(methodOverride?: PaymentMethod | string, tranIdOverride?: string, serverPayment?: {
  orderNumber?: string; total?: number; received?: number; change?: number; paidDate?: string
}): Promise<void> {
  stopPollingPayment()
  stopQrTimer()

  // Freeze state for receipt
  invoiceNumber.value = serverPayment?.orderNumber || activeOrderId.value || `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(
    1000 + Math.random() * 9000
  )}`
  transactionTime.value = new Date().toLocaleString()
  transactionIso.value = new Date().toISOString()
  recordedPaymentMethod.value = (methodOverride || selectedPaymentMethod.value) as any
  recordedTranId.value = tranIdOverride || activeTranId.value || cardRefNo.value || ''
  recordedAmountPaid.value = serverPayment?.received ?? (selectedPaymentMethod.value === 'CASH' && !methodOverride ? cashReceived.value : grandTotal.value)
  recordedChange.value = serverPayment?.change ?? changeDue.value
  printableItems.value = JSON.parse(JSON.stringify(scannedItems.value))
  printableTotals.value = {
    subtotal: subtotal.value,
    discount: discount.value,
    tax: tax.value,
    grandTotal: serverPayment?.total ?? grandTotal.value
  }

  isPaymentModalOpen.value = false
  isTranscriptModalOpen.value = true
  playBeep()
  triggerHaptic()
  showToast('Payment successful! Receipt generated.')

  // The cash path already created the order before posting payment. Keep the
  // existing order persistence for the other legacy payment paths only.
  if (recordedPaymentMethod.value !== 'CASH' && authStore.user?.id && printableItems.value.length > 0) {
    try {
      const orderItems = printableItems.value.map((it) => ({
        productId: it.productId || it.id,
        quantity: it.quantity
      }))
      await createOrder({
        userId: authStore.user.id,
        orderItems
      })
    } catch (e) {
      console.warn('Backend order recording notice:', e)
    }
  }
}

// ---------- PRINT: fit the receipt on ONE 80 x 80 mm page ----------
const RECEIPT_SAFE_HEIGHT_MM = 77 // page is 80mm, keep a small safety margin
const mmToPx = (mm: number) => (mm * 96) / 25.4

// Adds the "thermal" look (80mm width, small fonts) and measures the real
// height, then sets --receipt-scale so the whole receipt fits one page.
function fitReceiptForPrint() {
  const el = document.getElementById('printable-receipt')
  if (!el) return
  el.classList.add('thermal')
  el.style.setProperty('--receipt-scale', '1')
  const height = el.offsetHeight
  const target = mmToPx(RECEIPT_SAFE_HEIGHT_MM)
  const scale = height > target ? target / height : 1
  el.style.setProperty('--receipt-scale', String(Math.floor(scale * 1000) / 1000))
}

function resetReceiptAfterPrint() {
  const el = document.getElementById('printable-receipt')
  if (!el) return
  el.classList.remove('thermal')
  el.style.removeProperty('--receipt-scale')
}

async function printReceipt() {
  // Let Vue finish rendering the frozen receipt data before measuring/printing
  await nextTick()
  fitReceiptForPrint()
  window.print()
}

function startNewSale() {
  scannedItems.value = []
  lastScannedItem.value = null
  isTranscriptModalOpen.value = false
  customerName.value = 'Walk-in Customer'
  customerPhone.value = ''
  cashReceived.value = 0
  activeOrderId.value = ''
  activeTranId.value = ''
  khqrDataUrl.value = ''
  recordedTranId.value = ''
  showToast('Ready for new sale')
}

onMounted(async () => {
  // Register first (before any await) so Ctrl+P also prints one page
  window.addEventListener('beforeprint', fitReceiptForPrint)
  window.addEventListener('afterprint', resetReceiptAfterPrint)

  await productStore.fetchAllProduct()
  // Automatically activate camera for seamless scanning
  await startCamera()
})

onUnmounted(() => {
  window.removeEventListener('beforeprint', fitReceiptForPrint)
  window.removeEventListener('afterprint', resetReceiptAfterPrint)
  stopCamera()
  stopPollingPayment()
  stopQrTimer()
})
</script>

<template>
  <!-- <div class="h-screen overflow-hidden bg-gray-50 dark:bg-[#0d1017] flex flex-col transition-colors duration-300"> -->

  <!-- Toast Notification -->
  <div v-if="toastMessage" class="toast toast-top toast-end z-50">
    <div class="alert alert-info bg-slate-900 text-white text-sm py-2 px-4 rounded-md flex items-center gap-2">
      <Check aria-hidden="true" class="w-4 h-4 text-green-500" />
      <span>{{ toastMessage }}</span>
    </div>
  </div>

  <!-- TOP HEADER -->
  <header
    class="no-print dark:bg-[#111318] border-slate-200 dark:border-white/5 px-4 py-2 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 transition-colors duration-300">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-md bg-green-500/10 text-green-500 flex items-center justify-center font-bold">
        <Scan aria-hidden="true" class="w-5 h-5" />
      </div>
      <div>
        <div class="flex items-center gap-2.5">
          <h2 class="text-base sm:text-lg text-slate-800 dark:text-slate-100 tracking-tight">
            Barcode POS & Sales Checkout
          </h2>
        </div>
        <p class="text-[14px] text-slate-400 dark:text-slate-400">Scan barcodes to create itemized sale report, charge
          payment, and print customer receipt.</p>
      </div>
    </div>

    <!-- Quick Action Controls -->
    <div class="flex items-center gap-2.5">
      <button type="button" aria-label="camera" v-if="!isCameraRunning" @click="startCamera"
        class="btn bg-green-500 hover:bg-green-600 text-white btn-sm gap-2 rounded-md p-4">
        <Camera class="w-4 h-4" aria-hidden="true"/>
        <span>Start Camera</span>
      </button>
      <button type="button" aria-label="off camera" @click="stopCamera" class="btn btn-error btn-outline btn-sm gap-2 rounded-md">
        <CameraOff class="w-4 h-4" aria-hidden="true"/>
        <span>Pause Camera</span>
      </button>

      <button type="button" aria-label="credit card" @click="openPaymentModal" :disabled="scannedItems.length === 0"
        class="btn bg-green-500 hover:bg-green-600 text-white btn-sm gap-2 rounded-md disabled:opacity-40">
        <CreditCard class="w-4 h-4" aria-hidden="true"/>
        <span>Payment (${{ grandTotal.toFixed(2) }})</span>
      </button>
    </div>
  </header>

  <!-- MAIN BODY: Two-Column Scanning & Scanned Report Workstation -->
  <div class="no-print flex-1 overflow-hidden p-3 sm:p-4">
    <div class="flex flex-col lg:flex-row h-full w-full gap-4">
      <div class="lg:w-5/12 flex flex-col gap-4 overflow-y-auto no-scrollbar">
        <div class="card bg-slate-950 border border-slate-300 rounded-md overflow-hidden relative shrink-0">
          <div class="relative w-full h-70 sm:h-80 bg-black flex items-center justify-center overflow-hidden">
            <video ref="videoEl" v-show="isCameraRunning" class="absolute inset-0 w-full h-full object-cover" autoplay
              muted playsinline />

            <!-- Overlay Vignette -->
            <div class="absolute inset-0 pointer-events-none bg-radial-gradient"></div>

            <!-- Reticle Scanner Box -->
            <div v-if="isCameraRunning"
              class="relative w-60 sm:w-72 h-40 sm:h-48 rounded-md border transition-all duration-200 z-10 pointer-events-none flex items-center justify-center"
              :class="scanFlash ? 'border-green-500 bg-green-500/15' : 'border-white/35'">
              <!-- Reticle Corners -->
              <span class="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 rounded-tl-xl border-green-500"></span>
              <span
                class="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 rounded-tr-xl border-green-500"></span>
              <span
                class="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 rounded-bl-xl border-green-500"></span>
              <span
                class="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 rounded-br-xl border-green-500"></span>

              <!-- Animated Laser Scan Line -->
              <div
                class="absolute left-2 right-2 h-0.5 bg-linear-to-r from-transparent via-green-500 to-transparent laser-line ">
              </div>
            </div>

            <!-- Inactive or Error State -->
            <div v-if="!isCameraRunning" class="text-center p-6 space-y-2 z-10 text-slate-400">
              <Camera aria-hidden="true" class="w-10 h-10 mx-auto text-slate-500" />
              <p class="text-xs text-white font-bold">Camera is paused</p>
              <p class="text-[11px] text-slate-400">
                {{ cameraError || 'Tap "Start Camera" above to resume real-time scanning' }}
              </p>
              <button type="button" aria-label="activate" @click="startCamera" class="btn border-none btn-md bg-green-500 text-white rounded-md mt-2 px-6">
                Activate
              </button>
            </div>

            <!-- Top Bar Overlay inside Camera -->
            <div class="absolute top-3 inset-x-3 flex items-center justify-between z-20 pointer-events-auto">
              <div
                class="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-[11px] text-white">
                <span class="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                <span>Scanning Live</span>
              </div>

              <div class="flex items-center gap-1.5">
                <button type="button" aria-label="has torch" v-if="hasTorch" @click="toggleTorch"
                  class="btn btn-circle btn-xs bg-slate-900/80 backdrop-blur-md border border-white/10 text-white hover:bg-slate-800"
                  :class="{ 'text-yellow-400': isTorchOn }" title="Torch">
                  <Flashlight v-if="!isTorchOn" class="w-3.5 h-3.5" aria-hidden="true" />
                  <FlashlightOff v-else class="w-3.5 h-3.5"aria-hidden="true" />
                </button>

                <button @click="toggleFacingMode" type="button" aria-label="switch camera"
                  class="btn btn-circle btn-xs bg-slate-900/80 backdrop-blur-md border border-white/10 text-white hover:bg-slate-800"
                  title="Switch Camera">
                  <RefreshCw class="w-3.5 h-3.5" aria-hidden="true"/>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. MANUAL BARCODE SEARCH (GUN OR KEYBOARD) -->
        <div
          class="card bg-gray-50 dark:bg-[#111318] border border-slate-200/80 dark:border-white/5 p-4 rounded-md space-y-3 shrink-0 transition-colors duration-300">
          <div class="flex items-center justify-between">
            <div
              class="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              <QrCode aria-hidden="true" class="w-4 h-4 text-green-500" />
              <span>Barcode Gun / Manual Search</span>
            </div>
            <span class="text-[11px] text-slate-400 dark:text-slate-500">Press Enter</span>
          </div>

          <div class="flex items-center gap-2">
            <div class="relative flex-1">
              <span
                class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 dark:text-slate-500 pointer-events-none">
                <Scan aria-hidden="true" class="w-4 h-4" />
              </span>
              <input aria-label="Barcode" v-model="barcodeInput" @keyup.enter="submitManualBarcode" type="text"
                placeholder="e.g. 8935430162627"
                class="input input-md w-full pl-8 rounded-md text-[14px] bg-gray-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-green-500 focus:outline-2 focus:outline-offset-0 focus:outline-green-500 focus-within:outline-green-500"
                :disabled="isSearching" />
            </div>

            <button type="button" aria-label="Find barcode" @click="submitManualBarcode" :disabled="isSearching || !barcodeInput.trim()"
              class="btn btn-sm bg-green-500 hover:bg-green-600 text-white rounded-md px-4 gap-1 disabled:opacity-40">
              <RefreshCw v-if="isSearching" class="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <Plus v-else class="w-3.5 h-3.5" aria-hidden="true"/>
              <span>Find</span>
            </button>
          </div>
        </div>

        <!-- 3. LAST SCANNED PREVIEW CARD -->
        <div v-if="lastScannedItem"
          class="card bg-green-50/70 dark:bg-green-950/30 border border-green-200 dark:border-green-800/40 p-3.5 rounded-md flex items-center justify-between gap-3 shrink-0 transition-colors">
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-9 h-9 rounded-md bg-gray-50 dark:bg-white/10 border border-green-200 dark:border-green-800/40 flex items-center justify-center font-bold text-green-700 dark:text-green-400 shrink-0">
              <Check aria-hidden="true" class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{{ lastScannedItem.name }}</p>
              <p class="text-[11px] font-mono text-slate-500 dark:text-slate-400">Barcode: {{ lastScannedItem.barcode
              }} · ${{ lastScannedItem.price.toFixed(2) }}</p>
            </div>
          </div>
          <span class="badge badge-sm bg-green-600 text-white font-mono font-bold">x{{ lastScannedItem.quantity
          }}</span>
        </div>

      </div>

      <!-- RIGHT COLUMN: Clean Scanned Report List & Checkout Summary (7 cols) -->
      <div
        class="lg:w-7/12 flex flex-col h-full bg-gray-50 dark:bg-[#111318] border border-slate-200/80 dark:border-white/5 rounded-md overflow-hidden transition-colors duration-300">

        <!-- List Header -->
        <div
          class="px-5 py-3.5 border-b border-slate-100 dark:border-white/5 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2">
            <ShoppingCart aria-hidden="true" class="w-4 h-4 text-green-500" />
            <h2 class="text-[16px] font-bold text-slate-800 dark:text-slate-100">Scanned Sales List</h2>
            <span class="badge text-[16px] p-2.5"
              :class="scannedItems.length > 0 ? 'bg-green-500 text-white' : 'badge-ghost bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 border-none'">
              {{ totalUnitsCount }} item(s)
            </span>
          </div>

          <button type="button" aria-label="clear lsit" v-if="scannedItems.length > 0" @click="clearAllScanned"
            class="btn btn-ghost btn-xs text-slate-400 hover:text-error hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1">
            <Trash2 class="w-3.5 h-3.5"aria-hidden="true" />
            <span>Clear List</span>
          </button>
        </div>

        <!-- Scanned Items Table / Scrollable Area -->
        <div class="flex-1 overflow-y-auto p-4 space-y-2.5">

          <!-- Empty State -->
          <div v-if="scannedItems.length === 0"
            class="h-full min-h-65 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-100 dark:border-white/5 bg-slate-50/40 dark:bg-white/1 rounded-md text-slate-400 space-y-2">
            <div
              class="w-12 h-12 rounded-md bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Scan aria-hidden="true" class="w-6 h-6" />
            </div>
            <p class="text-[16px] font-bold text-slate-700 dark:text-slate-200">No products scanned yet</p>
            <p class="text-[14px] text-slate-400 dark:text-slate-500 max-w-xs">
              Hold product barcode in front of the camera or enter barcode number to look up and add items.
            </p>
          </div>

          <!-- Scanned Item Rows -->
          <div v-else v-for="(item, idx) in scannedItems" :key="item.id + idx"
            class="p-4 bg-slate-50/70 dark:bg-white/3 border border-slate-200/60 dark:border-white/5 rounded-md hover:border-slate-300 dark:hover:border-white/15 hover:bg-slate-100/70 dark:hover:bg-white/6 transition-colors flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <span
                class="w-6 h-6 rounded-md bg-gray-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-mono text-xs flex items-center justify-center font-bold shrink-0">
                {{ idx + 1 }}
              </span>

              <div class="min-w-0 flex-1">
                <p class="text-[16px] font-bold text-slate-800 dark:text-slate-100 truncate">{{ item.name }}</p>
                <div class="flex items-center gap-2 mt-0.5">
                  <span
                    class="badge bg-gray-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                    #{{ item.barcode }}
                  </span>
                  <span class="text-[16px] text-slate-400 dark:text-slate-500">
                    @ ${{ item.price.toFixed(2) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Quantity Controls & Line Total -->
            <div class="flex items-center gap-3 shrink-0">
              <!-- Stepper -->
              <div
                class="flex items-center bg-gray-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-1 py-0.5">
                <button type="button" aria-label="minus" @click="updateItemQuantity(idx, -1)"
                  class="w-6 h-6 flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
                  <Minus class="w-3 h-3" aria-hidden="true"/>
                </button>
                <span class="w-7 text-center font-mono font-bold text-xs text-slate-800 dark:text-slate-100">{{
                  item.quantity }}</span>
                <button type="button" aria-label="plus" @click="updateItemQuantity(idx, 1)"
                  class="w-6 h-6 flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
                  <Plus class="w-3 h-3"aria-hidden="true" />
                </button>
              </div>

              <!-- Total -->
              <span class="w-16 text-right font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                ${{ (item.price * item.quantity).toFixed(2) }}
              </span>

              <!-- Remove -->
              <button type="button" aria-label="trash" @click="removeItem(idx)"
                class="btn btn-ghost btn-circle btn-xs text-slate-400 hover:text-error hover:bg-error/10">
                <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

        </div>

        <!-- SUMMARY & CHECKOUT FOOTER -->
        <div
          class="p-5 border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-black/20 shrink-0 space-y-3">
          <!-- Calculation Breakdown -->
          <div class="space-y-1.5 text-[16px] text-slate-600 dark:text-slate-300 font-mono">
            <div class="flex justify-between">
              <span>Subtotal ({{ totalUnitsCount }} units):</span>
              <span class="font-bold text-slate-800 dark:text-slate-100">${{ subtotal.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-amber-700 dark:text-amber-400">
              <span>Store Discount ({{ discountLabel }}):</span>
              <span>-${{ discount.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Tax ({{ taxLabel }}):</span>
              <span>+${{ tax.toFixed(2) }}</span>
            </div>
            <div
              class="flex justify-between text-base font-extrabold text-slate-900 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-white/10">
              <span class="font-sans">Grand Total:</span>
              <span>${{ grandTotal.toFixed(2) }}</span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center gap-3 pt-1">
            <button type="button" aria-label="credit card" @click="openPaymentModal" :disabled="scannedItems.length === 0"
              class="btn bg-green-500 hover:bg-green-600 text-white w-full rounded-md transition-all text-sm gap-2">
              <CreditCard class="w-4 h-4" aria-hidden="true" />
              <span>Continue for Payment (${{ grandTotal.toFixed(2) }})</span>
              <ArrowRight class="w-4 h-4"aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- PAYMENT MODAL (Cash, KHQR, Card, ABA PayWay) -->
  <div v-if="isPaymentModalOpen" class="modal modal-open no-print">
    <div
      class="modal-box max-w-xl bg-gray-50 dark:bg-[#161a23] dark:border dark:border-white/10 p-6 rounded-md relative space-y-4 text-slate-800 dark:text-slate-100 transition-colors duration-300">
      <button @click="closePaymentModal" type="button"
        class="btn btn-sm btn-circle btn-ghost absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        aria-label="Close">
        <X class="w-5 h-5" aria-hidden="true" />
      </button>

      <!-- Header -->
      <div class="text-center space-y-1">
        <p class="text-xs uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Checkout Payment</p>
        <h3 class="text-3xl font-extrabold text-slate-900 dark:text-slate-50">
          ${{ grandTotal.toFixed(2) }} <span class="text-xs text-slate-400 dark:text-slate-500 font-sans">USD</span>
        </h3>
        <p class="text-[14px] text-green-500 dark:text-green-400 font-semibold">
          ≈ {{ grandTotalKHR.toLocaleString() }} ៛ <span class="text-[14px] text-slate-400 dark:text-slate-500">(Rate:
            1$ = 4,100៛)</span>
        </p>
        <p class="text-[14px] text-slate-500 dark:text-slate-400">
          {{ totalUnitsCount }} item(s) scanned · Ref: {{ activeOrderId.substring(0, 16) }}
        </p>
      </div>

      <!-- Payment Method Tabs -->
      <div class="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-white/5 p-1 rounded-md">
        <button type="button" @click="selectTab('CASH')" aria-label="cash"
          class="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          :class="selectedPaymentMethod === 'CASH' ? 'bg-gray-50 dark:bg-white/15 text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'">
          <Banknote class="w-4 h-4 text-green-500 dark:text-green-400"  aria-hidden="true"/>
          <span>Cash</span>
        </button>

        <button type="button" @click="selectTab('KHQR')" aria-label="kkhqr"
          class="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          :class="selectedPaymentMethod === 'KHQR' ? 'bg-gray-50 dark:bg-white/15 text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'">
          <QrCode class="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
          <span>ABA KHQR</span>
        </button>

        <button type="button" @click="selectTab('CARD')" aria-label="cash"
          class="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          :class="selectedPaymentMethod === 'CARD' ? 'bg-gray-50 dark:bg-white/15 text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'">
          <CreditCard class="w-4 h-4 text-blue-600 dark:text-blue-400"aria-hidden="true" />
          <span>Card</span>
        </button>
      </div>

      <!-- CASH METHOD -->
      <div v-if="selectedPaymentMethod === 'CASH'" class="space-y-3.5">
        <!-- <div class="form-control">
            <label class="label pb-1 flex justify-between">
              <span class="label-text text-xs font-bold text-slate-600 dark:text-slate-300">Cash Received ($ USD)</span>
              <span class="text-[11px] text-slate-400 dark:text-slate-500 font-mono">≈ {{ Math.round((cashReceived || 0)
                * KHR_RATE).toLocaleString() }} ៛</span>
            </label>
            <input v-model.number="cashReceived" type="number" step="0.01" placeholder="0.00"
              class="input input-bordered w-full rounded-md font-mono text-[16px] font-bold bg-gray-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:border-success" />
          </div> -->

        <!-- Quick Cash Chips -->
        <!-- <div class="flex items-center gap-1.5 flex-wrap">
            <button v-for="amt in quickCashSuggestions" :key="amt" type="button" @click="cashReceived = amt"
              class="btn btn-md rounded-md"
              :class="cashReceived === amt ? 'bg-green-500 text-white' : 'btn-outline border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'">
              ${{ amt }}
            </button>
          </div> -->

        <!-- Change Due -->
        <!-- <div
            class="p-3 bg-green-100 dark:bg-green-950/40 border border-green-200 dark:border-green-800/40 rounded-md flex items-center justify-between">
            <div>
              <span class="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">Change Due:</span>
              <span class="text-[14px] text-green-600 dark:text-green-400 font-mono">{{
                changeDueKHR.toLocaleString() }} ៛</span>
            </div>
            <span class="font-mono text-[16px] font-extrabold text-green-700 dark:text-green-400">
              ${{ changeDue.toFixed(2) }}
            </span>
          </div> -->
      </div>

      <!-- BAKONG KHQR METHOD -->
      <div v-else-if="selectedPaymentMethod === 'KHQR'" class="text-center space-y-3">
        <div
          class="bg-gray-50 dark:bg-white/4 rounded-md border border-slate-200 dark:border-white/10 flex flex-col items-center justify-center relative overflow-hidden">
          <!-- Official Red KHQR Header -->
          <div
            class="w-full py-2.5 px-4 bg-[#E1251B] text-white flex items-center justify-between text-base font-bold relative">
            <div class="flex items-center gap-2">
              <img :src="khqrLogo" alt="KHQR Logo" class="h-5 object-contain filter brightness-0 invert" />
              <span>Bakong KHQR</span>
            </div>
            <div class="flex items-center gap-1.5 text-base font-mono">
              <Clock class="w-4 h-4" aria-hidden="true"/>
              <span>{{ formattedQrTime }}</span>
            </div>
          </div>

          <!-- Merchant & Amount above Dashed Divider -->
          <div class="w-full px-4 py-3 border-b-2 border-dashed border-slate-200 dark:border-white/10 text-left">
            <p class="text-base font-semibold text-slate-600 dark:text-slate-300">Tola Retail POS</p>
            <p class="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              ${{ grandTotal.toFixed(2) }}
              <span class="text-base font-medium text-slate-500 dark:text-slate-400">({{
                grandTotalKHR.toLocaleString() }} ៛)</span>
            </p>
          </div>

          <!-- QR Code -->
          <div class="p-4 flex flex-col items-center">
            <div v-if="isGeneratingQr" class="w-48 h-48 flex flex-col items-center justify-center gap-2">
              <RefreshCw class="w-8 h-8 text-green-500 animate-spin"aria-hidden="true" />
              <span class="text-base text-slate-500 dark:text-slate-400 font-medium">Generating Bakong KHQR...</span>
            </div>
            <div v-else class="relative w-48 h-48 rounded-xl border border-slate-100 bg-gray-50 p-2">
              <img v-if="khqrDataUrl" :src="khqrDataUrl" alt="KHQR Code" class="w-full h-full object-contain" />
              <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div
                  class="w-9 h-9 rounded-full bg-slate-900 border-2 border-white text-white font-extrabold text-base flex items-center justify-center">
                  $
                </div>
              </div>
            </div>

            <p class="mt-2.5 text-base font-medium text-green-600">
              {{ isCheckingPayment ? 'Verifying with Bakong...' : 'Scan with Bakong or any KHQR app' }}
            </p>
          </div>
        </div>

        <div class="mt-2">
          <button type="button" aria-label="refresh" @click="manualCheckPayment" :disabled="isCheckingPayment"
            class="w-full py-3 px-4 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60">
            <RefreshCw :class="['w-4 h-4', isCheckingPayment ? 'animate-spin' : '']" aria-hidden="true" />
            <span>{{ isCheckingPayment ? 'Checking Bakong Status...' : 'Check Bakong Payment' }}</span>
          </button>
        </div>
      </div>

      <!-- CARD METHOD -->
      <div v-else class="space-y-3">
        <div class="form-control">
          <label class="label pb-1"><span class="label-text text-xs font-bold text-slate-600 dark:text-slate-300">Card
              Reference / Auth No</span></label>
          <input aria-label="Card reference or authorization number" v-model="cardRefNo" type="text" placeholder="e.g. AUTH-982412"
            class="input input-bordered input-md w-full rounded-md text-[16px] ring-green-500 bg-gray-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-800 dark:text-white" />
        </div>

        <div
          class="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 rounded-2xl text-xs text-blue-700 dark:text-blue-300">
          <p>Swipe or insert customer card into physical POS terminal to complete payment.</p>
        </div>
      </div>

      <!-- Customer info -->
      <!-- <div class="grid grid-cols-2 gap-2">
          <div class="form-control">
            <label class="label pb-1"><span
                class="label-text text-[16px] font-bold text-slate-600 dark:text-slate-300">Customer Name</span></label>
            <input v-model="customerName" type="text" placeholder="Walk-in Customer"
              class="input input-md input-bordered w-full rounded-md text-[14px] bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-800 dark:text-white" />
          </div>
          <div class="form-control">
            <label class="label pb-1"><span
                class="label-text text-[16px] font-bold text-slate-600 dark:text-slate-300">Customer
                Phone</span></label>
            <input v-model="customerPhone" type="text" placeholder="e.g. 012345678"
              class="input input-md input-bordered w-full rounded-md text-[14px] bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-800 dark:text-white" />
          </div>
        </div> -->

      <!-- Confirm Button -->
      <button type="button" aria-label="Confirm payment" @click="confirmPayment()" :disabled="!isPaymentValid || isSubmittingPayment"
        class="btn bg-green-500 hover:bg-green-600 text-white w-full rounded-md text-[14px] gap-2 disabled:opacity-100">
        <CheckCircle2 class="w-4 h-4" aria-hidden="true"/>
        <span>{{ isSubmittingPayment ? 'Recording cash payment…' : 'Confirm Payment & Print Receipt' }}</span>
      </button>
    </div>
  </div>

  <!-- SALES TRANSCRIPT / RECEIPT MODAL (PRINTABLE) -->
  <Teleport to="body">
    <div v-if="isTranscriptModalOpen" class="modal modal-open receipt-print-root">
      <div
        class="modal-box max-w-xl bg-gray-50 dark:bg-[#161a23] dark:border dark:border-white/10 p-1.5 relative space-y-4 text-slate-800 dark:text-slate-100 transition-colors duration-300">

        <!-- Top Actions Bar (Hidden when printing) -->
        <div class="no-print flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
          <h3 class="font-bold text-[14px] text-slate-700 dark:text-slate-100 flex items-center gap-2">
            <Receipt aria-hidden="true" class="w-5 h-5 rounded-md text-green-500" />
            <span>Sales Receipt / Transcript</span>
          </h3>

          <div class="flex items-center gap-2">
            <button @click="printReceipt" aria-label="recipt" type="button"
              class="btn btn-md bg-green-500 hover:bg-green-600 text-white text-[14px] rounded-md gap-1.5">
              <Printer class="w-3.5 h-3.5"aria-hidden="true" />
              <span>Print Receipt</span>
            </button>
            <button @click="isTranscriptModalOpen = false" type="button" aria-label="Close transcript"
              class="btn btn-md btn-circle btn-ghost text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X class="w-4 h-4" aria-hidden="true"/>
            </button>
          </div>
        </div>

        <!-- CLEAN PRINTABLE RECEIPT (#printable-receipt) -->
        <div id="printable-receipt"
          class="receipt-paper text-[16px] text-slate-800 bg-gray-50 p-4 rounded-md border border-slate-200/80 space-y-3">

          <!-- Store Header -->
          <div class="receipt-header flex items-center gap-3 border-b border-dashed border-slate-300 pb-3">
            <!-- Verification QR (top-left): scan to view this receipt -->
            <div class="shrink-0 flex flex-col items-center">
              <img v-if="receiptQrDataUrl" :src="receiptQrDataUrl" alt="Scan to verify receipt" class="receipt-qr" />
              <!-- <span class="text-[10px] text-slate-500 leading-tight pt-0.5">Scan to verify</span> -->
            </div>
            <div class="flex-1 text-center space-y-0.5">
              <h2 class="font-bold uppercase tracking-wider text-slate-700">TSTORE KH</h2>
              <p class="text-[14px] text-slate-500">Tel: +855 887 991 349 · Phnom Penh</p>
            </div>
          </div>

          <!-- Invoice Metadata -->
          <div class="space-y-1 text-[14px] border-b border-dashed border-slate-300 pb-2.5">
            <div class="flex justify-between">
              <span class="text-slate-500">Transcript No:</span>
              <span class="font-bold">{{ invoiceNumber }}</span>
            </div>
            <div v-if="recordedTranId" class="flex justify-between">
              <span class="text-slate-500">Transaction ID:</span>
              <span class="font-bold font-mono text-[14px]">{{ recordedTranId }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Date:</span>
              <span>{{ transactionTime }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Cashier:</span>
              <span>{{ cashierName }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Customer:</span>
              <span>{{ customerName || 'Walk-in Customer' }} {{ customerPhone ? '(' + customerPhone + ')' : ''
              }}</span>
            </div>
          </div>

          <!-- Scanned Products Table -->
          <div class="border-b border-dashed border-slate-300 pb-2.5">
            <table class="w-full text-[14px]">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="text-left py-1">Item / Barcode</th>
                  <th class="text-center py-1">Qty</th>
                  <th class="text-right py-1">Price</th>
                  <th class="text-right py-1">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="item in printableItems" :key="item.id" class="py-1">
                  <td class="py-1 pr-1">
                    <div class="font-bold text-slate-900">{{ item.name }}</div>
                    <div class="text-[12px] text-slate-400">#{{ item.barcode }}</div>
                  </td>
                  <td class="text-center py-1">{{ item.quantity }}</td>
                  <td class="text-right py-1">${{ item.price.toFixed(2) }}</td>
                  <td class="text-right py-1 font-bold">
                    ${{ (item.price * item.quantity).toFixed(2) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Financial Breakdown -->
          <div class="space-y-1 text-[14px] border-b border-dashed border-slate-300 pb-2.5">
            <div class="flex justify-between">
              <span class="text-slate-500">Subtotal:</span>
              <span>${{ printableTotals.subtotal.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-amber-700">
              <span>Discount ({{ discountLabel }}):</span>
              <span>-${{ printableTotals.discount.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Tax ({{ taxLabel }}):</span>
              <span>+${{ printableTotals.tax.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
              <span>TOTAL PAID:</span>
              <span class="text-right">
                <div>${{ printableTotals.grandTotal.toFixed(2) }} USD</div>
                <div class="text-[12px] text-green-500 font-normal">≈ {{ (printableTotals.grandTotal *
                  KHR_RATE).toLocaleString() }} ៛</div>
              </span>
            </div>
          </div>

          <!-- Payment Details -->
          <!-- <div class="space-y-1 text-[14px] border-b border-dashed border-slate-300 pb-2.5">
            <div class="flex justify-between">
              <span class="text-slate-500">Payment Method:</span>
              <span class="font-bold uppercase">{{ recordedPaymentMethod }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Amount Received:</span>
              <span>${{ recordedAmountPaid.toFixed(2) }}</span>
            </div>
            <div v-if="recordedPaymentMethod === 'CASH'" class="flex justify-between font-bold text-green-500">
              <span>Change Returned:</span>
              <span>${{ recordedChange.toFixed(2) }} ({{ (recordedChange * KHR_RATE).toLocaleString() }} ៛)</span>
            </div>
          </div> -->

          <!-- Footer -->
          <div
            class="flex flex-col items-center text-center space-y-2 pt-4 pb-4 px-6 bg-gray-50 font-sans text-slate-800 max-w-md mx-auto">
            <!-- Thank You Message -->
            <p class="text-[14px] text-slate-700 font-bold tracking-wide uppercase">
              THANK YOU FOR YOUR PURCHASE!
            </p>

            <!-- Return Policy -->
            <p class="text-[11px] text-slate-500 font-medium">
              Please keep receipt for warranty & returns within 7 days.
            </p>

            <!-- Real CODE128 barcode (SVG prints reliably and can be scanned) -->
            <div class="w-full flex flex-col items-center pt-2 pb-1">
              <svg ref="barcodeSvg" class="receipt-barcode" role="img" aria-label="Receipt Barcode"></svg>

              <!-- Invoice Number -->
              <div class="font-mono text-[11px] text-slate-500 tracking-widest pt-1.5 font-semibold">
                {{ invoiceNumber }}
              </div>
            </div>

            <!-- Perforated Divider -->
            <div class="w-full border-t border-dashed border-slate-300 pt-2 my-1"></div>
          </div>

        </div>

        <!-- Bottom Actions (Hidden when printing) -->
        <div class="no-print flex items-center justify-between pt-2">
          <button type="button" @click="startNewSale"
            class="btn btn-outline border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 btn-md rounded-md text-[14px] gap-1.5">
            <Plus aria-hidden="true" class="w-3.5 h-3.5" />
            <span>New Sale</span>
          </button>

          <button type="button" aria-label="printer" @click="printReceipt"
            class="btn bg-green-500 hover:bg-green-600 text-white btn-md rounded-md px-4 text-[14px] gap-1.5">
            <Printer class="w-3.5 h-3.5" aria-hidden="true"/>
            <span>Print Receipt</span>
          </button>
        </div>

      </div>
    </div>
  </Teleport>

  <!-- </div> -->
</template>

<style scoped>
/* Laser sweep animation for camera */
.laser-line {
  animation: laserSweep 2s ease-in-out infinite alternate;
}

@keyframes laserSweep {
  0% {
    top: 10%;
  }

  100% {
    top: 90%;
  }
}

/* Hide scrollbars */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* Radial darkened vignette around camera */
.bg-radial-gradient {
  background: radial-gradient(circle at center, transparent 35%, rgba(0, 0, 0, 0.7) 90%);
}

.input:focus,
.input:focus-within {
  --input-color: var(--color-green-500);
}
</style>

<!-- Non-scoped: the receipt is teleported to <body>, so scoped CSS can't reach it -->
<style>
/* Verification QR (on screen) */
#printable-receipt .receipt-qr {
  display: block;
  width: 72px;
  height: 72px;
  image-rendering: pixelated;
  background: #fff;
}

/* Receipt barcode (on screen) */
#printable-receipt .receipt-barcode {
  display: block;
  width: 85%;
  max-width: 260px;
  height: 48px;
  background: #fff;
}

/* Receipt look while printing (class is added by JS just before print) */
#printable-receipt.thermal {
  box-sizing: border-box !important;
  width: 80mm !important;
  max-width: 80mm !important;
  margin: 0 auto !important;
  padding: 3mm !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  background: #fff !important;
  color: #000 !important;
}

#printable-receipt.thermal * {
  font-size: 9px !important;
  line-height: 1.3 !important;
  color: #000 !important;
  letter-spacing: normal !important;
}

/* Khmer text needs more line height */
#printable-receipt.thermal td div {
  line-height: 1.6 !important;
}

#printable-receipt.thermal>* {
  margin: 0 0 1.5mm 0 !important;
  padding-bottom: 1.5mm !important;
}

#printable-receipt.thermal>*:last-child {
  margin-bottom: 0 !important;
  padding-bottom: 0 !important;
}

#printable-receipt.thermal [class*="space-y"]>* {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
}

#printable-receipt.thermal table {
  width: 100% !important;
  table-layout: fixed !important;
  border-collapse: collapse !important;
}

#printable-receipt.thermal th,
#printable-receipt.thermal td {
  padding: 0.3mm 0.5mm !important;
  overflow-wrap: anywhere !important;
}

#printable-receipt.thermal th:first-child,
#printable-receipt.thermal td:first-child {
  width: 40% !important;
}

#printable-receipt.thermal th:not(:first-child),
#printable-receipt.thermal td:not(:first-child) {
  width: 20% !important;
}

/* Verification QR on the thermal paper (18mm keeps it scannable) */
#printable-receipt.thermal .receipt-qr {
  width: 18mm !important;
  height: 18mm !important;
}

#printable-receipt.thermal .receipt-header {
  display: flex !important;
  align-items: center !important;
  gap: 2mm !important;
}

/* Barcode on the thermal paper: fixed size, black bars, not affected by the "*" rules */
#printable-receipt.thermal .receipt-barcode {
  width: 60mm !important;
  max-width: 60mm !important;
  height: 9mm !important;
  margin: 0 auto !important;
}

#printable-receipt.thermal .receipt-barcode * {
  fill: #000 !important;
  stroke: none !important;
}

#printable-receipt.thermal .receipt-barcode rect:first-child {
  fill: #fff !important;
}

@media print {
  @page {
    size: 80mm 80mm;
    margin: 0;
  }

  /* Make the browser print colors/backgrounds (needed for any bar/background) */
  .receipt-print-root,
  .receipt-print-root * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  html,
  body {
    width: 80mm !important;
    height: 79mm !important;
    /* a bit under 80mm avoids a blank 2nd page */
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
    background: #fff !important;
  }

  /* Remove the whole app from print layout (display:none frees the space) */
  body>*:not(.receipt-print-root) {
    display: none !important;
  }

  /* Neutralise daisyUI modal (fixed, grid, transform, backdrop) */
  .receipt-print-root {
    position: static !important;
    inset: auto !important;
    display: block !important;
    width: 80mm !important;
    height: 79mm !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
    background: #fff !important;
    opacity: 1 !important;
    visibility: visible !important;
    pointer-events: auto !important;
    transform: none !important;
    translate: none !important;
    scale: none !important;
    break-after: avoid !important;
    page-break-after: avoid !important;
  }

  .receipt-print-root .modal-box {
    position: static !important;
    display: block !important;
    width: 80mm !important;
    max-width: 80mm !important;
    height: auto !important;
    max-height: none !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    background: transparent !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    opacity: 1 !important;
    transform: none !important;
    translate: none !important;
    scale: none !important;
  }

  .receipt-print-root .no-print {
    display: none !important;
  }

  /* Shrink to fit one page, centered */
  .receipt-print-root #printable-receipt {
    transform: scale(var(--receipt-scale, 1));
    transform-origin: top center;
  }
}
</style>
