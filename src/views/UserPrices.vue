<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'

// ─── Types ───────────────────────────────────────────────────────
interface ScanResult {
	id: string
	image: string
	name: string
	category: string
	confidence: number
	price?: string
	rating?: number
	timestamp: Date
}

interface ScanHistoryItem {
	id: string
	image: string
	name: string
	timestamp: Date
}

// ─── Component State ─────────────────────────────────────────────
const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

const isCameraActive = ref(false)
const isScanning = ref(false)
const scanSuccess = ref(false)
const cameraError = ref<string | null>(null)
const isTorchOn = ref(false)
const zoomLevel = ref(1)

const selectedMode = ref<'scan' | 'video' | 'gallery'>('scan')
const scanResult = ref<ScanResult | null>(null)
const showResultSheet = ref(false)

const scanHistory = ref<ScanHistoryItem[]>([
	{ id: '1', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&h=200&fit=crop', name: 'Smart Watch', timestamp: new Date(Date.now() - 3600000) },
	{ id: '2', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&fit=crop', name: 'Running Shoes', timestamp: new Date(Date.now() - 7200000) },
	{ id: '3', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&h=200&fit=crop', name: 'Headphones', timestamp: new Date(Date.now() - 86400000) },
])

const mockProducts: ScanResult[] = [
	{
		id: 'p1',
		image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
		name: 'Minimal Smart Watch',
		category: 'Electronics',
		confidence: 96,
		price: '$299.00',
		rating: 4.8,
		timestamp: new Date(),
	},
	{
		id: 'p2',
		image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
		name: 'Air Max Running Shoes',
		category: 'Footwear',
		confidence: 92,
		price: '$149.99',
		rating: 4.6,
		timestamp: new Date(),
	},
	{
		id: 'p3',
		image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
		name: 'Wireless Headphones Pro',
		category: 'Audio',
		confidence: 89,
		price: '$199.00',
		rating: 4.7,
		timestamp: new Date(),
	},
]

let scanInterval: number | null = null
let streamRef: MediaStream | null = null

// ─── Computed ────────────────────────────────────────────────────
const scanConfidenceColor = computed(() => {
	if (!scanResult.value) return 'text-emerald-400'
	const c = scanResult.value.confidence
	if (c >= 90) return 'text-emerald-400'
	if (c >= 70) return 'text-amber-400'
	return 'text-rose-400'
})

const formattedTime = (date: Date) => {
	const now = new Date()
	const diff = now.getTime() - date.getTime()
	const mins = Math.floor(diff / 60000)
	if (mins < 1) return 'Just now'
	if (mins < 60) return `${mins}m ago`
	const hours = Math.floor(mins / 60)
	if (hours < 24) return `${hours}h ago`
	return `${Math.floor(hours / 24)}d ago`
}

// ─── Universal Camera Setup ─────────────────────────────────────
const startCamera = async () => {
	cameraError.value = null

	// Ensure MediaDevices is supported
	if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
		cameraError.value = 'Camera API is not supported in this browser/environment.'
		return
	}

	// Multi-tier fallback constraints (handles Desktop, Android, iOS Safari)
	const constraintOptions: MediaStreamConstraints[] = [
		{ video: { facingMode: { exact: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
		{ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
		{ video: { facingMode: 'user' }, audio: false }, // Fallback to front camera if no back camera exists (e.g. Laptops)
		{ video: true, audio: false }
	]

	let stream: MediaStream | null = null

	for (const constraints of constraintOptions) {
		try {
			stream = await navigator.mediaDevices.getUserMedia(constraints)
			if (stream) break
		} catch (e) {
			console.warn('Camera constraint rejected, trying fallback...', constraints)
		}
	}

	if (!stream) {
		cameraError.value = 'Camera unavailable or permission denied. Upload an image instead.'
		return
	}

	streamRef = stream

	if (videoRef.value) {
		videoRef.value.srcObject = stream
		try {
			await videoRef.value.play()
			isCameraActive.value = true
			startAutoScanner()
		} catch (err) {
			console.error('Video play error:', err)
			cameraError.value = 'Tap anywhere to start camera stream.'
		}
	}
}

const stopCamera = () => {
	if (streamRef) {
		streamRef.getTracks().forEach((track) => track.stop())
		streamRef = null
	}
	if (videoRef.value) {
		videoRef.value.srcObject = null
	}
	isCameraActive.value = false
	stopAutoScanner()
}

const toggleTorch = async () => {
	if (!streamRef) return
	const track = streamRef.getVideoTracks()[0]
	try {
		const capabilities = track.getCapabilities() as any
		if (capabilities?.torch) {
			await track.applyConstraints({
				advanced: [{ torch: !isTorchOn.value }],
			} as any)
			isTorchOn.value = !isTorchOn.value
		} else {
			console.warn('Torch function is not supported on this device/browser.')
		}
	} catch (e) {
		console.warn('Torch hardware error:', e)
	}
}

// ─── Scanning Logic ──────────────────────────────────────────────
const startAutoScanner = () => {
	stopAutoScanner()
	scanInterval = window.setInterval(() => {
		if (isCameraActive.value && !scanResult.value && !isScanning.value) {
			triggerScan()
		}
	}, 4000)
}

const stopAutoScanner = () => {
	if (scanInterval) {
		clearInterval(scanInterval)
		scanInterval = null
	}
}

const triggerScan = async () => {
	if (isScanning.value || scanResult.value) return

	isScanning.value = true
	scanSuccess.value = false

	await new Promise((r) => setTimeout(r, 600))
	const product = mockProducts[Math.floor(Math.random() * mockProducts.length)]
	await new Promise((r) => setTimeout(r, 800))

	scanResult.value = { ...product, timestamp: new Date() }
	isScanning.value = false
	scanSuccess.value = true
	showResultSheet.value = true

	scanHistory.value.unshift({
		id: Date.now().toString(),
		image: product.image,
		name: product.name,
		timestamp: new Date(),
	})
	if (scanHistory.value.length > 10) scanHistory.value.pop()

	setTimeout(() => { scanSuccess.value = false }, 1500)
}

const dismissResult = () => {
	showResultSheet.value = false
	setTimeout(() => {
		scanResult.value = null
	}, 300)
}

const resetCamera = () => {
	dismissResult()
	if (!isCameraActive.value) {
		startCamera()
	}
}

// ─── File Upload ─────────────────────────────────────────────────
const handleFileUpload = (event: Event) => {
	const target = event.target as HTMLInputElement
	if (target.files && target.files[0]) {
		const file = target.files[0]
		const reader = new FileReader()
		reader.onload = (e) => {
			const imageUrl = e.target?.result as string
			isScanning.value = true
			setTimeout(() => {
				const product = mockProducts[Math.floor(Math.random() * mockProducts.length)]
				scanResult.value = {
					...product,
					image: imageUrl,
					timestamp: new Date(),
				}
				isScanning.value = false
				scanSuccess.value = true
				showResultSheet.value = true
				scanHistory.value.unshift({
					id: Date.now().toString(),
					image: imageUrl,
					name: product.name,
					timestamp: new Date(),
				})
				setTimeout(() => { scanSuccess.value = false }, 1500)
			}, 1200)
		}
		reader.readAsDataURL(file)
	}
	if (fileInputRef.value) fileInputRef.value.value = ''
}

const triggerFileInput = () => {
	fileInputRef.value?.click()
}

// ─── Lifecycle ───────────────────────────────────────────────────
onMounted(() => {
	startCamera()
})

onUnmounted(() => {
	stopCamera()
})

watch(selectedMode, (newMode) => {
	if (newMode === 'scan') {
		if (!isCameraActive.value) startCamera()
	} else if (newMode === 'gallery') {
		triggerFileInput()
		selectedMode.value = 'scan'
	}
})
</script>

<template>
	<div class="relative w-full h-dvh bg-slate-950 text-white overflow-hidden select-none">
		<video ref="videoRef" class="absolute inset-0 w-full h-full object-cover" autoplay playsinline
			webkit-playsinline muted />

		<img fetchpriority="high" v-if="scanResult && !isCameraActive" :src="scanResult.image"
			class="absolute inset-0 w-full h-full object-cover" alt="Scanned product" />

		<div class="absolute inset-0 bg-linear-to-b from-slate-950/60 via-transparent to-slate-950/80 pointer-events-none transition-opacity duration-300"
			:class="{ 'opacity-90': showResultSheet }" />

		<header class="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-5 pt-safe-top pb-4 mt-2">
			<button type="button"
				class="w-10 h-10 rounded-full bg-emerald-950/40 backdrop-blur-md border border-emerald-500/20 flex items-center justify-center hover:bg-emerald-900/40 active:scale-95 transition-all duration-200"
				aria-label="Go Back">
				<svg aria-hidden="true" class="w-5 h-5 text-emerald-100" fill="none" viewBox="0 0 24 24" stroke="currentColor"
					stroke-width="2.5">
					<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
				</svg>
			</button>

			<!-- Title -->
			<div class="text-center">
				<h1 class="text-sm font-semibold text-white tracking-wide">Scan Product</h1>
				<p class="text-[10px] text-emerald-200/70 font-medium tracking-wider uppercase mt-0.5">
					{{ isScanning ? 'Analyzing...' : scanResult ? 'Product Found' : 'Align within frame' }}
				</p>
			</div>

			<button type="button"
				class="w-10 h-10 rounded-full bg-emerald-950/40 backdrop-blur-md border border-emerald-500/20 flex items-center justify-center hover:bg-emerald-900/40 active:scale-95 transition-all duration-200"
				aria-label="Settings">
				<svg aria-hidden="true" class="w-5 h-5 text-emerald-100" fill="none" viewBox="0 0 24 24" stroke="currentColor"
					stroke-width="2">
					<path stroke-linecap="round" stroke-linejoin="round"
						d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
					<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
				</svg>
			</button>
		</header>

		<div v-if="cameraError && !scanResult"
			class="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/85 px-8 text-center">
			<div
				class="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
				<svg class="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"
					stroke-width="1.5">
					<path stroke-linecap="round" stroke-linejoin="round"
						d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
					<path stroke-linecap="round" stroke-linejoin="round"
						d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
				</svg>
			</div>
			<p class="text-slate-200 text-sm font-medium mb-4">{{ cameraError }}</p>
			<div class="flex gap-3">
				<button @click="startCamera" aria-label="retry-camera" type="button"
					class="px-5 py-2.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold hover:bg-slate-700 active:scale-95 transition-all">
					Retry Camera
				</button>
				<button @click="triggerFileInput" type="button" aria-label="upload-image"
					class="px-5 py-2.5 rounded-full bg-gren-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 active:scale-95 transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)]">
					Upload Image
				</button>
			</div>
		</div>

		<div v-if="!showResultSheet"
			class="absolute inset-0 z-10 flex items-center justify-center pointer-events-none px-6">
			<div class="relative w-full max-w-[320px] aspect-3/4">
				<div class="absolute -top-1 -left-1 w-8 h-8 border-t-[3.5px] border-l-[3.5px] border-emerald-400 rounded-tl-xl shadow-[0_0_8px_#34d399]"
					:class="{ 'animate-pulse': isScanning }" />
				<div class="absolute -top-1 -right-1 w-8 h-8 border-t-[3.5px] border-r-[3.5px] border-emerald-400 rounded-tr-xl shadow-[0_0_8px_#34d399]"
					:class="{ 'animate-pulse': isScanning }" />
				<div class="absolute -bottom-1 -left-1 w-8 h-8 border-b-[3.5px] border-l-[3.5px] border-emerald-400 rounded-bl-xl shadow-[0_0_8px_#34d399]"
					:class="{ 'animate-pulse': isScanning }" />
				<div class="absolute -bottom-1 -right-1 w-8 h-8 border-b-[3.5px] border-r-[3.5px] border-emerald-400 rounded-br-xl shadow-[0_0_8px_#34d399]"
					:class="{ 'animate-pulse': isScanning }" />

				<div v-if="isScanning"
					class="absolute left-0 right-0 h-0.5 bg-linear-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_14px_#10b981] animate-scan-line" />

				<div v-if="scanSuccess"
					class="absolute inset-0 border-2 border-emerald-400 rounded-xl animate-success-flash" />

				<div v-if="isScanning" class="absolute -bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
					<div class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style="animation-delay: 0ms" />
					<div class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"
						style="animation-delay: 150ms" />
					<div class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"
						style="animation-delay: 300ms" />
				</div>

				<div v-if="scanResult && !isScanning"
					class="absolute -top-10 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.5)]">
					<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
						<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
					</svg>
					{{ scanResult.confidence }}% Match
				</div>
			</div>
		</div>

		<div v-if="!showResultSheet" class="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-3">
			<button @click="toggleTorch" type="button"
				class="w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90"
				:class="isTorchOn ? 'bg-green-500 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.6)]' : 'bg-emerald-950/40 backdrop-blur-md border border-emerald-500/20 text-white hover:bg-emerald-900/40'"
				aria-label="Toggle Flash">
				<svg aria-hidden="true" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
					<path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
				</svg>
			</button>

			<button type="button" @click="zoomLevel = zoomLevel === 1 ? 2 : zoomLevel === 2 ? 0.5 : 1"
				class="w-11 h-11 rounded-full bg-emerald-950/40 backdrop-blur-md border border-green-500/20 text-emerald-100 flex items-center justify-center hover:bg-emerald-900/40 active:scale-90 transition-all duration-200"
				aria-label="Zoom">
				<span class="text-xs font-bold">{{ zoomLevel }}x</span>
			</button>
		</div>

		<!-- BOTTOM CONTROLS (Safe Area Padded for Mobile Home Bars) -->
		<div v-if="!showResultSheet"
			class="absolute bottom-0 left-0 right-0 z-30 pb-safe-bottom pt-4 px-6 bg-linear-to-t from-slate-950 via-slate-950/60 to-transparent">
			<!-- Mode Selector -->
			<div class="flex justify-center mb-5">
				<div
					class="flex items-center gap-1 p-1 rounded-full bg-slate-900/80 backdrop-blur-xl border border-green-500/20 shadow-lg">
					<button type="button" @click="selectedMode = 'scan'" aria-label="scan"
						class="px-5 py-2 rounded-full text-xs font-bold transition-all duration-300"
						:class="selectedMode === 'scan' ? 'bg-green-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]' : 'text-slate-300 hover:text-white'">
						Scan
					</button>
					<button type="button" @click="selectedMode = 'video'" aria-label="video"
						class="px-5 py-2 rounded-full text-xs font-bold transition-all duration-300"
						:class="selectedMode === 'video' ? 'bg-green-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]' : 'text-slate-300 hover:text-white'">
						Video
					</button>
					<button type="button" @click="selectedMode = 'gallery'" aria-label="gallery"
						class="px-5 py-2 rounded-full text-xs font-bold transition-all duration-300"
						:class="selectedMode === 'gallery' ? 'bg-green-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]' : 'text-slate-300 hover:text-white'">
						Gallery
					</button>
				</div>
			</div>

			<div class="flex items-center justify-between max-w-xs mx-auto mb-2">
				<button type="button" aria-label="trigger file input" @click="triggerFileInput" class="flex flex-col items-center gap-1 group">
					<div
						class="w-12 h-12 rounded-2xl bg-emerald-950/40 backdrop-blur-md border border-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-900/40 active:scale-90 transition-all duration-200 overflow-hidden shadow-sm">
						<img fetchpriority="high" v-if="scanHistory[0]" :src="scanHistory[0].image"
							class="w-full h-full object-cover" alt="Recent scan" />
						<svg aria-hidden="true" v-else class="w-5 h-5 text-emerald-200" fill="none" viewBox="0 0 24 24"
							stroke="currentColor" stroke-width="2">
							<path stroke-linecap="round" stroke-linejoin="round"
								d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
						</svg>
					</div>
					<span class="text-[10px] text-emerald-200/70 font-semibold">Gallery</span>
				</button>

				<!-- Shutter Button -->
				<button @click="triggerScan" type="button"
					class="relative w-18 h-18 rounded-full flex items-center justify-center active:scale-90 transition-all duration-150"
					:class="isScanning ? 'scale-90' : ''" aria-label="Scan">
					<div class="absolute inset-0 rounded-full border-[3px] transition-all duration-300"
						:class="isScanning ? 'border-green-400 scale-110 shadow-[0_0_15px_#34d399]' : 'border-emerald-500/80'" />
					<div class="w-14.5 h-14.5 rounded-full transition-all duration-300 flex items-center justify-center"
						:class="isScanning ? 'bg-green-400 scale-75 shadow-inner' : 'bg-linear-to-tr from-emerald-600 to-emerald-400 shadow-lg shadow-emerald-950/50'">
						<div class="w-10 h-10 rounded-full bg-green-500 border border-white/20"></div>
					</div>
					<div v-if="isScanning"
						class="absolute inset-0 rounded-full border-2 border-green-400 animate-ping opacity-40" />
				</button>

				<!-- Reset Button -->
				<button @click="resetCamera" type="button" aria-label="reset camera" class="flex flex-col items-center gap-1 group">
					<div
						class="w-12 h-12 rounded-2xl bg-emerald-950/40 backdrop-blur-md border border-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-900/40 active:scale-90 transition-all duration-200 shadow-sm">
						<svg aria-hidden="true" class="w-5 h-5 text-emerald-200" fill="none" viewBox="0 0 24 24" stroke="currentColor"
							stroke-width="2">
							<path stroke-linecap="round" stroke-linejoin="round"
								d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
						</svg>
					</div>
					<span class="text-[10px] text-emerald-200/70 font-semibold">Reset</span>
				</button>
			</div>
		</div>

		<!-- SCAN RESULT BOTTOM SHEET -->
		<Transition enter-active-class="transition-all duration-500 ease-out"
			enter-from-class="translate-y-full opacity-0" enter-to-class="translate-y-0 opacity-100"
			leave-active-class="transition-all duration-300 ease-in" leave-from-class="translate-y-0 opacity-100"
			leave-to-class="translate-y-full opacity-0">
			<div v-if="showResultSheet && scanResult"
				class="absolute bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-2xl rounded-t-[32px] border-t border-emerald-500/20 shadow-[0_-10px_40px_rgba(0,0,0,0.7)] pb-safe-bottom">
				<div class="flex justify-center pt-3 pb-1">
					<div class="w-10 h-1 rounded-full bg-emerald-500/30" />
				</div>

				<div class="px-6 pb-6 pt-2">
					<!-- Product Header -->
					<div class="flex items-start gap-4 mb-5">
						<div
							class="w-20 h-20 rounded-2xl overflow-hidden bg-slate-800 shrink-0 border border-emerald-500/20 shadow-sm">
							<img fetchpriority="high" :src="scanResult.image" class="w-full h-full object-cover"
								alt="Product" />
						</div>
						<div class="flex-1 min-w-0">
							<div class="flex items-center gap-2 mb-1">
								<span
									class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">
									{{ scanResult.category }}
								</span>
								<span class="text-[10px] text-slate-400">{{ formattedTime(scanResult.timestamp)
								}}</span>
							</div>
							<h2 class="text-lg font-bold text-white leading-tight truncate">{{ scanResult.name }}</h2>
							<div class="flex items-center gap-2 mt-1.5">
								<div class="flex items-center gap-0.5">
									<svg v-for="i in 5" :key="i" class="w-3.5 h-3.5"
										:class="i <= Math.round(scanResult.rating || 0) ? 'text-amber-400 fill-amber-400' : 'text-slate-700'"
										viewBox="0 0 20 20">
										<path
											d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
									</svg>
								</div>
								<span class="text-xs text-slate-400">{{ scanResult.rating }}</span>
							</div>
						</div>
						<div class="text-right shrink-0">
							<p class="text-xl font-bold text-white">{{ scanResult.price }}</p>
							<p class="text-[10px] text-emerald-400 font-medium">In Stock</p>
						</div>
					</div>

					<!-- Confidence Bar -->
					<div class="mb-5">
						<div class="flex items-center justify-between mb-1.5">
							<span class="text-[11px] text-slate-400 font-medium">Match Confidence</span>
							<span class="text-[11px] font-bold" :class="scanConfidenceColor">{{ scanResult.confidence
							}}%</span>
						</div>
						<div class="h-1.5 rounded-full bg-slate-800 overflow-hidden">
							<div class="h-full rounded-full transition-all duration-1000 ease-out"
								:class="scanResult.confidence >= 90 ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : scanResult.confidence >= 70 ? 'bg-amber-400' : 'bg-rose-400'"
								:style="{ width: scanResult.confidence + '%' }" />
						</div>
					</div>

					<!-- Action Buttons -->
					<div class="flex gap-3">
						<button type="button" @click="dismissResult" aria-label="scan-again"
							class="flex-1 py-3 rounded-2xl bg-slate-800 text-slate-200 text-sm font-semibold hover:bg-slate-700 active:scale-[0.98] transition-all border border-slate-700">
							Scan Again
						</button>
						<button type="button" aria-label="view-details"
							class="flex-1 py-3 rounded-2xl bg-green-500 text-slate-950 text-sm font-bold hover:bg-emerald-400 active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(16,185,129,0.4)]">
							View Details
						</button>
					</div>
				</div>
			</div>
		</Transition>

		<!-- Hidden Controls -->
		<input aria-label="hidden" ref="fileInputRef" type="file" accept="image/*" class="hidden"
			@change="handleFileUpload" />
		<canvas ref="canvasRef" class="hidden" />
	</div>
</template>

<style scoped>
.pt-safe-top {
	padding-top: max(1rem, env(safe-area-inset-top));
}

.pb-safe-bottom {
	padding-bottom: max(1.25rem, env(safe-area-inset-bottom));
}

@keyframes scan-line {
	0% {
		top: 0;
		opacity: 0;
	}

	10% {
		opacity: 1;
	}

	90% {
		opacity: 1;
	}

	100% {
		top: 100%;
		opacity: 0;
	}
}

.animate-scan-line {
	animation: scan-line 1.5s ease-in-out infinite;
}

@keyframes success-flash {
	0% {
		opacity: 1;
		transform: scale(1);
	}

	50% {
		opacity: 0.5;
		transform: scale(1.02);
	}

	100% {
		opacity: 0;
		transform: scale(1.05);
	}
}

.animate-success-flash {
	animation: success-flash 0.8s ease-out forwards;
}
</style>