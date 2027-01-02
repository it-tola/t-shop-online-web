<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Pencil, UserRound, MapPin, Mail, Phone, ShieldCheck, KeyRound, ShoppingBag, Wallet, RefreshCw } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.store'
import { useAddressStore } from '../stores/address.store'
import { useOrderIteamStore } from '../stores/OrderIteam.store'
import type { ChangePasswordRequest } from '../types/auth'

const auth = useAuthStore()
const addressStore = useAddressStore()
const orderStore = useOrderIteamStore()
const loading = ref(true)
const pageError = ref('')
const toast = ref('')
const addressDialog = ref<HTMLDialogElement>()
const passwordDialog = ref<HTMLDialogElement>()
const addressForm = reactive({ address: '', phoneNumber: '' })
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const formError = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined
const profile = computed(() => auth.currentUser)
const fullName = computed(() => [profile.value?.firstName, profile.value?.lastName].filter(Boolean).join(' ') || 'Your profile')
const address = computed(() => addressStore.activeAddressRecord?.address || profile.value?.address || '')
const addresses = computed(() => addressStore.addressList.length ? addressStore.addressList : profile.value?.addresses || [])
const gender = computed(() => {
    const value = profile.value?.gender
    if (value === 1 || String(value).toUpperCase() === 'FEMALE') return 'Female'
    if (value === 0 || String(value).toUpperCase() === 'MALE') return 'Male'
    return value ? String(value) : ''
})
const orders = computed(() => {
    const grouped = new Map<string, {
        id: string; date: string; total: number; status: string; items: number
    }>()
    for (const row of orderStore.reportOrderProduct) {
        const id = String(row.orderId || row.orderNumber || '')
        if (!id) continue
        const order = grouped.get(id) || { id: row.orderNumber || id, date: String(row.orderDate || ''), total: 0, status: row.orderStatus || '—', items: 0 }
        order.total += Number(row.totalPrice || 0)
        order.items += Number(row.quantity || 1)
        if (String(row.orderDate || '') > order.date) order.date = String(row.orderDate || '')
        grouped.set(id, order)
    }
    return [...grouped.values()].sort((a, b) => b.date.localeCompare(a.date))
})
const totalSpent = computed(() => orders.value.reduce((sum, order) => sum + order.total, 0))
function notify(message: string) {
    toast.value = message
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => (toast.value = ''), 3500)
}
function unwrapAddress(value: any) {
    const data = value?.data ?? value
    const rows = Array.isArray(data) ? data : data ? [data] : []
    const active = rows.find((item: any) => item.isDefault || item.isActive) || rows.at(-1)
    if (active) {
        addressStore.addressList = rows
        addressStore.activeAddressRecord = active
        addressStore.currentAddress = active.address || ''
    }
}
async function loadProfile() {
    loading.value = true
    pageError.value = ''
    try {
        const current = await auth.fetchCurrentUser()
        if (!current) throw new Error('Your session has expired. Sign in again to view your profile.')
        const [addressResult, orderResult] = await Promise.allSettled([
            import('../services/addressService').then(({ getAddressByUserId, getCurrentUserAddress }) => current.id ? getAddressByUserId(current.id).catch(() => getCurrentUserAddress()) : getCurrentUserAddress()),
            orderStore.handleGetReportOrderByuserId(current.id),
        ])
        if (addressResult.status === 'fulfilled') unwrapAddress(addressResult.value)
        if (!addressStore.addressList.length && current.addresses?.length) {
            const currentAddresses = current.addresses.map(item => ({ ...item, userId: item.userId || current.id }))
            addressStore.addressList = currentAddresses
            addressStore.activeAddressRecord = currentAddresses.find(item => item.isDefault || item.isActive) || currentAddresses[0]
        }
        if (orderResult.status === 'rejected') console.warn('Could not load profile orders:', orderResult.reason)
    } catch (error: any) {
        pageError.value = error?.message || 'Could not load your profile.'
    } finally {
        loading.value = false
    }
}
function openAddress() {
    addressForm.address = address.value
    addressForm.phoneNumber = addressStore.activeAddressRecord?.phoneNumber || profile.value?.phoneNumber || ''
    formError.value = ''
    addressDialog.value?.showModal()
}
async function saveAddress() {
    const userId = profile.value?.id || profile.value?.userId
    if (!userId) return formError.value = 'A signed-in account is required to update the address.'
    if (addressForm.address.trim().length < 3) return formError.value = 'Enter a valid address.'
    try {
        await addressStore.saveAddress({ userId, address: addressForm.address, phoneNumber: addressForm.phoneNumber })
        addressDialog.value?.close()
        notify('Address saved to your account.')
    } catch (error: any) {
        formError.value = error?.message || 'Could not save the address.'
    }
}
async function savePassword() {
    formError.value = ''
    if (!passwordForm.currentPassword) return formError.value = 'Enter your current password.'
    if (passwordForm.newPassword.length < 8) return formError.value = 'Use at least 8 characters for your new password.'
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return formError.value = 'The new passwords do not match.'
    const payload: ChangePasswordRequest = { ...passwordForm }
    try {
        await auth.changePassword(payload)
        passwordDialog.value?.close()
        Object.assign(passwordForm, { currentPassword: '', newPassword: '', confirmPassword: '' })
        notify('Password changed successfully.')
    } catch (error: any) {
        formError.value = error?.message || 'Could not change the password.'
    }
}
onMounted(loadProfile)
</script>

<template>
    <div
        class="w-full min-w-0 overflow-x-clip bg-surface-container-low px-3 py-6 font-body text-on-surface antialiased sm:px-6 lg:px-8">
        <div class="mx-auto w-full max-w-7xl space-y-6">
            <header class="flex flex-wrap items-end justify-between gap-4 border-b border-outline-variant pb-5">
                <div>
                    <p class="mb-1 font-label text-label-md uppercase tracking-[.18em] text-primary">Your
                        account</p>
                    <!-- <h1 class="font-headline text-2xl font-bold tracking-tight sm:text-3xl">User profile details</h1> -->
                    <p class="mt-1 text-sm text-on-surface-variant">Manage personal identity, account information,
                        security and order activity.</p>
                </div>
                <button type="button" aria-label="refresh"
                    class="inline-flex items-center gap-2 rounded border border-outline-variant bg-white px-4 py-2.5 text-sm font-semibold hover:border-brand-green"
                    :disabled="loading" @click="loadProfile">
                    <RefreshCw class="h-4 w-4" :class="loading && 'animate-spin'" aria-hidden="true" /> Refresh
                </button>
            </header>
            <div v-if="pageError" role="alert"
                class="rounded border border-error bg-error-container p-4 text-sm text-on-error-container">{{ pageError
                }}</div>
            <div v-if="loading" class="grid gap-5 lg:grid-cols-12">
                <div class="h-60 animate-pulse rounded-lg bg-white"></div>
                <div class="h-96 animate-pulse rounded-lg bg-white"></div>
            </div>
            <div v-else-if="profile" class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <aside class="min-w-0 flex flex-col gap-6 lg:sticky lg:top-6 lg:col-span-4">
                    <section
                        class="min-w-0 flex flex-col gap-6 rounded-lg border border-outline-variant bg-white p-5 sm:p-6">
                        <div class="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center">
                            <div
                                class="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-brand-green bg-surface-container text-2xl font-bold text-primary">
                                <img v-if="profile.avatar" :src="profile.avatar" :alt="fullName"
                                    class="h-full w-full object-cover"><span v-else>{{ fullName.split(' ').map(name =>
                                        name[0]).slice(0, 2).join('').toUpperCase() }}</span>
                            </div>
                            <div class="min-w-0 flex-1">
                                <div class="flex flex-wrap items-center gap-2">
                                    <h2 class="font-headline text-headline-md font-semibold wrap-break-words">{{
                                        fullName }}</h2><span
                                        class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-success-container px-2 py-1 text-xs font-semibold text-on-success-container"><span
                                            class="h-1.5 w-1.5 rounded-full bg-brand-green"></span>{{ profile.status ||
                                                'Active' }}</span>
                                </div>
                                <p class="mt-1 font-mono text-sm text-on-surface-variant wrap-break-words">{{
                                    profile.role.replace('ROLE_', '').replaceAll('_', ' ') }}</p>
                            </div>
                        </div>
                        <div class="flex min-w-0 flex-col gap-3 border-t border-outline-variant pt-4 text-sm">
                            <p class="flex min-w-0 items-start gap-2.5">
                                <Mail aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0 text-brand-green" />
                                <span class="min-w-0 break-all">{{ profile.email }}</span>
                            </p>
                            <p v-if="profile.phoneNumber" class="flex min-w-0 items-center gap-2.5">
                                <Phone aria-hidden="true" class="h-4 w-4 shrink-0 text-brand-green" />
                                <span class="min-w-0 break-all">{{ profile.phoneNumber }}</span>
                            </p>
                        </div><button type="button" aria-label="address"
                            class="inline-flex w-full items-center justify-center gap-2 rounded bg-green-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-600"
                            @click="openAddress">
                            <Pencil class="h-4 w-4" aria-hidden="true" />Edit delivery details
                        </button>
                    </section>
                    <section class="min-w-0 rounded-lg border border-outline-variant bg-white p-5 shadow-none">
                        <div class="mb-4 flex items-center justify-between gap-2">
                            <h2 class="font-headline font-semibold">Delivery address</h2><button
                                class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
                                @click="openAddress">
                                <Pencil aria-hidden="true" class="h-3.5 w-3.5" /> Edit
                            </button>
                        </div>
                        <div v-if="addresses.length" class="space-y-3">
                            <div v-for="item in addresses" :key="item.id"
                                class="flex min-w-0 gap-2 text-sm leading-relaxed text-on-surface-variant">
                                <MapPin aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                <div class="min-w-0 flex-1 wrap-break-words">
                                    <p>{{ item.address }}</p>
                                    <p v-if="item.recipientName || item.phoneNumber"
                                        class="mt-1 text-xs text-outline wrap-break-words">
                                        {{ [item.recipientName, item.phoneNumber].filter(Boolean).join(' · ') }}</p>
                                    <span v-if="item.isDefault"
                                        class="mt-1 inline-flex rounded-full bg-primary-container px-2 py-0.5 text-xs font-semibold text-primary">Default</span>
                                </div>
                            </div>
                        </div>
                        <p v-else-if="address"
                            class="flex min-w-0 gap-2 text-sm leading-relaxed text-on-surface-variant">
                            <MapPin aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <span class="min-w-0 wrap-break-words">{{ address }}</span>
                        </p>
                        <p v-else class="text-sm text-on-surface-variant">No saved address yet.</p>
                    </section>
                </aside>
                <div class="min-w-0 space-y-6 lg:col-span-8">
                    <section
                        class="min-w-0 flex flex-col gap-6 rounded-lg border border-outline-variant bg-white p-5 sm:p-6">
                        <header
                            class="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-4">
                            <div class="min-w-0">
                                <h2 class="font-headline text-headline-sm font-semibold">Personal information</h2>
                                <p class="mt-1 text-body-sm text-on-surface-variant">Verified identity and contact
                                    details for this account.</p>
                            </div>
                        </header>
                        <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <div class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Full name</dt>
                                <dd class="wrap-break-words text-body-md">{{ fullName }}</dd>
                            </div>
                            <div class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Account ID</dt>
                                <dd class="break-all font-mono-ui text-mono-md text-on-surface">{{ profile.userId ||
                                    profile.id }}
                                </dd>
                            </div>
                            <div class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Email address</dt>
                                <dd class="break-all text-body-md">{{ profile.email || '—' }}</dd>
                            </div>
                            <div class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Phone number</dt>
                                <dd class="break-all text-body-md">{{ profile.phoneNumber || '—' }}</dd>
                            </div>
                            <div v-if="gender" class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Gender</dt>
                                <dd class="wrap-break-words text-body-md">{{ gender }}</dd>
                            </div>
                            <div class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Account role</dt>
                                <dd class="wrap-break-words text-body-md">{{ profile.role.replace('ROLE_',
                                    '').replaceAll('_', ' ') }}
                                </dd>
                            </div>
                            <div class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Email verification
                                </dt>
                                <dd><span
                                        class="inline-flex items-center rounded-full px-2 py-1 font-label text-label-sm"
                                        :class="profile.isOtpVerified ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-warning'">{{
                                            profile.isOtpVerified ? 'Verified' : 'Not verified' }}</span></dd>
                            </div>
                            <div v-if="profile.provider" class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Sign-in provider</dt>
                                <dd class="wrap-break-words text-body-md">{{ profile.provider }}</dd>
                            </div>
                            <div v-if="profile.deviceName" class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Last device</dt>
                                <dd class="wrap-break-words text-body-md">{{ profile.deviceName }}</dd>
                            </div>
                            <div v-if="profile.ipAddress" class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Last IP address</dt>
                                <dd class="break-all font-mono-ui text-mono-md">{{ profile.ipAddress }}</dd>
                            </div>
                            <div v-if="profile.supportChatEnabled !== undefined" class="min-w-0">
                                <dt class="mb-1 font-label text-label-md text-on-surface-variant">Support chat</dt>
                                <dd class="text-body-md">{{ profile.supportChatEnabled ? 'Enabled' : 'Disabled' }}</dd>
                            </div>
                        </dl>
                        <p class="rounded bg-surface-container-low p-3 text-body-sm text-on-surface-variant">Name, email
                            and phone are managed by your account service. Delivery address and password can be updated
                            here.</p>
                    </section>
                    <section class="rounded-lg border border-outline-variant bg-white p-5 shadow-none sm:p-6">
                        <div class="mb-4 flex items-center gap-2">
                            <ShieldCheck aria-hidden="true" class="h-4 w-4 text-primary" />
                            <h2 class="font-headline font-semibold">Account security</h2>
                        </div>
                        <div
                            class="flex flex-wrap items-center justify-between gap-4 rounded border border-outline-variant p-4">
                            <div class="flex items-center gap-3"><span
                                    class="rounded bg-primary-container p-2.5 text-primary">
                                    <KeyRound aria-hidden="true" class="h-4 w-4" />
                                </span>
                                <div>
                                    <p class="text-sm font-semibold">Password</p>
                                    <p class="text-xs text-on-surface-variant">Change your account password</p>
                                </div>
                            </div><button
                                class="rounded-lg border border-outline-variant px-3 py-2 text-xs font-semibold hover:border-brand-green"
                                @click="formError = ''; passwordDialog?.showModal()">Change password</button>
                        </div>
                    </section>
                </div>
            </div>
        </div>
        <dialog ref="addressDialog"
            class="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg border border-outline-variant bg-white p-0 text-on-surface shadow-lg backdrop:bg-slate-950/50">
            <form class="space-y-4 p-6" @submit.prevent="saveAddress">
                <div>
                    <p class="text-xs font-bold uppercase tracking-wider text-primary">Saved address</p>
                    <h2 class="mt-1 text-xl font-headline font-semibold">Update delivery address</h2>
                </div><label class="block text-xs font-semibold">Address<textarea v-model="addressForm.address" rows="3"
                        class="mt-1.5 w-full rounded border border-outline-variant px-3 py-2.5 text-sm font-normal outline-none focus:border-brand-green focus:ring-2 focus:ring-app-soft"
                        required></textarea></label><label class="block text-xs font-semibold">Phone number<input
                        v-model="addressForm.phoneNumber"
                        class="mt-1.5 w-full rounded border border-outline-variant px-3 py-2.5 text-sm font-normal outline-none focus:border-brand-green focus:ring-2 focus:ring-app-soft"></label>
                <p v-if="formError" role="alert" class="text-sm text-error">{{ formError }}</p>
                <div class="flex justify-end gap-2"><button type="button"
                        class="rounded px-4 py-2.5 text-sm font-semibold text-on-surface-variant hover:bg-slate-50"
                        @click="addressDialog?.close()">Cancel</button><button
                        class="rounded bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-green">Save
                        address</button></div>
            </form>
        </dialog>
        <dialog ref="passwordDialog"
            class="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg border border-outline-variant bg-white p-0 text-on-surface shadow-lg backdrop:bg-slate-950/50">
            <form class="space-y-4 p-6" @submit.prevent="savePassword">
                <div>
                    <p class="text-xs font-bold uppercase tracking-wider text-primary">Account security</p>
                    <h2 class="mt-1 text-xl font-headline font-semibold">Change password</h2>
                </div><label
                    v-for="field in ([['currentPassword', 'Current password'], ['newPassword', 'New password'], ['confirmPassword', 'Confirm new password']] as const)"
                    :key="field[0]" class="block text-xs font-semibold">{{ field[1] }}<input
                        v-model="passwordForm[field[0]]" type="password" autocomplete="current-password"
                        class="mt-1.5 w-full rounded border border-outline-variant px-3 py-2.5 text-sm font-normal outline-none focus:border-brand-green focus:ring-2 focus:ring-app-soft"
                        required></label>
                <p v-if="formError" role="alert" class="text-sm text-error">{{ formError }}</p>
                <div class="flex justify-end gap-2"><button type="button"
                        class="rounded px-4 py-2.5 text-sm font-semibold text-on-surface-variant hover:bg-slate-50"
                        @click="passwordDialog?.close()">Cancel</button><button
                        class="rounded bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-green">Save
                        password</button></div>
            </form>
        </dialog>
        <div v-if="toast" role="status"
            class="fixed bottom-20 left-4 right-4 z-50 rounded border border-outline-variant bg-white px-4 py-3 text-sm font-medium text-on-surface shadow-lg sm:left-auto sm:right-5 md:bottom-5">
            {{ toast }}</div>
    </div>
</template>
