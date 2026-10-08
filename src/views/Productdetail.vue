<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick, reactive } from 'vue'
import { storeToRefs } from 'pinia'
import { Send, Truck } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import { Check, ShoppingCart, Store, MessageCircle, Heart } from 'lucide-vue-next'

import Swal from 'sweetalert2'

import { useAuthStore } from '../stores/auth.store'
import { useProductStore } from '../stores/product.store'
import { useCartStore } from '../stores/cartStore'
import { useProductReviewStore } from '../stores/ProductReview.store'

import type { AuthSession } from '../types/auth'
import type { AddToCartRequest } from '../types/addToCart'
import type { ProductReviewPage, ReviewCreateRequest } from '../types/ProductReview'
import type { ProductResponse } from '../types/Product'

import * as AddToCartService from '../services/addToCartService'
import { retrievedProduct } from '../services/productService'
import ProductCommentAndReview from '../utils/ProductCommentAndReview.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const productStore = useProductStore()
const cartStore = useCartStore()
const productReviewStore = useProductReviewStore()

const { productDetail, productResponse, loading, loadingDetail } = storeToRefs(productStore)

const authSession: Partial<AuthSession> = JSON.parse(localStorage.getItem('auth_session') || sessionStorage.getItem('auth_session') || '{}')

const loadError = ref<string | null>(null)
const rating = 4.8
const reviewCount = 132
const productReviewPage = ref<ProductReviewPage | null>(null)
const currentProduct = computed(() => productDetail.value)
const isExpanded = ref(false)
const isLoading = loading

const reviewCreateRequest = ref<ReviewCreateRequest>({
	productId: route.params.id as string,
	rating: 0,
	comment: ''
})

async function loadProduct() {
	try {
		loadError.value = null

		await productStore.filterProduct(route.params.id as string)

		if (currentProduct.value?.categoryId) {
			await productStore.fetchProductByCategoryId(currentProduct.value.categoryId)
		}
	} catch (e: any) {
		loadError.value = e?.message ?? 'Failed to load recommendations'
	}
}

onMounted(loadProduct)

onMounted(async () => {
	if (route.params.id) {
		reviewCreateRequest.value.productId = route.params.id as string
		await productReviewStore.getMessageProductReviews(route.params.id as string)
		productReviewPage.value = productReviewStore.productReviewPage
		console.log('productReviewPage.value', productReviewPage.value)
	}
})

watch(
	() => route.params.id,
	() => {
		activeImage.value = 0
		quantity.value = 1
		selectedColorId.value = null
		moreProducts.value = []
		moreCurrentPage.value = 0
		hasMoreProducts.value = true
		loadProduct()
	}
)

const activeImage = ref(0)
const galleryContainerRef = ref<HTMLElement | null>(null)
let isSyncingScroll = false
let scrollRaf: number | null = null

const allImages = computed(() => {
	if (!currentProduct.value) return []
	const gallery = currentProduct.value.productImages?.map((img: any) => ({ id: img.id, url: img.url })) ?? []
	return [{ id: 'thumbnail', url: currentProduct.value.thumbnail }, ...gallery]
})

function scrollToImage(index: number) {
	const container = galleryContainerRef.value
	if (!container) return
	isSyncingScroll = true
	activeImage.value = index
	container.scrollTo({ left: index * container.clientWidth, behavior: 'smooth' })
	setTimeout(() => { isSyncingScroll = false }, 400)
}

function goPrevImage() {
	if (activeImage.value > 0) scrollToImage(activeImage.value - 1)
}

function goNextImage() {
	if (activeImage.value < allImages.value.length - 1) scrollToImage(activeImage.value + 1)
}

function handleGalleryScroll() {
	if (isSyncingScroll) return
	const container = galleryContainerRef.value
	if (!container) return
	if (scrollRaf) cancelAnimationFrame(scrollRaf)
	scrollRaf = requestAnimationFrame(() => {
		const index = Math.round(container.scrollLeft / container.clientWidth)
		if (index !== activeImage.value) activeImage.value = index
	})
}

const isFullscreenOpen = ref(false)
const fullscreenIndex = ref(0)
const fullscreenScale = ref(1)
const fullscreenTranslate = reactive({ x: 0, y: 0 })

const fullscreenImages = computed(() => allImages.value.map((img) => img.url))

function resetFullscreenTransform() {
	fullscreenScale.value = 1
	fullscreenTranslate.x = 0
	fullscreenTranslate.y = 0
}

function openFullscreen() {
	fullscreenIndex.value = activeImage.value
	resetFullscreenTransform()
	isFullscreenOpen.value = true
	document.body.style.overflow = 'hidden'
}

function closeFullscreen() {
	isFullscreenOpen.value = false
	document.body.style.overflow = ''
	scrollToImage(fullscreenIndex.value)
}

function nextFullscreenImage() {
	resetFullscreenTransform()
	fullscreenIndex.value = (fullscreenIndex.value + 1) % fullscreenImages.value.length
}

function prevFullscreenImage() {
	resetFullscreenTransform()
	fullscreenIndex.value =
		(fullscreenIndex.value - 1 + fullscreenImages.value.length) % fullscreenImages.value.length
}

function toggleDoubleTapZoom() {
	if (fullscreenScale.value > 1) {
		resetFullscreenTransform()
	} else {
		fullscreenScale.value = 2.5
	}
}

function handleWheelZoom(e: WheelEvent) {
	const delta = e.deltaY > 0 ? -0.15 : 0.15
	fullscreenScale.value = Math.min(4, Math.max(1, fullscreenScale.value + delta))
	if (fullscreenScale.value === 1) {
		fullscreenTranslate.x = 0
		fullscreenTranslate.y = 0
	}
}

const touchState = reactive({
	startX: 0,
	startY: 0,
	startDistance: 0,
	startScale: 1,
	pinching: false,
	panning: false,
	panStartX: 0,
	panStartY: 0
})

function getTouchDistance(touches: TouchList) {
	const [a, b] = [touches[0], touches[1]]
	return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}

function handleTouchStart(e: TouchEvent) {
	if (e.touches.length === 2) {
		touchState.pinching = true
		touchState.startDistance = getTouchDistance(e.touches)
		touchState.startScale = fullscreenScale.value
	} else if (e.touches.length === 1) {
		touchState.startX = e.touches[0].clientX
		touchState.startY = e.touches[0].clientY
		if (fullscreenScale.value > 1) {
			touchState.panning = true
			touchState.panStartX = fullscreenTranslate.x
			touchState.panStartY = fullscreenTranslate.y
		}
	}
}

function handleTouchMove(e: TouchEvent) {
	if (touchState.pinching && e.touches.length === 2) {
		const ratio = getTouchDistance(e.touches) / touchState.startDistance
		fullscreenScale.value = Math.min(4, Math.max(1, touchState.startScale * ratio))
	} else if (touchState.panning && e.touches.length === 1) {
		const dx = e.touches[0].clientX - touchState.startX
		const dy = e.touches[0].clientY - touchState.startY
		fullscreenTranslate.x = touchState.panStartX + dx / fullscreenScale.value
		fullscreenTranslate.y = touchState.panStartY + dy / fullscreenScale.value
	}
}

function handleTouchEnd(e: TouchEvent) {
	if (fullscreenScale.value === 1 && !touchState.pinching && e.changedTouches.length) {
		const dy = e.changedTouches[0].clientY - touchState.startY
		const dx = e.changedTouches[0].clientX - touchState.startX
		if (Math.abs(dy) > 100 && Math.abs(dy) > Math.abs(dx)) {
			closeFullscreen()
		} else if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy)) {
			dx < 0 ? nextFullscreenImage() : prevFullscreenImage()
		}
	}
	touchState.pinching = false
	touchState.panning = false
	if (fullscreenScale.value <= 1) resetFullscreenTransform()
}

const fullscreenImgStyle = computed(() => ({
	transform: `scale(${fullscreenScale.value}) translate(${fullscreenTranslate.x}px, ${fullscreenTranslate.y}px)`,
	transition: touchState.pinching || touchState.panning ? 'none' : 'transform 0.2s ease',
	cursor: fullscreenScale.value > 1 ? 'grab' : 'default'
}))

const selectedColorId = ref<string | null>(null)

function selectColor(colorId: string) {
	selectedColorId.value = colorId
}

function swatchStyle(color: { hex?: string; name: string }) {
	return { backgroundColor: color.hex ?? color.name }
}

const quantity = ref(1)

function increment() {
	const stock = currentProduct.value?.availableStock ?? 0
	if (quantity.value >= stock) {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'warning',
			title: `Maximum stock reached, you can only buy ${stock} items`,
			timer: 3000,
			showConfirmButton: false
		})
		return
	}
	quantity.value += 1
}

function decrement() {
	if (quantity.value > 1) quantity.value -= 1
}

const isWishlisted = ref(false)
function toggleWishlist() {
	isWishlisted.value = !isWishlisted.value
}

const tabs = ['Description', 'Reviews']
const activeTab = ref(tabs[0])

const craftBullets = [
	'100% Grade-A Mongolian cashmere',
	'Italian silk lining, fully breathable',
	'Horn buttons, sustainably sourced',
	'Hidden interior pocket'
]

const addedToCart = ref(new Set<string>())
const isAdding = ref(false)

async function addToCart(id?: string) {
	if (!id) return

	if (!authSession.user?.id) {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'info',
			title: 'Please log in to add items to your cart',
			timer: 3000,
			showConfirmButton: false
		})
		return
	}

	try {
		addedToCart.value.add(id)
		isAdding.value = true

		const payload: AddToCartRequest = {
			userId: authSession.user.id,
			productId: id,
			quantity: 1
		}

		const response = await AddToCartService.AddToCart(payload)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: response.message,
			timer: 3000,
			showConfirmButton: false
		})

		await cartStore.fetchCart(authSession.user.id)
		setTimeout(() => addedToCart.value.delete(id), 1500)
	} catch (error: any) {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: error.message,
			timer: 3000,
			showConfirmButton: false
		})
	} finally {
		isAdding.value = false
	}
}

const isShareOpen = ref(false)
const selectedProductForShare = ref<any>(null)
const shareComment = ref("")
const recentFriends = ref([
	{ id: 1, name: 'Chhŭn ChhŭnLy', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80' },
	{ id: 2, name: 'Hun Seyha', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80' },
	{ id: 3, name: 'Makara ィ', avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=100&q=80' },
	{ id: 4, name: 'វង្ស ស្រីនិច', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&q=80' },
	{ id: 5, name: 'Un Lucky', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80' },
	{ id: 6, name: 'So Phors', avatar: 'https://images.unsplash.com/photo-1628157582853-a796fa650a6a?auto=format&fit=crop&w=100&q=80' }
])

function openShareDialog(product: any) {
	selectedProductForShare.value = product
	isShareOpen.value = true
	document.body.style.overflow = 'hidden'
}

function closeShareDialog() {
	isShareOpen.value = false
	shareComment.value = ""
	document.body.style.overflow = ''
}

function handleShareNow() {
	Swal.fire({
		toast: true,
		position: 'top-end',
		icon: 'success',
		title: 'Shared successfully!',
		showConfirmButton: false,
		timer: 2000
	})
	closeShareDialog()
}

function copyLinkToClipboard() {
	const productUrl = window.location.origin + `/product-detail/${selectedProductForShare.value?.id}`
	navigator.clipboard.writeText(productUrl)
	Swal.fire({
		toast: true,
		position: 'top-end',
		icon: 'success',
		title: 'Link copied to clipboard!',
		showConfirmButton: false,
		timer: 2000
	})
}

function goToProductDetail(id: string) {
	router.push({ name: 'product-detail', params: { id } })
}

const FLASH_SALE_DURATION = 21 * 3600 + 30 * 60 + 41 // 21:30:41
const countdownSeconds = ref(FLASH_SALE_DURATION)
let countdownTimer: number | undefined

const countdownDisplay = computed(() => {
	const h = Math.floor(countdownSeconds.value / 3600)
	const m = Math.floor((countdownSeconds.value % 3600) / 60)
	const s = countdownSeconds.value % 60
	const pad = (n: number) => String(n).padStart(2, '0')
	return `${pad(h)}:${pad(m)}:${pad(s)}`
})

const discountPercent = computed(() => (currentProduct.value?.salePrice ? 27 : null))

onMounted(() => {
	countdownTimer = window.setInterval(() => {
		if (countdownSeconds.value > 0) countdownSeconds.value -= 1
	}, 1000)
})

onBeforeUnmount(() => {
	if (countdownTimer) clearInterval(countdownTimer)
})

const goBack = () => {
	router.push('/inventory')
}
const selectedRating = ref(0)
const comment = ref('')

function selectRating(n: number) {
	selectedRating.value = n
	reviewCreateRequest.value.rating = n
}

function submitReview() {
	emit('submit', {
		rating: selectedRating.value,
		comment: comment.value
	})
}

const handleCreateMessageReview = async () => {
	try {
		const productId = route.params.id as string

		if (!reviewCreateRequest.value.rating || !productId) {
			return
		}

		const response = await productReviewStore.createReview(
			productId,
			reviewCreateRequest.value,
		)

		reviewCreateRequest.value.rating = 0
		reviewCreateRequest.value.comment = ''
	} catch (error) {
		console.error('Failed to submit review:', error)
	}
}

// --- True Zero-Action Infinite Scroll for Reviews ---
const isLoadingReviews = ref(false)
const reviewSentinelRef = ref<HTMLElement | null>(null)
let reviewObserver: IntersectionObserver | null = null

async function loadMoreReviews() {
	if (!productReviewPage.value?.hasNext || isLoadingReviews.value) return

	try {
		isLoadingReviews.value = true
		await productReviewStore.getMessageProductReviews(route.params.id as string)
		productReviewPage.value = productReviewStore.productReviewPage
	} catch (error) {
		console.error('Failed to load more reviews:', error)
	} finally {
		isLoadingReviews.value = false
	}
}

function checkReviewSentinel() {
	if (!reviewSentinelRef.value || activeTab.value !== 'Reviews' || !productReviewPage.value?.hasNext || isLoadingReviews.value) return
	const rect = reviewSentinelRef.value.getBoundingClientRect()
	if (rect.top <= (window.innerHeight || document.documentElement.clientHeight) + 300) {
		loadMoreReviews()
	}
}

function setupReviewObserver() {
	if (reviewObserver) {
		reviewObserver.disconnect()
		reviewObserver = null
	}
	if (typeof IntersectionObserver === 'undefined') return

	reviewObserver = new IntersectionObserver((entries) => {
		const [entry] = entries
		if (entry?.isIntersecting && activeTab.value === 'Reviews' && productReviewPage.value?.hasNext && !isLoadingReviews.value) {
			loadMoreReviews()
		}
	}, {
		root: null,
		rootMargin: '300px 0px',
		threshold: 0
	})

	if (reviewSentinelRef.value) {
		reviewObserver.observe(reviewSentinelRef.value)
	}
}

watch(reviewSentinelRef, (newEl) => {
	if (reviewObserver) {
		reviewObserver.disconnect()
		if (newEl) reviewObserver.observe(newEl)
	}
})

watch(activeTab, (newTab) => {
	if (newTab === 'Reviews') {
		nextTick(() => {
			setupReviewObserver()
			checkReviewSentinel()
		})
	}
})

// --- True Zero-Action Infinite Scroll for Bottom Products / Recommendations ---
const moreProducts = ref<ProductResponse[]>([])
const moreCurrentPage = ref(0)
const morePageSize = ref(8)
const hasMoreProducts = ref(true)
const isLoadingMoreProducts = ref(false)
const productSentinelRef = ref<HTMLElement | null>(null)
let productObserver: IntersectionObserver | null = null

const displayRecommendations = computed(() => {
	const base = productResponse.value || []
	const baseIds = new Set(base.map(p => p.id))
	const extra = moreProducts.value.filter(p => !baseIds.has(p.id) && p.id !== currentProduct.value?.id)
	return [...base, ...extra]
})

async function loadMoreProducts() {
	if (!hasMoreProducts.value || isLoadingMoreProducts.value) return

	try {
		isLoadingMoreProducts.value = true
		const response = await retrievedProduct(moreCurrentPage.value, morePageSize.value)
		const pageData = response

		const existingIds = new Set([...displayRecommendations.value.map(p => p.id), currentProduct.value?.id || ''])
		const newItems = (pageData.content || []).filter(p => !existingIds.has(p.id))
		moreProducts.value.push(...newItems)

		hasMoreProducts.value = pageData.hasNext ?? false
		moreCurrentPage.value++

		await nextTick()
		checkProductSentinel()
	} catch (error) {
		console.error('Failed to load more products:', error)
	} finally {
		isLoadingMoreProducts.value = false
	}
}

function checkProductSentinel() {
	if (!productSentinelRef.value || !hasMoreProducts.value || isLoadingMoreProducts.value) return
	const rect = productSentinelRef.value.getBoundingClientRect()
	if (rect.top <= (window.innerHeight || document.documentElement.clientHeight) + 350) {
		loadMoreProducts()
	}
}

function setupProductObserver() {
	if (productObserver) {
		productObserver.disconnect()
		productObserver = null
	}
	if (typeof IntersectionObserver === 'undefined') return

	productObserver = new IntersectionObserver((entries) => {
		const [entry] = entries
		if (entry?.isIntersecting && hasMoreProducts.value && !isLoadingMoreProducts.value) {
			loadMoreProducts()
		}
	}, {
		root: null,
		rootMargin: '350px 0px',
		threshold: 0
	})

	if (productSentinelRef.value) {
		productObserver.observe(productSentinelRef.value)
	}
}

watch(productSentinelRef, (newEl) => {
	if (productObserver) {
		productObserver.disconnect()
		if (newEl) productObserver.observe(newEl)
	}
})

function handleScroll() {
	checkReviewSentinel()
	checkProductSentinel()
}

onMounted(() => {
	window.addEventListener('scroll', handleScroll, { passive: true })
	const mainEl = document.querySelector('main')
	if (mainEl) {
		mainEl.addEventListener('scroll', handleScroll, { passive: true })
	}
	nextTick(() => {
		setupProductObserver()
		setupReviewObserver()
	})
})

onBeforeUnmount(() => {
	if (reviewObserver) reviewObserver.disconnect()
	if (productObserver) productObserver.disconnect()
	window.removeEventListener('scroll', handleScroll)
	const mainEl = document.querySelector('main')
	if (mainEl) {
		mainEl.removeEventListener('scroll', handleScroll)
	}
})

const emit = defineEmits(['submit'])
</script>

<template>
	<div class="w-full h-full overflow-y-auto px-0 pt-0 pb-24 lg:pb-8 space-y-8 overscroll-contain no-scrollbar" @scroll.passive="handleScroll">
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
			<div>
				<div class="relative group">
					<div ref="galleryContainerRef"
						class="no-scrollbar flex overflow-x-auto snap-x snap-mandatory scroll-smooth rounded-lg aspect-square sm:aspect-4/5 w-full max-h-[70vh] sm:max-h-none bg-neutral-100"
						@scroll="handleGalleryScroll">
						<div v-for="(image, index) in allImages" :key="image.id ?? index"
							class="relative w-full h-full shrink-0 snap-center cursor-zoom-in" @click="openFullscreen">
							<img loading="lazy" :src="image.url" class="absolute inset-0 h-full w-full object-cover" :alt="image.url" />
						</div>
					</div>

					<span v-if="currentProduct?.availableStock === 0"
						class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm z-10">
						Sold out
					</span>
					<span v-else-if="(currentProduct?.availableStock ?? 0) > 0 && currentProduct?.salePrice"
						class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm z-10">
						Sale
					</span>

					<!-- mobile-only "1/3" style counter, like the reference screenshot -->
					<span v-if="allImages.length > 1"
						class="lg:hidden absolute top-1.5 right-1.5 bg-black/50 text-white text-[10px] font-medium px-2 py-0.5 rounded-full z-10">
						{{ activeImage + 1 }}/{{ allImages.length }}
					</span>

					<button v-if="allImages.length > 1 && activeImage > 0" type="button" @click="goPrevImage"
						class="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/85 hover:bg-white items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition z-10">
						‹
					</button>
					<button v-if="allImages.length > 1 && activeImage < allImages.length - 1" type="button"
						@click="goNextImage"
						class="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/85 hover:bg-white items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition z-10">
						›
					</button>

					<div v-if="allImages.length > 1"
						class="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-1 z-10">
						<span v-for="(image, index) in allImages" :key="'dot-' + index"
							class="h-1.5 rounded-full transition-all bg-white"
							:class="index === activeImage ? 'w-4 opacity-100' : 'w-1.5 opacity-50'" />
					</div>

					<button type="button" @click.stop="openFullscreen"
						class="absolute bottom-1.5 right-1.5 h-7 w-7 rounded-full bg-white/90 flex items-center justify-center shadow-sm z-10"
						aria-label="View fullscreen">
						<svg class="h-4 w-4 text-stone-900" viewBox="0 0 24 24" fill="none" stroke="currentColor"
							stroke-width="2">
							<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
						</svg>
					</button>
				</div>

				<div class="flex gap-2 mt-4 overflow-x-auto pr-1 no-scrollbar">
					<button v-for="(image, index) in allImages" :key="'thumb-' + (image.id ?? index)"
						@click=" scrollToImage(index)" class="w-10 h-10 rounded-md overflow-hidden border-2 shrink-0"
						:class="activeImage === index ? 'border-blue-700' : 'border-transparent'">
						<img loading="lazy" :src="image.url" class="w-full h-full object-cover" :alt="image.url" />
					</button>
				</div>
			</div>
			<div class="flex flex-col">
				<div class="order-1 lg:hidden mt-0 rounded-xl overflow-hidden border border-green-600 shadow-sm">
					<div class="bg-linear-to-r from-green-600 to-green-500 px-3 py-1 flex items-center justify-between">
						<span class="text-white font-bold text-sm">New User Exclusive</span>
						<span class="text-white text-xs font-bold">
							Ends in <span class="font-mono font-bold">{{ countdownDisplay }}</span>
						</span>
					</div>
					<div class="bg-red-50 px-3 py-3 flex items-center gap-2">
						<span class="text-red-600 text-lg font-bold">$</span>
						<span class="text-red-600 text-sm font-extrabold leading-none">{{ currentProduct?.salePrice
						}}</span>
						<span v-if="discountPercent"
							class="ml-1 text-[11px] font-semibold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded">
							-{{ discountPercent }}%
						</span>
					</div>
				</div>
				<!-- <p class="order-2 lg:hidden mt-2 text-xs font-medium text-orange-600">$2.8 off over $3</p> -->

				<h1 class="order-3 lg:order-1 mt-4 lg:mt-0 text-2xl font-semibold text-stone-900">{{
					currentProduct?.name }}</h1>
				<!-- 
				<div class="order-4 lg:order-2 flex items-center gap-2 mt-2">
					<div class="rating rating-sm">
						<input v-for="n in 5" :key="n" type="radio" name="rating" class="mask mask-star-2 bg-amber-400"
							:checked="n <= Math.round(rating)" disabled />
					</div>
					<span class="text-xs text-neutral-500">{{ rating }} ({{ reviewCount }})</span>
				</div> -->

				<p class="hidden lg:block lg:order-3 text-2xl font-medium mt-4 text-stone-900">${{
					currentProduct?.salePrice }}</p>

				<div class="order-5 lg:hidden mt-4 flex items-center gap-3 text-xs text-stone-500">
					<span>2K+ sold</span>
					<span class="text-stone-300">|</span>
					<span>891 Added to cart</span>
					<span class="text-stone-300">|</span>
					<span>177 Repurchased</span>
				</div>

				<!-- MOBILE ONLY: shipping banners -->
				<div
					class="order-6 lg:hidden mt-3 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-2">
					<span class="text-base">
						<Truck />
					</span>
					<span class="text-xs font-medium text-stone-700">Free shipping over $14 | Local returns</span>
				</div>
				<div class="order-6 lg:hidden mt-2 space-y-1">
					<p class="text-xs font-medium text-orange-600">Up to $4 shipping discount for new user</p>
					<p class="text-xs text-emerald-600">Shipping out today | 10-13 days after seller ships</p>
					<p class="text-xs text-stone-500">Standard shipping worldwide</p>
				</div>

				<!-- Color swatches — same on both breakpoints -->
				<div class="order-7 lg:order-4 mt-6" v-if="currentProduct?.colourDto?.length">
					<p class="text-sm font-medium mb-2 text-stone-800">
						Color:
						<span class="text-neutral-500">
							{{currentProduct.colourDto.find(c => c.id === selectedColorId)?.name ??
								currentProduct.colourDto[0]?.name}}
						</span>
					</p>
					<div class="flex gap-3">
						<button v-for="color in currentProduct.colourDto" :key="color.id" :aria-label="color.name"
							@click=" selectColor(color.id)" class="h-7 w-7 rounded-full border-2 transition"
							:class="(selectedColorId ?? currentProduct.colourDto[0]?.id) === color.id ? 'border-blue-700 scale-110' : 'border-stone-200'"
							:style="swatchStyle(color)" />
					</div>
				</div>
z
				<!-- Quantity + inline Add to cart — desktop shows the button, mobile relies on the sticky bar -->
				<div class="order-8 lg:order-5 flex items-center gap-3 mt-6">
					<div class="join">
						<button class="btn btn-sm join-item border-stone-200 bg-white text-stone-800"
							@click="decrement">-</button>
						<span class="btn btn-sm join-item btn-disabled w-10 bg-stone-50 text-stone-800 font-semibold">{{
							quantity }}</span>
						<button class="btn btn-sm join-item border-stone-200 bg-white text-stone-800"
							@click="increment">+</button>
					</div>
					<button
						class="hidden lg:flex btn bg-blue-800 hover:bg-blue-990 border-none text-white flex-1 font-semibold uppercase text-xs"
						:class="{ loading: isAdding }" :disabled="isAdding || currentProduct?.availableStock === 0"
						@click.stop=" addToCart(currentProduct?.id)">
						{{ isAdding ? '' : 'Add to cart' }}
					</button>
				</div>

				<!-- Wishlist / share — same on both breakpoints -->
				<div class="order-9 lg:order-6 flex gap-3 mt-3">
					<button
						class="btn btn-outline btn-sm border-stone-300 text-stone-700 hover:bg-stone-50 flex-1 text-xs"
						@click="toggleWishlist">
						<svg class="h-4 w-4" :fill="isWishlisted ? 'currentColor' : 'none'" viewBox="0 0 24 24"
							stroke="currentColor" stroke-width="1.8">
							<path
								d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
						</svg>
						{{ isWishlisted ? 'Wishlisted' : 'Wishlist' }}
					</button>
					<button
						class="btn btn-outline btn-sm border-stone-300 text-stone-700 hover:bg-stone-50 flex-1 text-xs"
						@click=" openShareDialog(currentProduct)">Share</button>
				</div>
			</div>
		</div>

		<div class="mt-4">
			<div class="tabs tabs-bordered border-stone-200">
				<a v-for="tab in tabs" :key="tab" class="tab border-stone-300 text-stone-600 transition-all" :class="{
					'tab-active font-bold text-blue-800 !border-blue-800': activeTab === tab,
					'font-normal': activeTab !== tab
				}" @click="activeTab = tab">
					{{ tab }}
				</a>
			</div>
			<div v-if="activeTab === 'Description'" class="grid grid-cols-1 lg:grid-cols-2 gap-2 mt-0 items-center">
				<div>
					<p @click="isExpanded = !isExpanded" :class="[
						'text-sm text-stone-500 leading-relaxed cursor-pointer transition-all duration-300',
						!isExpanded ? 'line-clamp-3' : ''
					]" :title="isExpanded ? 'Click to collapse' : 'Click to read more'">
						{{ currentProduct?.description }}
					</p>
					<button @click="isExpanded = !isExpanded"
						class="mt-1 text-xs font-semibold text-stone-700 hover:underline focus:outline-none">
						{{ isExpanded ? 'Show less' : 'Read more' }}
					</button>
				</div>

				<div class="aspect-square bg-stone-100 rounded-lg overflow-hidden max-h-[350px]">
					<img loading="lazy" :src="currentProduct?.thumbnail" class="w-full h-full object-cover" :alt="currentProduct?.thumbnail" />
				</div>
			</div>
			<!-- <div v-if="activeTab === 'Description'" class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4 items-center">
				<p class="text-sm text-stone-500 leading-relaxed">{{ currentProduct?.description }}</p>
				<div class="aspect-square bg-stone-100 rounded-lg overflow-hidden max-h-[350px]">
					<img loading="lazy" :src="currentProduct?.thumbnail" class="w-full h-full object-cover" />
				</div>
			</div> -->

			<div v-else class="py-4 text-sm text-zinc-500">
				<h2 class="text-base font-bold text-zinc-800 mb-2">Mastering the elements</h2>
				<div class="order-4 lg:order-2 flex items-center gap-2 mt-2">
					<div class="rating rating-sm">
						<input aria-label="Rating" v-for="n in 5" :key="n" type="radio" name="rating"
							class="mask mask-star-2 bg-emerald-500" :checked="n === selectedRating"
							@click="selectRating(n)" />
					</div>
					<span v-if="selectedRating" class="text-xs text-zinc-500">
						{{ selectedRating }} / 5
					</span>
				</div>
				<div v-if="selectedRating" class="mt-3">
					<label class="block text-xs font-medium text-zinc-700 mb-1">
						Tell us more (optional)
					</label>
					<div class="relative flex items-center">
						<input aria-label="Review" type="text" v-model="reviewCreateRequest.comment" maxlength="2000"
							placeholder="What did you like or dislike?"
							class="w-full rounded-md border border-zinc-300 py-2 pl-3 pr-10 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500" />

						<button type="button"
							class="absolute right-1.5 flex items-center justify-center rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
							@click="handleCreateMessageReview()" title="Submit review">
							<Send class="h-4 w-4" />
						</button>
					</div>
				</div>
				<!-- <div v-else class="mt-2 p-2"> -->
				<ProductCommentAndReview :reviews="productReviewPage?.content ?? []"
					:total="productReviewPage?.totalElements ?? 0" :has-next="productReviewPage?.hasNext ?? false"
					@load-more="loadMoreReviews" />

				<!-- True Zero-Action Infinite Scroll Sentinel for Reviews -->
				<div ref="reviewSentinelRef" class="w-full py-4 flex items-center justify-center">
					<div v-if="isLoadingReviews" class="flex items-center gap-2 text-stone-500 text-xs font-medium">
						<span class="loading loading-spinner loading-sm text-[#14A44D]"></span>
						<span>Loading more reviews...</span>
					</div>
				</div>
				<!-- </div> -->
			</div>
		</div>

		<div class="mt-0 pt-3 border-stone-200">
			<h3 class="text-base font-bold text-stone-900 mb-4">Complete the look</h3>
			<div v-if="loadError"
				class="mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
				<span>{{ loadError }}</span>
				<button type="button" class="font-medium underline" @click="loadProduct">Retry</button>
			</div>

			<div v-if="isLoading" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
				<div v-for="n in 4" :key="n" class="animate-pulse rounded border border-gray-200 bg-white p-2">
					<div class="aspect-4/3 w-full rounded bg-stone-200" />
					<div class="mt-2 h-3 w-1/2 rounded bg-stone-200" />
					<div class="mt-2 h-4 w-3/4 rounded bg-stone-200" />
				</div>
			</div>

			<div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
				<article v-for="p in displayRecommendations" :key="p.id" @click=" goToProductDetail(p.id)"
					class="bg-white rounded-lg shadow-sm p-2 border border-stone-200 text-xs cursor-pointer group flex flex-col justify-between">
					<div class="flex flex-col h-full justify-between">
						<div class="space-y-1.5 grow">
							<div class="relative aspect-4/3 w-full rounded overflow-hidden bg-stone-50">
								<img loading="lazy" :src="p.thumbnail" :alt="p.name"
									class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
								<span v-if="p.availableStock <= 0"
									class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">Sold
									out</span>
								<span v-else
									class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm">Sale</span>
							</div>
							<p class="text-[10px] font-semibold text-stone-400 uppercase truncate">{{ p.categoryName }}
							</p>
							<div class="flex items-start justify-between gap-2">
								<p class="text-xs font-semibold text-stone-900 truncate flex-1">{{ p.name }}</p>
								<span class="font-bold text-blue-800 shrink-0">${{ p.salePrice }}</span>
							</div>
						</div>

						<div class="mt-2">
							<button v-if="p.isActive && p.availableStock > 0" type="button"
								@click.stop=" addToCart(p.id)"
								class="w-full flex items-center justify-center gap-1 bg-color text-white text-[10px] font-semibold uppercase px-2 py-1.5 rounded hover:bg-emerald-700 transition-colors"
								:disabled="addedToCart.has(p.id)">
								<Check v-if="addedToCart.has(p.id)" :size="12" />
								<ShoppingCart v-else :size="12" />
								{{ addedToCart.has(p.id) ? 'Added' : 'Add' }}
							</button>
							<button v-else type="button" disabled
								class="w-full bg-stone-100 text-stone-400 text-[10px] font-semibold uppercase px-2 py-1.5 rounded cursor-not-allowed">Sold
								out</button>
						</div>
					</div>
				</article>
			</div>

			<!-- True Zero-Action Infinite Scroll Sentinel for Bottom Products -->
			<div ref="productSentinelRef" class="w-full py-8 flex flex-col items-center justify-center">
				<div v-if="isLoadingMoreProducts" class="flex items-center gap-2 text-stone-500 text-xs font-medium">
					<span class="loading loading-spinner loading-sm text-[#14A44D]"></span>
					<span>Loading more products...</span>
				</div>
				<div v-else-if="!hasMoreProducts && displayRecommendations.length > 0" class="text-xs text-stone-400 py-2 font-medium">
					You've viewed all recommended items
				</div>
			</div>
		</div>
	</div>

	<div
		class="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 flex items-stretch h-16 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
		<button type="button" class="flex flex-col items-center justify-center w-14 gap-0.5 text-stone-600">
			<Store :size="18" />
			<span class="text-[10px]">Store</span>
		</button>
		<button @click="router.push('/chart')" type="button"
			class="flex flex-col items-center justify-center w-14 gap-0.5 text-stone-600">
			<MessageCircle :size="18" />
			<span class="text-[10px]">Chat</span>
		</button>
		<button type="button" class="flex flex-col items-center justify-center w-14 gap-0.5 text-stone-600">
			<Heart :size="18" :fill="isWishlisted ? 'currentColor' : 'none'"
				:class="isWishlisted ? 'text-red-600' : ''" />
			<span class="text-[10px]">Wishlist</span>
		</button>
		<button type="button" @click=" addToCart(currentProduct?.id)"
			class="flex flex-col items-center justify-center w-14 gap-0.5 text-stone-600 relative">
			<ShoppingCart :size="18" />
			<span class="text-[10px]"> Cart</span>
			<span v-if="addedToCart.size"
				class="absolute top-1.5 right-2.5 bg-red-600 text-[9px] rounded-full h-4 w-4 flex items-center justify-center">{{
					addedToCart.size }}</span>
		</button>
		<button type="button" @click="toggleWishlist"
			class="flex-1 bg-green-600 hover:bg-green-700 text-white flex flex-col items-center justify-center gap-0"
			:disabled="isAdding || currentProduct?.availableStock === 0">
			<span class="text-sm font-bold">{{ isAdding ? 'Adding…' : `From $${currentProduct?.salePrice}` }}</span>
			<span class="text-[10px] font-medium opacity-90">New Users Exclusive</span>
		</button>
	</div>

	<!-- Bottom Sheet Share Panel Canvas Tray -->
	<Teleport to="body">
		<div v-if="isShareOpen" class="fixed inset-0 z-[150] flex items-end justify-center">
			<div class="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" @click="closeShareDialog">
			</div>
			<div
				class="relative w-full max-w-lg bg-[#f3f4f6] rounded-t-3xl px-4 pb-6 pt-3 shadow-xl transform transition-transform duration-300 z-10 max-h-[90vh] overflow-y-auto">
				<div class="w-12 h-1 bg-stone-400 rounded-full mx-auto mb-4 cursor-pointer" @click="closeShareDialog">
				</div>

				<div class="bg-white rounded-2xl p-3.5 shadow-xs border border-stone-200/50">
					<div class="flex items-center gap-2.5 mb-2">
						<img :src="authStore.user?.avatar || authSession.user?.firstName || ''" alt="User Avatar"
							class="w-9 h-9 rounded-full object-cover" />
						<div>
							<h4 class="font-bold text-stone-900 text-[13px] leading-tight">{{ (authStore.user?.firstName
								|| authSession.user?.firstName || 'User')
								+ ' ' + (authStore.user?.lastName || authSession.user?.lastName || '') }}</h4>
							<div class="flex gap-1.5 mt-0.5">
								<button type="button"
									class="bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-700 rounded flex items-center gap-1 border border-stone-200">
									Feed <span class="text-[7px]">▼</span>
								</button>
								<button type="button"
									class="bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-700 rounded flex items-center gap-1 border border-stone-200">
									🌐 Public <span class="text-[7px]">▼</span>
								</button>
							</div>
						</div>
					</div>

					<textarea v-model="shareComment" placeholder="Say something..."
						class="w-full min-h-[50px] text-stone-800 placeholder-stone-400 text-xs resize-none outline-none border-none py-1 focus:ring-0"></textarea>
					<div class="flex items-center justify-between mt-2 pt-2 border-t border-stone-100">
						<div class="flex gap-3 text-stone-500">
							<button type="button" class="hover:text-stone-900 transition text-base">😀</button>
							<button type="button" class="hover:text-stone-900 transition">
								<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"
									stroke-width="2">
									<path stroke-linecap="round" stroke-linejoin="round"
										d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
								</svg>
							</button>
						</div>
						<button @click="handleShareNow" type="button"
							class="bg-[#1877f2] hover:bg-blue-700 text-white font-bold text-xs px-4 py-1.5 rounded-xl transition shadow-xs">
							Share now
						</button>
					</div>
				</div>

				<div class="my-5 overflow-x-auto hide-scrollbar flex gap-4.5 px-1">
					<div v-for="friend in recentFriends" :key="friend.id"
						class="flex flex-col items-center shrink-0 w-14 cursor-pointer group">
						<div class="relative w-12 h-12 rounded-full overflow-hidden border border-stone-200 shadow-xs">
							<img fetchpriority="high" :src="friend.avatar" :alt="friend.name"
								class="w-full h-full object-cover group-hover:scale-105 transition" />
						</div>
						<span class="text-[10px] text-stone-700 text-center truncate w-full mt-1.5 font-medium">{{
							friend.name }}</span>
					</div>
				</div>

				<div class="grid grid-cols-6 gap-2 text-center pt-2 border-t border-stone-300/40">
					<button type="button" class="flex flex-col items-center justify-center cursor-pointer group">
						<div
							class="w-11 h-11 bg-white rounded-full flex items-center justify-center shadow-xs border border-stone-200 group-hover:bg-stone-50 transition">
							<svg class="w-5 h-5 text-stone-800" fill="none" viewBox="0 0 24 24" stroke="currentColor"
								stroke-width="2.5">
								<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
							</svg>
						</div>
						<span class="text-[10px] text-stone-600 mt-1.5 font-medium truncate w-full">Your story</span>
					</button>

					<button type="button" class="flex flex-col items-center justify-center cursor-pointer group">
						<div
							class="w-11 h-11 bg-white rounded-full flex items-center justify-center shadow-xs border border-stone-200 group-hover:bg-stone-50 transition">
							<svg class="w-5 h-5 text-blue-600 fill-current" viewBox="0 0 24 24">
								<path
									d="M12 2C6.477 2 2 6.145 2 11.26c0 2.914 1.46 5.517 3.737 7.213V22l3.352-1.843c.905.25 1.867.387 2.863.387 5.523 0 10-4.146 10-9.26C22 6.146 17.523 2 12 2zm1.186 11.884l-2.583-2.756-5.045 2.756 5.548-5.888 2.583 2.756 5.044-2.756-5.547 5.888z" />
							</svg>
						</div>
						<span class="text-[10px] text-stone-600 mt-1.5 font-medium truncate w-full">Messenger</span>
					</button>

					<button @click="copyLinkToClipboard" type="button"
						class="flex flex-col items-center justify-center cursor-pointer group">
						<div
							class="w-11 h-11 bg-white rounded-full flex items-center justify-center shadow-xs border border-stone-200 group-hover:bg-stone-50 transition">
							<svg class="w-5 h-5 text-stone-800" fill="none" viewBox="0 0 24 24" stroke="currentColor"
								stroke-width="2">
								<path stroke-linecap="round" stroke-linejoin="round"
									d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
							</svg>
						</div>
						<span class="text-[10px] text-stone-600 mt-1.5 font-medium truncate w-full">Copy link</span>
					</button>

					<button type="button" class="flex flex-col items-center justify-center cursor-pointer group">
						<div
							class="w-11 h-11 bg-white rounded-full flex items-center justify-center shadow-xs border border-stone-200 group-hover:bg-stone-50 transition">
							<svg class="w-5 h-5 text-stone-800" fill="none" viewBox="0 0 24 24" stroke="currentColor"
								stroke-width="2">
								<path stroke-linecap="round" stroke-linejoin="round"
									d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
							</svg>
						</div>
						<span class="text-[10px] text-stone-600 mt-1.5 font-medium truncate w-full">Group</span>
					</button>

					<button type="button" class="flex flex-col items-center justify-center cursor-pointer group">
						<div
							class="w-11 h-11 bg-[#1877f2] rounded-full flex items-center justify-center shadow-md group-hover:bg-blue-600 transition">
							<svg class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"
								stroke-width="2">
								<path stroke-linecap="round" stroke-linejoin="round"
									d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
							</svg>
						</div>
						<span class="text-[10px] text-stone-600 mt-1.5 font-medium truncate w-full">Text</span>
					</button>

					<button type="button" class="flex flex-col items-center justify-center cursor-pointer group">
						<div
							class="w-11 h-11 bg-white rounded-full flex items-center justify-center shadow-xs border border-stone-200 group-hover:bg-stone-50 transition">
							<svg class="w-5 h-5 text-stone-800" fill="none" viewBox="0 0 24 24" stroke="currentColor"
								stroke-width="2">
								<path stroke-linecap="round" stroke-linejoin="round"
									d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
							</svg>
						</div>
						<span class="text-[10px] text-stone-600 mt-1.5 font-medium truncate w-full">Page</span>
					</button>
				</div>
			</div>
		</div>
	</Teleport>

	<!-- Fullscreen Lightbox Frame Container Overlay -->
	<Teleport to="body">
		<div v-if="isFullscreenOpen" class="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
			@click.self="closeFullscreen">
			<button type="button" @click="closeFullscreen"
				class="absolute top-4 right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M18 6 6 18M6 6l12 12" />
				</svg>
			</button>
			<span v-if="fullscreenImages.length > 1"
				class="absolute top-4 left-4 z-10 text-white/80 text-sm font-mono">{{ fullscreenIndex + 1 }} / {{
					fullscreenImages.length }}</span>

			<button v-if="fullscreenImages.length > 1" type="button" @click.stop="prevFullscreenImage"
				class="absolute left-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</button>

			<div class="max-w-full max-h-full overflow-hidden flex items-center justify-center select-none"
				@wheel="handleWheelZoom">
				<img fetchpriority="high" :src="fullscreenImages[fullscreenIndex]" alt="Fullscreen Product View" :style="fullscreenImgStyle"
					class="max-w-full max-h-[90vh] object-contain origin-center transform-gpu"
					@touchstart="handleTouchStart" @touchmove="handleTouchMove" @touchend="handleTouchEnd"
					@dblclick="toggleDoubleTapZoom" />
			</div>

			<button v-if="fullscreenImages.length > 1" type="button" @click.stop="nextFullscreenImage"
				class="absolute right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="m9 5 6 6-6 6" />
				</svg>
			</button>
		</div>
	</Teleport>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
	display: none;
}

.no-scrollbar {
	-ms-overflow-style: none;
	scrollbar-width: none;
}

.hide-scrollbar::-webkit-scrollbar {
	display: none;
}

.hide-scrollbar {
	-ms-overflow-style: none;
	scrollbar-width: none;
}
</style>