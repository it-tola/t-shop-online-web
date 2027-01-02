<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function navigateTo(path: string) {
    void router.push(path)
}
</script>

<template>
    <footer class="hidden md:block w-full bg-white text-slate-600 border-t border-slate-200 mt-10">
        <div class="w-full max-w-7xl mx-auto px-4 md:px-8 pt-12 pb-8">
            <div class="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-200">
                <!-- Brand & Headquarters -->
                <div class="md:col-span-5 space-y-4">
                    <button type="button" @click="navigateTo('/inventory')" class="text-left group cursor-pointer">
                        <div class="text-2xl font-extrabold tracking-tight text-green-700">
                            Tola Retail
                        </div>
                        <div class="text-base tracking-[0.18em] uppercase text-slate-400 mt-0.5">
                            SHOP. CARE. EVERYDAY.
                        </div>
                    </button>

                    <p class="text-sm leading-relaxed text-slate-500 max-w-md">
                        Quality skincare and everyday essentials curated for you. Simple, reliable, and authentic
                        products delivered across Cambodia.
                    </p>

                    <div class="pt-2 space-y-1 text-sm">
                        <div class="font-semibold text-slate-800">Headquarters</div>
                        <div class="text-slate-500">Phnom Penh, Kingdom of Cambodia</div>
                        <div class="text-green-500 font-medium">
                            namtola.kh@gmail.com • +855 88 79 91 349
                        </div>
                    </div>
                </div>

                <!-- SHOP -->
                <div class="md:col-span-2 space-y-3">
                    <h3 class="text-xs font-bold tracking-[0.14em] uppercase text-slate-900">SHOP</h3>
                    <ul class="space-y-2.5 text-sm text-slate-500">
                        <li>
                            <button type="button" @click="navigateTo('/inventory')"
                                class="hover:text-green-00 transition-colors cursor-pointer">
                                All Products
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/inventory?category=skin-care')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Skin Care
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/inventory?filter=sale')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                On Sale
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/inventory?view=categories')"
                                class="hover:text-green-600 transition-colors cursor-pointer">
                                Categories
                            </button>
                        </li>
                    </ul>
                </div>

                <!-- COMPANY -->
                <div class="md:col-span-2 space-y-3">
                    <h3 class="text-xs font-bold tracking-[0.14em] uppercase text-slate-900">COMPANY</h3>
                    <ul class="space-y-2.5 text-sm text-slate-500">
                        <li>
                            <button type="button" @click="navigateTo('/about')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                About Us
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/contact')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Contact Us
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/profile')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Terms &amp; Conditions
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/profile-setting')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Privacy Policy
                            </button>
                        </li>
                    </ul>
                </div>

                <!-- SUPPORT -->
                <div class="md:col-span-3 space-y-3">
                    <h3 class="text-xs font-bold tracking-[0.14em] uppercase text-slate-900">SUPPORT</h3>
                    <ul class="space-y-2.5 text-sm text-slate-500">
                        <li>
                            <button type="button" @click="navigateTo('/ai')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Customer Care
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/orders')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Order Tracking
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/orders')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Shipping &amp; Delivery
                            </button>
                        </li>
                        <li>
                            <button type="button" @click="navigateTo('/orders')"
                                class="hover:text-green-700 transition-colors cursor-pointer">
                                Returns &amp; Refunds
                            </button>
                        </li>
                    </ul>
                </div>
            </div>

            <!-- Bottom Bar -->
            <div
                class="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
                <div class="flex items-center gap-2.5">
                    <span>Accepted Payments:</span>
                    <span
                        class="inline-flex items-center justify-center px-2 h-6 rounded bg-green-700 text-white font-bold text-base tracking-wide"
                        title="KHQR">
                        KHQR
                    </span>
                </div>

                <div>
                    © {{ new Date().getFullYear() }} Tola Retail. All rights reserved.
                </div>
            </div>
        </div>
    </footer>
</template>