<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick, reactive } from 'vue'
import { storeToRefs } from 'pinia'
import { Minus, Plus, Send, Truck } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import { Check, ShoppingCart, Store, MessageCircle, Heart } from 'lucide-vue-next'

import Swal from 'sweetalert2'

import { useAuthStore } from '../stores/auth.store'
import { useProductStore } from '../stores/product.store'
import { useCartStore } from '../stores/cartStore'
import { useProductReviewStore } from '../stores/ProductReview.store'

import type { ProductReviewPage, ReviewCreateRequest } from '../types/ProductReview'
import type { ProductResponse } from '../types/Product'

import { retrievedProduct } from '../services/productService'
import { createReviewReply, getProductReviewSummary, voteReviewHelpful } from '../services/ProductReviewsService'
import ProductCommentAndReview from '../utils/ProductCommentAndReview.vue'
import ShareModal from '../components/ShareModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const productStore = useProductStore()
const cartStore = useCartStore()
const productReviewStore = useProductReviewStore()

const { productDetail, productResponse, loading, loadingDetail } = storeToRefs(productStore)

const loadError = ref<string | null>(null)
const rating = 4.8
const reviewCount = 132
const productReviewPage = ref<ProductReviewPage | null>(null)
const reviewSummary = ref<{ averageRating: number; totalReviews: number; ratingDistribution: Record<string, number> | number[] } | null>(null)
const isLoadingReviewSummary = ref(false)
const reviewSummaryError = ref('')
const isLoadingReviewPage = ref(false)
const reviewLoadError = ref('')
const reviewSubmitError = ref('')
const isSubmittingReview = ref(false)
const replyDrafts = ref<Record<string, string>>({})
const submittingReplyId = ref<string | null>(null)
const replyError = ref<Record<string, string>>({})
const votingReviewIds = ref<string[]>([])
const votedReviewIds = ref<string[]>([])
const voteErrors = ref<Record<string, string>>({})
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
		await Promise.allSettled([loadReviewSummary(), loadReviewPage(0, false)])
	}
})

async function loadReviewSummary() {
	try {
		isLoadingReviewSummary.value = true
		reviewSummaryError.value = ''
		reviewSummary.value = await getProductReviewSummary(route.params.id as string)
	} catch (error: any) {
		reviewSummaryError.value = error?.message ?? 'Could not load the rating summary.'
	} finally { isLoadingReviewSummary.value = false }
}

async function loadReviewPage(page = 0, append = false) {
	if (isLoadingReviewPage.value) return
	try {
		isLoadingReviewPage.value = true
		reviewLoadError.value = ''
		const response = await productReviewStore.getMessageProductReviews(route.params.id as string, page, 10)
		productReviewPage.value = append && productReviewPage.value
			? { ...response, content: [...productReviewPage.value.content, ...response.content] }
			: response
	} catch (error: any) {
		reviewLoadError.value = error?.message ?? 'Could not load reviews. Please try again.'
	} finally {
		isLoadingReviewPage.value = false
	}
}

watch(
	() => route.params.id,
	() => {
		reviewCreateRequest.value.productId = String(route.params.id || '')
		activeImage.value = 0
		quantity.value = 1
		selectedColorId.value = null
		reviewSummary.value = null
		productReviewPage.value = null
		loadReviewSummary()
		loadReviewPage(0, false)
		moreProducts.value = []
		moreCurrentPage.value = 0
		hasMoreProducts.value = true
		productStore.setProductResponse([])
		loadProduct()
	}
)

watch(
	() => currentProduct.value?.categoryId,
	async (newCatId) => {
		if (newCatId) {
			await productStore.fetchProductByCategoryId(newCatId)
		}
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

	const userId = authStore.userId || authStore.user?.id || (authStore.user as any)?.userId
	if (!userId) {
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

		const response = await cartStore.addToCart(id, 1, userId)
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'success',
			title: response?.message || 'Item added to cart successfully',
			timer: 3000,
			showConfirmButton: false
		})

		setTimeout(() => addedToCart.value.delete(id), 1500)
	} catch (error: any) {
		Swal.fire({
			toast: true,
			position: 'top-end',
			icon: 'error',
			title: error?.message || 'Failed to add item to cart',
			timer: 3000,
			showConfirmButton: false
		})
	} finally {
		isAdding.value = false
	}
}

const isShareOpen = ref(false)
const selectedProductForShare = ref<any>(null)

const productShareUrl = computed(() => {
	const id = selectedProductForShare.value?.id || currentProduct.value?.id || (route.params.id as string)
	if (!id) return window.location.href
	return `${window.location.origin}/product-detail/${id}`
})

const productShareTitle = computed(() => {
	const anyProduct = selectedProductForShare.value || currentProduct.value
	return anyProduct?.name || anyProduct?.productName || 'Check out this product!'
})

const productShareDescription = computed(() => {
	const price = selectedProductForShare.value?.salePrice || currentProduct.value?.salePrice
	const desc = selectedProductForShare.value?.description || currentProduct.value?.description || ''
	return price ? `${desc ? desc + ' - ' : ''}Only $${price}` : desc
})

function openShareDialog(product?: any) {
	selectedProductForShare.value = product || currentProduct.value
	isShareOpen.value = true
}

function closeShareDialog() {
	isShareOpen.value = false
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
	if (!authStore.isLoggedIn) {
		router.push({ name: 'register', query: { redirect: route.fullPath } })
		return
	}
	if (selectedRating.value < 1 || selectedRating.value > 5) {
		reviewSubmitError.value = 'Choose a star rating from 1 to 5.'
		return
	}
	if (reviewCreateRequest.value.comment.length > 2000) {
		reviewSubmitError.value = 'Your review must be 2,000 characters or fewer.'
		return
	}
	reviewSubmitError.value = ''
	isSubmittingReview.value = true
	try {
		const productId = String(route.params.id || '').trim()
		if (!productId) {
			reviewSubmitError.value = 'This product could not be identified. Refresh the page and try again.'
			return
		}
		await productReviewStore.createReview(
			productId,
			{ ...reviewCreateRequest.value, productId, rating: selectedRating.value, comment: reviewCreateRequest.value.comment.trim() },
		)
		await Promise.all([loadReviewSummary(), loadReviewPage(0, false)])
		selectedRating.value = 0
		reviewCreateRequest.value.rating = 0
		reviewCreateRequest.value.comment = ''
		void Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Your review was posted.', showConfirmButton: false, timer: 2600, timerProgressBar: true })
	} catch (error: any) {
		reviewSubmitError.value = error?.message ?? 'Could not submit your review. Please try again.'
	} finally {
		isSubmittingReview.value = false
	}
}

async function submitReply(reviewId: string) {
	if (!authStore.isLoggedIn) {
		router.push({ name: 'register', query: { redirect: route.fullPath } })
		return
	}
	const commentText = (replyDrafts.value[reviewId] || '').trim()
	if (!commentText) { replyError.value[reviewId] = 'Write a reply before submitting.'; return }
	if (commentText.length > 2000) { replyError.value[reviewId] = 'Replies must be 2,000 characters or fewer.'; return }
	replyError.value[reviewId] = ''
	submittingReplyId.value = reviewId
	try {
		const reply = await createReviewReply(route.params.id as string, reviewId, commentText)
		const parent = productReviewPage.value?.content.find((review) => review.id === reviewId)
		if (parent) parent.replies = [...(parent.replies || []), reply].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
		replyDrafts.value[reviewId] = ''
		void Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Your reply was posted.', showConfirmButton: false, timer: 2600, timerProgressBar: true })
	} catch (error: any) {
		replyError.value[reviewId] = error?.message ?? 'Could not send your reply. Please try again.'
	} finally { submittingReplyId.value = null }
}

async function voteHelpful(reviewId: string) {
	if (!authStore.isLoggedIn) {
		router.push({ name: 'register', query: { redirect: route.fullPath } })
		return
	}
	if (votedReviewIds.value.includes(reviewId) || votingReviewIds.value.includes(reviewId)) return
	voteErrors.value[reviewId] = ''
	votingReviewIds.value.push(reviewId)
	try {
		await voteReviewHelpful(route.params.id as string, reviewId, true)
		votedReviewIds.value.push(reviewId)
		const review = productReviewPage.value?.content.find((item) => item.id === reviewId)
		if (review) review.helpfulCount += 1
	} catch (error: any) {
		if (error?.status === 401) router.push({ name: 'register', query: { redirect: route.fullPath } })
		else voteErrors.value[reviewId] = error?.message ?? 'Could not save your vote. Please try again.'
	} finally { votingReviewIds.value = votingReviewIds.value.filter((id) => id !== reviewId) }
}

// --- True Zero-Action Infinite Scroll for Reviews ---
const isLoadingReviews = ref(false)
const reviewSentinelRef = ref<HTMLElement | null>(null)
let reviewObserver: IntersectionObserver | null = null

async function loadMoreReviews() {
	if (!productReviewPage.value?.hasNext || isLoadingReviews.value) return

	try {
		isLoadingReviews.value = true
		await loadReviewPage(productReviewPage.value.number + 1, true)
	} catch (error: any) {
		reviewLoadError.value = error?.message ?? 'Could not load more reviews.'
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
	const currentCatId = currentProduct.value?.categoryId
	const currentId = currentProduct.value?.id

	if (!currentCatId) return []

	// Only show products from the SAME category, excluding the product currently being viewed
	const base = (productResponse.value || []).filter(p =>
		p.id !== currentId && p.categoryId === currentCatId
	)
	const baseIds = new Set(base.map(p => p.id))

	// Any extra paginated products must ALSO match the same category
	const extra = moreProducts.value.filter(p =>
		!baseIds.has(p.id) &&
		p.id !== currentId &&
		p.categoryId === currentCatId
	)

	return [...base, ...extra]
})

async function loadMoreProducts() {
	if (!hasMoreProducts.value || isLoadingMoreProducts.value) return
	const currentCatId = currentProduct.value?.categoryId
	if (!currentCatId) return

	try {
		isLoadingMoreProducts.value = true
		const response = await retrievedProduct(moreCurrentPage.value, morePageSize.value)
		const pageData = response

		const existingIds = new Set([...displayRecommendations.value.map(p => p.id), currentProduct.value?.id || ''])
		// Filter new items to strictly match the current product's category
		const newItems = (pageData.content || []).filter(p =>
			!existingIds.has(p.id) && p.categoryId === currentCatId
		)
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

let ionScrollEl: HTMLElement | null = null

onMounted(() => {
	window.addEventListener('scroll', handleScroll, { passive: true })
	const mainEl = document.querySelector('main')
	if (mainEl) {
		mainEl.addEventListener('scroll', handleScroll, { passive: true })
	}
	const ionContent = document.querySelector('ion-content')
	if (ionContent && typeof (ionContent as any).getScrollElement === 'function') {
		(ionContent as any).getScrollElement().then((el: HTMLElement) => {
			if (el) {
				ionScrollEl = el
				el.addEventListener('scroll', handleScroll, { passive: true })
			}
		})
	}
	nextTick(() => {
		setupProductObserver()
		setupReviewObserver()
	})
})

onBeforeUnmount(() => {
	document.body.style.overflow = ''
	if (reviewObserver) reviewObserver.disconnect()
	if (productObserver) productObserver.disconnect()
	window.removeEventListener('scroll', handleScroll)
	const mainEl = document.querySelector('main')
	if (mainEl) {
		mainEl.removeEventListener('scroll', handleScroll)
	}
	if (ionScrollEl) {
		ionScrollEl.removeEventListener('scroll', handleScroll)
		ionScrollEl = null
	}
})

const emit = defineEmits(['submit'])
</script>

<template>
	<section class="product-detail-page w-full min-w-0 overflow-x-clip px-2 pb-24 pt-0 md:px-0 lg:pb-10 lg:pt-8">
		<div class="product-overview grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-10">
			<div class="min-w-0">
				<div class="relative group">
					<div ref="galleryContainerRef"
						class="product-gallery no-scrollbar flex overflow-x-auto snap-x snap-mandatory scroll-smooth rounded-md aspect-square w-full max-h-[72vh] bg-neutral-100"
						@scroll="handleGalleryScroll">
						<div v-for="(image, index) in allImages" :key="image.id ?? index"
							class="relative w-full h-full shrink-0 snap-center cursor-zoom-in" @click="openFullscreen">
							<img fetchpriority="high" decoding="async" :src="image.url" class="absolute inset-0 h-full w-full object-cover"
								:alt="image.url" />
						</div>
					</div>

					<span v-if="currentProduct?.availableStock === 0"
						class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-base font-semibold uppercase px-1.5 py-0.5 rounded-sm z-10">
						Sold out
					</span>
					<span v-else-if="(currentProduct?.availableStock ?? 0) > 0 && currentProduct?.salePrice"
						class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-base font-semibold uppercase px-1.5 py-0.5 rounded-sm z-10">
						Sale
					</span>

					<!-- mobile-only "1/3" style counter, like the reference screenshot -->
					<span v-if="allImages.length > 1"
						class="lg:hidden absolute top-1.5 right-1.5 bg-black/50 text-white text-base font-medium px-2 py-0.5 rounded-full z-10">
						{{ activeImage + 1 }}/{{ allImages.length }}
					</span>

					<button aria-label="Previous product image" v-if="allImages.length > 1 && activeImage > 0" type="button" @click="goPrevImage"
						class="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/85 hover:bg-white items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition z-10">
						‹
					</button>
					<button v-if="allImages.length > 1 && activeImage < allImages.length - 1" type="button" aria-label="Next product image"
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
						<svg aria-hidden="true" class="h-4 w-4 text-stone-900" viewBox="0 0 24 24" fill="none" stroke="currentColor"
							stroke-width="2">
							<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
						</svg>
					</button>
				</div>

				<div class="product-thumbnails grid grid-cols-5 gap-3 mt-4 overflow-x-auto pr-1 no-scrollbar">
					<button v-for="(image, index) in allImages" :key="'thumb-' + (image.id ?? index)"
						@click=" scrollToImage(index)"
						class="aspect-square w-full rounded-md overflow-hidden border-2 shrink-0"
						:class="activeImage === index ? 'border-blue-700' : 'border-transparent'">
						<img fetchpriority="high" decoding="async" :src="image.url" class="w-full h-full object-cover" :alt="image.url" />
					</button>
				</div>
			</div>
			<div class="product-purchase-panel flex flex-col lg:col-span-5">
				<div class="order-1 lg:hidden mt-0 rounded-md overflow-hidden border-green-600">
					<div class="bg-color px-4 py-2 flex items-center justify-between">
						<span class="text-white text-sm">New User Exclusive</span>
						<span class="text-white text-[16px]">
							Ends in <span>{{ countdownDisplay }}</span>
						</span>
					</div>
					<div class="bg-gray-100 px-2 border border-slate-300 py-4 flex items-center gap-2">
						<span class="text-red-600 text-lg font-bold">$</span>
						<span class="text-red-600 text-sm font-bold leading-none tabular-nums">{{ currentProduct?.salePrice
						}}</span>
						<span v-if="discountPercent"
							class="ml-1 text-base font-semibold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded">
							-{{ discountPercent }}%
						</span>
					</div>
				</div>
				<!-- <p class="order-2 lg:hidden mt-2 text-xs font-medium text-orange-600">$2.8 off over $3</p> -->

				<h1 class="order-3 lg:order-1 mt-4 lg:mt-0 text-xl font-semibold text-stone-900">{{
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

				<!-- <div class="order-5 lg:hidden mt-4 flex items-center gap-3 text-xs text-stone-500">
					<span>2K+ sold</span>
					<span class="text-stone-300">|</span>
					<span>891 Added to cart</span>
					<span class="text-stone-300">|</span>
					<span>177 Repurchased</span>
				</div> -->

				<!-- MOBILE ONLY: shipping banners -->
				<!-- <div
					class="order-6 lg:hidden mt-2 rounded-md bg-gray-50 border border-gray-200 px-2 py-2 flex items-center gap-2">
					<span class="text-base">
						<Truck aria-hidden="true" />
					</span>
					<span class="text-[16px] text-stone-700">Free shipping over $14 | Local returns</span>
				</div> -->
				<div class="order-6 lg:hidden mt-2 space-y-1">
					<!-- <p class="text-xs font-medium text-orange-600">Up to $4 shipping discount for new user</p> -->
					<p class="text-[16px] text-green-500">Shipping out today | 24 hours after seller ships</p>
					<!-- <p class="text-xs text-stone-500">Standard shipping worldwide</p> -->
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
				<!-- Quantity + inline Add to cart — desktop shows the button, mobile relies on the sticky bar -->
				<div class="order-8 lg:order-5 flex items-center gap-3 mt-6">

					<div class="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white p-1">
						<!-- Decrease -->
						<button type="button" aria-label="Decrease quantity" :disabled="quantity <= 1"
							@click="decrement"
							class="flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 transition-all duration-200 hover:bg-stone-100 hover:text-stone-900 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30">
							<Minus aria-hidden="true" :size="15" :stroke-width="2" />
						</button>

						<!-- Quantity -->
						<span aria-live="polite"
							class="flex h-9 min-w-10 items-center justify-center rounded-lg bg-stone-50 px-2 text-sm font-semibold tabular-nums text-stone-900">
							{{ quantity }}
						</span>

						<!-- Increase -->
						<button type="button" aria-label="Increase quantity" @click="increment"
							class="flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 transition-all duration-200 hover:bg-green-50 hover:text-green-600 active:scale-95">
							<Plus aria-hidden="true" :size="15" :stroke-width="2" />
						</button>
					</div>

					<button
						class="hidden lg:flex btn bg-blue-800 hover:bg-blue-990 border-none text-white flex-1 font-semibold uppercase text-xs"
						:class="{ loading: isAdding }" :disabled="isAdding || currentProduct?.availableStock === 0"
						@click.stop=" addToCart(currentProduct?.id)">
						{{ isAdding ? '' : 'Add to cart' }}
					</button>
				</div>

				<!-- Wishlist / share — same on both breakpoints -->

				<div class="order-9 lg:order-6 mt-3 flex gap-3">

					<!-- Wishlist -->
					<button type="button" @click="toggleWishlist" :aria-pressed="isWishlisted" class="group flex h-12 flex-1 items-center justify-center gap-2
           rounded-md border px-4 text-sm font-semibold
           transition-all duration-200 active:scale-[0.98]" :class="isWishlisted
			? 'border-green-200 bg-green-50 text-green-500'
			: 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50'">
						<svg aria-hidden="true" class="h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110"
							:fill="isWishlisted ? 'currentColor' : 'none'" viewBox="0 0 24 24" stroke="currentColor"
							stroke-width="1.8">
							<path stroke-linecap="round" stroke-linejoin="round"
								d="M12 21s-7.5-4.9-10-9.2C.4 8.6 1.7 5 5.2 4.2 7.6 3.7 9.8 4.8 12 7c2.2-2.2 4.4-3.3 6.8-2.8 3.5.8 4.8 4.4 3.2 7.6C19.5 16.1 12 21 12 21z" />
						</svg>

						{{ isWishlisted ? 'Wishlisted' : 'Wishlist' }}
					</button>

					<!-- Share -->
					<button type="button" @click="openShareDialog(currentProduct)" class="group flex h-12 flex-1 items-center justify-center gap-2
           rounded-md border border-stone-200 bg-white px-4
           text-sm font-semibold text-stone-700
           transition-all duration-200
           hover:border-green-200 hover:bg-green-50
           hover:text-green-600 active:scale-[0.98]">
						<svg aria-hidden="true" class="h-4.5 w-4.5 transition-transform duration-200
             group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
							stroke-linecap="round" stroke-linejoin="round">
							<circle cx="18" cy="5" r="3" />
							<circle cx="6" cy="12" r="3" />
							<circle cx="18" cy="19" r="3" />
							<path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" />
						</svg>

						Share
					</button>

				</div>

			</div>
		</div>

		<div class="mt-4">
			<div class="tabs tabs-bordered border-stone-200">
				<a v-for="tab in tabs" :key="tab" class="tab border-stone-300 text-stone-600 transition-all" :class="{
					'tab-active font-bold text-blue-800 border-blue-800!': activeTab === tab,
					'font-normal': activeTab !== tab
				}" @click="activeTab = tab">
					{{ tab }}
				</a>
			</div>
			<div v-if="activeTab === 'Description'" class="grid grid-cols-1 lg:grid-cols-2 gap-2 mt-0 items-center">
				<div class="border border-slate-200 rounded-md p-2 bg-gray-50">
					<p id="product-description" @click="isExpanded = !isExpanded"
						:aria-expanded="isExpanded" role="button" tabindex="0"
						@keydown.enter="isExpanded = !isExpanded" @keydown.space.prevent="isExpanded = !isExpanded"
						:class="[
						'text-[16px] text-stone-500 px-2 leading-relaxed cursor-pointer transition-all duration-300',
						!isExpanded ? 'line-clamp-3' : ''
					]" :title="isExpanded ? 'Click to collapse' : 'Click to read more'">
						{{ currentProduct?.description }}
					</p>
					<button @click="isExpanded = !isExpanded" :aria-expanded="isExpanded" aria-controls="product-description"
						class="mt-1 text-[16px] hover:cursor-pointer px-2 font-semibold text-stone-700 hover:underline focus:outline-none">
						{{ isExpanded ? 'Show less' : 'Read more' }}
					</button>
				</div>

				<!-- <div class="aspect-square bg-stone-100 rounded-md overflow-hidden max-h-87.5 hidden">
					<img fetchpriority="high" decoding="async" :src="currentProduct?.thumbnail" class="w-full h-full object-cover"
						:alt="currentProduct?.thumbnail" />
				</div> -->
			</div>
			<!-- <div v-if="activeTab === 'Description'" class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4 items-center">
				<p class="text-sm text-stone-500 leading-relaxed">{{ currentProduct?.description }}</p>
				<div class="aspect-square bg-stone-100 rounded-md overflow-hidden max-h-[350px]">
					<img fetchpriority="high" decoding="async" :src="currentProduct?.thumbnail" class="w-full h-full object-cover" />
				</div>
			</div> -->

			<div v-else class="review-panel py-4 text-sm">
				<div class="review-composer">
					<div class="flex flex-col gap-1">
						<h2 class="text-lg font-semibold gc-text-primary">Write a review</h2>
						<p class="text-sm gc-text-muted">Share your experience with this product.</p>
					</div>
					<div class="mt-4">
						<p id="review-rating-label" class="mb-2 text-sm font-medium gc-text-primary">Your rating</p>
						<div class="flex items-center gap-1" role="group" aria-labelledby="review-rating-label">
							<button v-for="n in 5" :key="n" type="button" :aria-label="`Rate ${n} out of 5 stars`"
								:aria-pressed="selectedRating === n" @click="selectRating(n)" class="review-rating-star"
								:class="{ 'review-rating-star-active': n <= selectedRating }">★</button>
							<span class="ml-2 text-sm gc-text-secondary">{{ selectedRating ? `${selectedRating} of 5` :
								'Select a rating' }}</span>
						</div>
					</div>
					<label for="product-review-comment" class="mt-4 mb-2 block text-sm font-medium gc-text-primary">Your
						review <span class="font-normal gc-text-muted">(optional)</span></label>
					<textarea id="product-review-comment" v-model="reviewCreateRequest.comment" maxlength="2000"
						rows="4" placeholder="What did you like or dislike? How did it work for you?"
						class="gc-input w-full resize-y rounded-lg px-3 py-3 text-sm leading-6"></textarea>
					<div class="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
						<span class="text-xs gc-text-muted">{{ reviewCreateRequest.comment.length }}/2000
							characters</span>
						<button type="button"
							class="bg-green-500 inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-6 py-2 text-[16px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
							:disabled="!selectedRating || isSubmittingReview" @click="handleCreateMessageReview()">
							<span v-if="isSubmittingReview" class="loading loading-spinner loading-xs"></span>
							<Send aria-hidden="true" v-else class="h-4 w-4" /> {{ isSubmittingReview ? 'Submitting…' : authStore.isLoggedIn
								? 'Submit review' : 'Sign in to review' }}
						</button>
					</div>
					<p v-if="reviewSubmitError" role="alert" class="mt-3 text-sm text-red-600">{{ reviewSubmitError }}
					</p>
				</div>
				<div v-if="isLoadingReviewPage && !productReviewPage" role="status"
					class="py-6 text-center text-sm gc-text-muted">Loading reviews…</div>
				<div v-if="reviewLoadError" role="alert"
					class="my-3 flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
					<span>{{ reviewLoadError }}</span><button type="button" class="font-semibold underline"
						@click="productReviewPage?.hasNext ? loadReviewPage(productReviewPage.number + 1, true) : loadReviewPage(0, false)">Try
						again</button>
				</div>
				<div v-if="reviewSummaryError" role="alert"
					class="my-3 flex items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
					<span>{{ isLoadingReviewSummary ? 'Loading rating summary…' : reviewSummaryError }}</span>
					<button v-if="!isLoadingReviewSummary" type="button" class="font-semibold underline"
						@click="loadReviewSummary">Retry summary</button>
				</div>
				<ProductCommentAndReview :reviews="productReviewPage?.content ?? []"
					:total="productReviewPage?.totalElements ?? 0" :has-next="productReviewPage?.hasNext ?? false"
					:summary="reviewSummary"
					:loading-initial="(isLoadingReviewPage && !productReviewPage) || (!!reviewLoadError && !productReviewPage)"
					:is-authenticated="authStore.isLoggedIn" :reply-drafts="replyDrafts"
					:submitting-reply-id="submittingReplyId" :reply-errors="replyError"
					:voting-review-ids="votingReviewIds" :voted-review-ids="votedReviewIds" :vote-errors="voteErrors"
					:loading-more="isLoadingReviews || isLoadingReviewPage"
					@reply-draft="(id, value) => replyDrafts[id] = value" @submit-reply="submitReply"
					@helpful="voteHelpful"
					@sign-in="router.push({ name: 'register', query: { redirect: route.fullPath } })"
					@load-more="loadMoreReviews" />

				<!-- True Zero-Action Infinite Scroll Sentinel for Reviews -->
				<div ref="reviewSentinelRef" class="w-full py-4 flex items-center justify-center">
					<div v-if="isLoadingReviews" class="flex items-center gap-2 text-stone-500 text-xs font-medium">
						<span class="loading loading-spinner loading-sm text-green-500"></span>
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

			<div v-else-if="displayRecommendations.length === 0"
				class="py-8 text-center text-stone-400 text-xs font-medium">
				No other products found in this category.
			</div>

			<div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
				<article v-for="p in displayRecommendations" :key="p.id" @click=" goToProductDetail(p.id)"
					class="bg-white rounded-md p-2 border border-stone-200 text-base cursor-pointer group flex flex-col justify-between">
					<div class="flex flex-col h-full justify-between">
						<div class="space-y-1.5 grow">
							<div class="relative aspect-4/3 w-full rounded overflow-hidden bg-stone-50">
								<img fetchpriority="high" decoding="async" :src="p.thumbnail" :alt="p.name"
									class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
								<span v-if="p.availableStock <= 0"
									class="absolute top-1.5 left-1.5 bg-stone-800 text-white text-base font-semibold uppercase px-1.5 py-0.5 rounded-sm">Sold
									out</span>
								<span v-else
									class="absolute top-1.5 left-1.5 bg-blue-800 text-white text-base font-semibold uppercase px-1.5 py-0.5 rounded-sm">Sale</span>
							</div>
							<p class="text-base font-semibold text-stone-400 uppercase truncate">{{ p.categoryName }}
							</p>
							<div class="flex items-start justify-between gap-2">
								<p class="text-base font-semibold text-stone-900 truncate flex-1">{{ p.name }}</p>
								<span class="font-bold text-blue-800 shrink-0">${{ p.salePrice }}</span>
							</div>
						</div>

						<div class="mt-2">
							<button v-if="p.isActive && p.availableStock > 0" type="button"
								@click.stop=" addToCart(p.id)"
								class="w-full flex items-center justify-center gap-1 bg-color text-white text-base font-semibold uppercase px-2 py-1.5 rounded hover:bg-green-600 transition-colors"
								:disabled="addedToCart.has(p.id)">
								<Check aria-hidden="true" v-if="addedToCart.has(p.id)" :size="12" />
								<ShoppingCart aria-hidden="true" v-else :size="12" />
								{{ addedToCart.has(p.id) ? 'Added' : 'Add' }}
							</button>
							<button v-else type="button" disabled
								class="w-full bg-stone-100 text-stone-400 text-base font-semibold uppercase px-2 py-1.5 rounded cursor-not-allowed">Sold
								out</button>
						</div>
					</div>
				</article>
			</div>

			<!-- True Zero-Action Infinite Scroll Sentinel for Bottom Products -->
			<div ref="productSentinelRef" class="w-full py-8 flex flex-col items-center justify-center">
				<div v-if="isLoadingMoreProducts" class="flex items-center gap-2 text-stone-500 text-xs font-medium">
					<span class="loading loading-spinner loading-sm text-green-500"></span>
					<span>Loading more products...</span>
				</div>
				<div v-else-if="!hasMoreProducts && displayRecommendations.length > 0"
					class="text-xs text-stone-400 py-2 font-medium">
					You've viewed all recommended items
				</div>
			</div>
		</div>

		<div
			class="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 flex items-stretch shadow-[0_-2px_10px_rgba(0,0,0,0.06)]"
			style="min-height: 4rem; padding-bottom: env(safe-area-inset-bottom, 0px);"
		>
			<button type="button" class="flex shrink-0 flex-col items-center justify-center px-2.5 gap-0.5 text-stone-600">
				<Store aria-hidden="true" :size="18" />
				<span class="text-base leading-tight">Store</span>
			</button>
			<button @click="router.push('/chart')" type="button"
				class="flex shrink-0 flex-col items-center justify-center px-2.5 gap-0.5 text-stone-600">
				<MessageCircle aria-hidden="true" :size="18" />
				<span class="text-base leading-tight">Chat</span>
			</button>
			<button type="button" @click="toggleWishlist"
				class="flex shrink-0 flex-col items-center justify-center px-2.5 gap-0.5 text-stone-600">
				<Heart aria-hidden="true" :size="18" :fill="isWishlisted ? 'currentColor' : 'none'"
					:class="isWishlisted ? 'text-red-600' : ''" />
				<span class="text-base leading-tight">Save</span>
			</button>
			<button type="button" @click="addToCart(currentProduct?.id)"
				class="flex shrink-0 flex-col items-center justify-center px-2.5 gap-0.5 text-stone-600 relative">
				<ShoppingCart aria-hidden="true" :size="18" />
				<span class="text-base leading-tight">Cart</span>
				<span v-if="addedToCart.size"
					class="absolute top-1 right-1 bg-red-600 text-white text-base leading-none rounded-full min-w-5 h-5 px-1 flex items-center justify-center">{{
						addedToCart.size }}</span>
			</button>
			<button type="button" @click="addToCart(currentProduct?.id)"
				class="flex-1 min-w-0 bg-green-500 hover:bg-green-600 text-white flex flex-col items-center justify-center px-2 gap-0"
				:disabled="isAdding || currentProduct?.availableStock === 0">
				<span class="text-base font-bold truncate max-w-full">{{ isAdding ? 'Adding…' : `From $${currentProduct?.salePrice}` }}</span>
				<span class="text-base font-medium opacity-90 truncate max-w-full">Buy now</span>
			</button>
		</div>
	</section>

	<!-- Modern TikTok-Style Product Share Sheet -->
	<ShareModal :open="isShareOpen" :title="productShareTitle" :url="productShareUrl"
		:description="productShareDescription" @close="closeShareDialog" />

	<!-- Fullscreen Lightbox Frame Container Overlay -->
	<Teleport to="body">
		<div v-if="isFullscreenOpen" class="fixed inset-0 z-200 bg-black/95 flex items-center justify-center"
			@click.self="closeFullscreen">
			<button type="button" @click="closeFullscreen"
				class="absolute top-4 right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
				aria-label="Close fullscreen product images">
				<svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M18 6 6 18M6 6l12 12" />
				</svg>
			</button>
			<span v-if="fullscreenImages.length > 1"
				class="absolute top-4 left-4 z-10 text-white/80 text-sm font-mono">{{ fullscreenIndex + 1 }} / {{
					fullscreenImages.length }}</span>

			<button v-if="fullscreenImages.length > 1" type="button" @click.stop="prevFullscreenImage"
				class="absolute left-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
				aria-label="Previous product image">
				<svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</button>

			<div class="max-w-full max-h-full overflow-hidden flex items-center justify-center select-none"
				@wheel="handleWheelZoom">
				<img fetchpriority="high" :src="fullscreenImages[fullscreenIndex]" alt="Fullscreen Product View"
					:style="fullscreenImgStyle"
					class="max-w-full max-h-[90vh] object-contain origin-center transform-gpu"
					@touchstart="handleTouchStart" @touchmove="handleTouchMove" @touchend="handleTouchEnd"
					@dblclick="toggleDoubleTapZoom" />
			</div>

			<button v-if="fullscreenImages.length > 1" type="button" @click.stop="nextFullscreenImage"
				class="absolute right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
				<svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="m9 5 6 6-6 6" />
				</svg>
			</button>
		</div>
	</Teleport>
</template>

<style scoped>
.product-overview>div:first-child {
	grid-column: span 7 / span 7;
	min-width: 0;
}

.product-purchase-panel {
	grid-column: span 5 / span 5;
	min-width: 0;
	gap: 1rem;
}

.product-gallery {
	background: var(--color-surface-container-low, #f5f5f4);
}

.product-thumbnails button {
	border-color: var(--color-app-line, #e5e7eb);
}

.product-thumbnails button.border-blue-700 {
	border-color: var(--app-color, #15803d);
}

.product-detail-page :deep(.text-blue-800),
.product-detail-page :deep(.border-blue-800),
.product-detail-page :deep(.border-blue-700) {
	color: var(--app-color, #15803d);
	border-color: var(--app-color, #15803d);
}

.product-detail-page :deep(.bg-blue-800) {
	background-color: var(--app-color, #15803d);
}

.product-detail-page :deep(.bg-green-600) {
	background-color: var(--app-color, #15803d);
}

.product-detail-page :deep([class~="hover:bg-green-700"]:hover) {
	background-color: var(--app-color-hover, #166534);
}

.review-composer {
	padding: 1.25rem;
	border: 1px solid var(--color-app-line, #e5e7eb);
	border-radius: var(--radius, 12px);
	background: var(--color-surface, #fff);
}

.review-rating-star {
	padding: 0 .05rem;
	background: transparent;
	color: var(--color-app-line, #d1d5db);
	font-size: 1.75rem;
	line-height: 1;
	transition: color 120ms ease, transform 120ms ease;
}

.review-rating-star:hover {
	color: var(--app-color, #15803d);
	transform: scale(1.08);
}

.review-rating-star-active {
	color: var(--app-color, #15803d);
}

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

@media (max-width: 1023px) {

	.product-overview>div:first-child,
	.product-purchase-panel {
		grid-column: auto;
	}

	.product-purchase-panel {
		gap: .5rem;
	}
}

@media (max-width: 640px) {
	.product-detail-page {
		padding-left: 0;
		padding-right: 0;
	}

	.product-gallery {
		border-radius: 0;
		max-height: none;
	}

	.product-thumbnails {
		padding-left: 1rem;
		padding-right: 1rem;
		grid-template-columns: repeat(5, minmax(0, 1fr));
	}

	.product-purchase-panel {
		padding: 0 1rem;
	}

	.review-panel {
		padding-left: 1rem;
		padding-right: 1rem;
	}

	.review-composer {
		padding: 1rem;
	}
}
</style>
