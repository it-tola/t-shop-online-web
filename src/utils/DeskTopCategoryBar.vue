<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { CategoryResponse } from '../types/category'
import type { DeskTopCategoryBarProps, HeroSlide } from '../types/props'
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Droplets,
    Heart,
    LayoutGrid,
    Leaf,
    Sparkles,
    Sun,
    Truck,
} from 'lucide-vue-next'
import { getOptimizedCloudinaryImageUrl } from './cloudinaryImage'
import heroSerumSvg from '../assets/skincare/hero-serum.svg'
import heroCleanserSvg from '../assets/skincare/hero-cleanser.svg'
import heroSunscreenSvg from '../assets/skincare/hero-sunscreen.svg'

const props = withDefaults(defineProps<DeskTopCategoryBarProps>(), {
    categories: () => [],
    selectedId: '',
})

const emit = defineEmits<{
    (e: 'select', id: string): void
    (e: 'shop'): void
}>()

const slides: HeroSlide[] = [
    {
        id: 'serum',
        eyebrow: 'Discover. Glow. Care.',
        titleLine1: 'Radiant Skin',
        titleLine2: 'Essentials',
        subtitle: 'Vitamin C Glow Serum & Barrier Cream — Everyday Care',
        badgeTop: 'New',
        badgeBottom: 'Arrivals',
        image: heroSerumSvg,
        imageAlt: 'Vitamin C serum dropper bottle and moisturizer cream jar illustration',
        matchKeyword: 'serum',
    },
    {
        id: 'cleanser',
        eyebrow: 'Cleanse. Hydrate. Refresh.',
        titleLine1: 'Gentle Daily',
        titleLine2: 'Hydration',
        subtitle: 'Amino Acid Foam Cleanser & Hyaluronic B5 Toner',
        badgeTop: 'Best',
        badgeBottom: 'Sellers',
        image: heroCleanserSvg,
        imageAlt: 'Gentle foaming cleanser pump bottle and hydrating toner bottle illustration',
        matchKeyword: 'cleans',
    },
    {
        id: 'sunscreen',
        eyebrow: 'Protect. Brighten. Balance.',
        titleLine1: 'Everyday Sun',
        titleLine2: 'Protection',
        subtitle: 'Lightweight SPF 50+ PA++++ Fluid — Zero White Cast',
        badgeTop: 'Daily',
        badgeBottom: 'SPF Care',
        image: heroSunscreenSvg,
        imageAlt: 'Daily SPF 50+ sunscreen tube with botanical leaf illustration',
        matchKeyword: 'sun',
    },
]

const currentIndex = ref(0)
const isPaused = ref(false)
let slideTimer: ReturnType<typeof setInterval> | null = null

const activeSlide = computed(() => slides[currentIndex.value] ?? slides[0]!)
const visibleCategories = computed(() => props.categories.filter((c) => c.isActive !== false))
const isAllSelected = computed(() => !props.selectedId || props.selectedId === 'all')

function nextSlide() {
    currentIndex.value = (currentIndex.value + 1) % slides.length
}

function prevSlide() {
    currentIndex.value = (currentIndex.value - 1 + slides.length) % slides.length
}

function getCategoryIcon(cat: CategoryResponse) {
    const key = `${cat.name} ${cat.slug ?? ''}`.toLowerCase()
    if (key.includes('serum') || key.includes('toner') || key.includes('hydra') || key.includes('moist')) return Droplets
    if (key.includes('sun') || key.includes('spf')) return Sun
    if (key.includes('cleans') || key.includes('wash') || key.includes('mask')) return Sparkles
    if (key.includes('organic') || key.includes('nature') || key.includes('botanic') || key.includes('body')) return Leaf
    return Heart
}

function handleShopNow() {
    const keyword = activeSlide.value.matchKeyword
    const match = visibleCategories.value.find((c) =>
        `${c.name} ${c.slug ?? ''}`.toLowerCase().includes(keyword),
    )
    if (match) emit('select', match.id)
    emit('shop')
}

function handleBrowseCollection() {
    emit('select', '')
    emit('shop')
}

onMounted(() => {
    slideTimer = setInterval(() => {
        if (!isPaused.value) nextSlide()
    }, 6000)
})

onBeforeUnmount(() => {
    if (slideTimer) clearInterval(slideTimer)
})
</script>

<template>
    <section class="hidden md:block w-full mb-8 space-y-6">
        <!-- Top Category Tabs -->
        <nav aria-label="Product categories"
            class="flex items-center gap-6 overflow-x-auto border-b border-slate-200/80 no-scrollbar">
            <button type="button" @click="emit('select', '')"
                class="flex items-center gap-1.5 whitespace-nowrap pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer shrink-0"
                :class="isAllSelected
                    ? 'border-green-700 text-green-700 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                    ">
                <LayoutGrid :size="15" aria-hidden="true" />
                <span>All Products</span>
            </button>

            <button v-for="cat in visibleCategories" :key="cat.id" type="button" @click="emit('select', cat.id)"
                class="flex items-center gap-1.5 whitespace-nowrap pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer shrink-0"
                :class="selectedId === cat.id
                    ? 'border-green-700 text-green-700 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                    ">
                <component :is="getCategoryIcon(cat)" :size="15" aria-hidden="true" />
                <span>{{ cat.name }}</span>
            </button>
        </nav>

        <!-- Hero Banner -->
        <div class="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-[#f4f7f5] grid grid-cols-12 items-center min-h-[340px] lg:min-h-[380px]"
            @mouseenter="isPaused = true" @mouseleave="isPaused = false">
            <!-- Large right curved green accent circle -->
            <div aria-hidden="true"
                class="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[480px] h-[480px] lg:w-[560px] lg:h-[560px] rounded-full bg-green-700" />

            <!-- Left Copy Column -->
            <div
                class="relative z-10 col-span-6 lg:col-span-5 pl-10 lg:pl-14 pr-4 py-10 flex flex-col justify-between h-full">
                <Transition name="hero-copy" mode="out-in">
                    <div :key="activeSlide.id" class="space-y-4">
                        <p class="text-sm font-semibold tracking-wide text-green-700">
                            {{ activeSlide.eyebrow }}
                        </p>
                        <h1 class="text-4xl lg:text-[52px] font-extrabold tracking-tight leading-[1.05] text-slate-900">
                            {{ activeSlide.titleLine1 }}
                            <span class="block text-green-500">{{ activeSlide.titleLine2 }}</span>
                        </h1>
                        <p class="text-sm lg:text-base text-slate-500 max-w-sm leading-relaxed">
                            {{ activeSlide.subtitle }}
                        </p>

                        <div class="flex flex-wrap items-center gap-3 pt-2">
                            <button type="button" @click="handleShopNow"
                                class="inline-flex items-center gap-2 rounded-xl bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-green-900/15 hover:bg-green-800 transition-colors cursor-pointer">
                                <span>Shop Now</span>
                                <ArrowRight :size="16" aria-hidden="true" />
                            </button>
                            <button type="button" @click="handleBrowseCollection"
                                class="inline-flex items-center justify-center rounded-xl border border-slate-800 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer">
                                Browse Collection
                            </button>
                        </div>
                    </div>
                </Transition>

                <!-- Bottom Store Meta -->
                <div class="flex items-center gap-3 pt-8 text-xs font-medium text-slate-600">
                    <span class="inline-flex items-center gap-1.5">
                        <span class="inline-block w-2 h-2 rounded-full bg-green-700" aria-hidden="true" />
                        CAM
                    </span>
                    <span class="h-3 w-px bg-slate-300" aria-hidden="true" />
                    <span class="inline-flex items-center gap-1.5">
                        <Truck :size="14" class="text-slate-500" aria-hidden="true" />
                        Fast Delivery
                    </span>
                </div>
            </div>

            <!-- Right SVG Product Illustration Column -->
            <div
                class="relative z-10 col-span-6 lg:col-span-7 h-full min-h-[340px] lg:min-h-[380px] flex items-center justify-center pr-12 lg:pr-20">
                <!-- Floating top-right white badge -->
                <Transition name="hero-copy" mode="out-in">
                    <div :key="activeSlide.id + '-badge'"
                        class="absolute top-7 right-8 lg:top-9 lg:right-12 rounded-2xl bg-white px-4 py-2.5 text-center shadow-lg shadow-green-950/15">
                        <div class="text-xs font-extrabold leading-tight text-slate-900">
                            {{ activeSlide.badgeTop }}
                        </div>
                        <div class="text-xs font-extrabold leading-tight text-slate-900">
                            {{ activeSlide.badgeBottom }}
                        </div>
                        <div class="mx-auto mt-1.5 h-0.5 w-5 rounded-full bg-green-700" />
                    </div>
                </Transition>

                <!-- Skincare SVG Artwork -->
                <Transition name="hero-art" mode="out-in">
                    <img :key="activeSlide.id + '-art'" :src="activeSlide.image" :alt="activeSlide.imageAlt"
                        class="w-full max-w-[400px] lg:max-w-[440px] h-auto select-none drop-shadow-xl" />
                </Transition>

                <!-- Bottom-right slider controls -->
                <div class="absolute bottom-6 right-8 lg:right-12 flex items-center gap-2">
                    <button type="button" aria-label="Previous slide" @click="prevSlide"
                        class="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-800 shadow-sm hover:bg-green-50 hover:text-green-700 transition-colors cursor-pointer">
                        <ChevronLeft :size="16" aria-hidden="true" />
                    </button>
                    <span class="min-w-8 text-center text-xs font-bold text-white tabular-nums">
                        {{ currentIndex + 1 }}/{{ slides.length }}
                    </span>
                    <button type="button" aria-label="Next slide" @click="nextSlide"
                        class="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-800 shadow-sm hover:bg-green-50 hover:text-green-700 transition-colors cursor-pointer">
                        <ChevronRight :size="16" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>

        <!-- Horizontal Category Cards Row -->
        <div v-if="visibleCategories.length > 0" class="flex gap-4 overflow-x-auto pb-1 no-scrollbar snap-x">
            <button v-for="cat in visibleCategories.slice(0, 6)" :key="cat.id" type="button"
                @click="emit('select', cat.id)"
                class="group snap-start shrink-0 min-w-[225px] flex-1 flex items-center gap-3.5 rounded-2xl border bg-white px-4 py-3.5 text-left transition-all duration-200 cursor-pointer"
                :class="selectedId === cat.id
                    ? 'border-green-600 ring-2 ring-green-600/15 shadow-sm'
                    : 'border-slate-200/80 hover:border-green-300 hover:shadow-md'
                    ">
                <!-- Category Thumbnail or SVG Icon Fallback -->
                <div
                    class="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-green-50/70 border border-green-100/80">
                    <img v-if="cat.imageUrl" :src="getOptimizedCloudinaryImageUrl(cat.imageUrl, 96)" :alt="cat.name"
                        class="h-full w-full object-cover" />
                    <component v-else :is="getCategoryIcon(cat)" :size="22" class="text-green-700" aria-hidden="true" />
                </div>

                <!-- Name & Short Description -->
                <div class="min-w-0 flex-1">
                    <div class="truncate text-sm font-bold text-slate-900">
                        {{ cat.name }}
                    </div>
                    <div class="truncate text-xs text-slate-500 mt-0.5">
                        {{ cat.description || 'Explore collection' }}
                    </div>
                </div>

                <!-- Circular Arrow Action -->
                <span
                    class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-700 text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:bg-green-800">
                    <ArrowRight :size="14" aria-hidden="true" />
                </span>
            </button>
        </div>
    </section>
</template>

<style scoped>
.hero-copy-enter-active,
.hero-copy-leave-active {
    transition: opacity 0.28s ease, transform 0.28s ease;
}

.hero-copy-enter-from {
    opacity: 0;
    transform: translateY(8px);
}

.hero-copy-leave-to {
    opacity: 0;
    transform: translateY(-8px);
}

.hero-art-enter-active,
.hero-art-leave-active {
    transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.hero-art-enter-from {
    opacity: 0;
    transform: translateX(18px) scale(0.96);
}

.hero-art-leave-to {
    opacity: 0;
    transform: translateX(-18px) scale(0.96);
}
</style>
