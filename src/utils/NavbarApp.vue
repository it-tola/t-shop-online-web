<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const activeNav = computed(() => {
    if (route.path.startsWith('/inventory') || route.path === '/') return 'home'
    if (route.path.startsWith('/orders')) return 'orders'
    if (route.path.startsWith('/prices')) return 'scan'
    if (route.path.startsWith('/ai')) return 'ai'
    if (route.path.startsWith('/profile')) return 'me'
    return 'home'
})

const navItems = computed(() => [
    { id: 'home', label: t('nav.home'), path: '/inventory' },
    { id: 'orders', label: t('nav.orders'), path: '/orders' },
    { id: 'scan', label: '', isCenter: true, path: '/prices' },
    { id: 'ai', label: t('nav.ai'), path: '/ai' },
    { id: 'me', label: t('nav.me'), path: '/profile' },
])

function navigateTo(path: string) {
    void router.push(path)
}

const showBottomNav = computed(() => {
    const hiddenRoutes = ['product-detail', 'chart', 'add-to-cart', 'checkout', 'aba', 'paywatchout']
    const name = String(route.name || '')
    const path = String(route.path || '')
    if (hiddenRoutes.includes(name)) return false
    if (path.includes('add-to-cart') || path.includes('checkout') || path.includes('aba')) return false
    return true
})

</script>
<template>
    <nav v-if="showBottomNav"
        class="bg-white/95 flex py-2.5 fixed bottom-0 right-0 left-0 z-50 justify-around items-end select-none"
        style="padding-bottom: max(env(safe-area-inset-bottom), 8px);">
        <button :aria-label="nav.label || 'Scan prices'" v-for="nav in navItems" :key="nav.id" type="button" @click="navigateTo(nav.path)" :class="[
            'flex-1 flex flex-col items-center justify-center transition-all duration-300 cursor-pointer group relative touch-manipulation',
            nav.isCenter ? '-translate-y-5' : 'gap-1.5 py-1'
        ]">

            <span :class="[
                'flex items-center justify-center transition-all duration-300',
                nav.isCenter
                    ? 'w-13 h-13 rounded-full bg-green-700 text-white active:scale-95'
                    : 'w-6 h-6',
                activeNav === nav.id
                    ? nav.isCenter ? 'text-white' : 'text-green-600'
                    : nav.isCenter ? 'text-white' : 'text-gray-400'
            ]">
                <!-- Safe native SVG rendering instead of vulnerable v-html -->
                <svg aria-hidden="true" v-if="nav.id === 'home'" width="20" height="20" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <svg aria-hidden="true" v-else-if="nav.id === 'orders'" width="20" height="20" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <path d="M16 10a4 4 0 01-8 0" />
                </svg>
                <svg aria-hidden="true" v-else-if="nav.id === 'scan'" width="28" height="28" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 8V5a1 1 0 0 1 1-1h3" />
                    <path d="M20 8V5a1 1 0 0 0-1-1h-3" />
                    <path d="M4 16v3a1 1 0 0 0 1 1h3" />
                    <path d="M20 16v3a1 1 0 0 1-1 1h-3" />
                    <path d="M6 12h12" />
                </svg>
                <svg aria-hidden="true" v-else-if="nav.id === 'ai'" width="20" height="20" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path
                        d="m12 3-1.9 5.8a2 2 0 0 1-1.287 1.288L3 12l5.8 1.9a2 2 0 0 1 1.288 1.287L12 21l1.9-5.8a2 2 0 0 1 1.287-1.288L21 12l-5.8-1.9a2 2 0 0 1-1.288-1.287Z" />
                </svg>
                <svg aria-hidden="true" v-else-if="nav.id === 'me'" width="20" height="20" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                </svg>
            </span>

            <span :class="[
                'text-[14px] font-bold tracking-wide transition-all duration-500 ease-out',
                nav.isCenter ? 'text-green-600 mt-1' : '',
                activeNav === nav.id ? 'text-green-600' : 'text-gray-400 group-hover:text-slate-600'
            ]">
                {{ nav.label }}
            </span>

            <span v-if="activeNav === nav.id && !nav.isCenter"
                class="absolute -bottom-1 w-1 h-1 rounded-full bg-green-500 shadow-sm shadow-green-400 animate-scale-up" />
        </button>
    </nav>
</template>
