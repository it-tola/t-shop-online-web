<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, RefreshCw, Search, CreditCard, CircleCheck, Clock3, RotateCcw, ReceiptText } from 'lucide-vue-next'
import { useOrderIteamStore } from '../stores/OrderIteam.store'
import type { ReportOrderProduct } from '../types/orderProduct'
import type { AnalysisStatItem } from '../types/ui'
import AnalysisStatCards from './AnalysisStatCards.vue'

const store = useOrderIteamStore()
const loading = ref(false)
const error = ref('')
const query = ref('')
const paymentFilter = ref('')
const methodFilter = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const records = computed(() => {
    const grouped = new Map<string, { id: string; order: string; date: string; customer: string; method: string; reference: string; amount: number; status: string; orderStatus: string }>()
    for (const row of store.reportOrderProduct as ReportOrderProduct[]) {
        const key = String(row.orderId || row.orderNumber || '')
        if (!key) continue
        const payment = row as ReportOrderProduct & { transactionId?: string; tranId?: string; transactionReference?: string }
        const existing = grouped.get(key)
        if (existing) { existing.amount += Number(row.totalPrice || 0); continue }
        grouped.set(key, { id: key, order: row.orderNumber || key, date: String(row.orderDate || ''), customer: row.username || row.recipientName || '—', method: row.paymentMethodName || row.paymentMethod || '—', reference: payment.transactionId || payment.tranId || payment.transactionReference || '', amount: Number(row.totalPrice || 0), status: (row.paymentStatus || 'UNPAID').toUpperCase(), orderStatus: row.orderStatus || '—' })
    }
    return [...grouped.values()].sort((a, b) => b.date.localeCompare(a.date))
})
const methods = computed(() => [...new Set(records.value.map(row => row.method).filter(method => method !== '—'))])
const filtered = computed(() => records.value.filter(row => {
    const q = query.value.trim().toLowerCase()
    const date = row.date.slice(0, 10)
    return (!q || [row.reference, row.order, row.customer, row.method].some(value => value.toLowerCase().includes(q))) && (!paymentFilter.value || row.status === paymentFilter.value) && (!methodFilter.value || row.method === methodFilter.value) && (!dateFrom.value || date >= dateFrom.value) && (!dateTo.value || date <= dateTo.value)
}))
const paid = computed(() => records.value.filter(row => row.status === 'PAID'))
const pending = computed(() => records.value.filter(row => ['PENDING', 'UNPAID', 'PROCESSING'].includes(row.status)))
const refunded = computed(() => records.value.filter(row => row.status === 'REFUNDED'))
const paidTotal = computed(() => paid.value.reduce((total, row) => total + row.amount, 0))
const analysisStats = computed<AnalysisStatItem[]>(() => [
    {
        id: 'transactions',
        label: 'Transactions',
        value: records.value.length,
        subtitle: 'Recorded orders',
        icon: ReceiptText,
        tone: 'primary',
    },
    {
        id: 'paid',
        label: 'Paid',
        value: paid.value.length,
        subtitle: `${money(paidTotal.value)} collected`,
        subtitleTone: 'success',
        icon: CircleCheck,
        tone: 'success',
    },
    {
        id: 'pending',
        label: 'Pending',
        value: pending.value.length,
        subtitle: 'Awaiting payment',
        icon: Clock3,
        tone: 'info',
    },
    {
        id: 'refunded',
        label: 'Refunded',
        value: refunded.value.length,
        subtitle: 'Payment status',
        icon: RotateCcw,
        tone: 'warning',
    },
])
const money = (value: number) => value.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
function dateLabel(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString() }
function statusClass(status: string) {
    if (status === 'PAID') return 'bg-success-container text-on-success-container'
    if (status === 'REFUNDED') return 'bg-warning-container text-warning'
    if (['FAILED', 'CANCELLED', 'DECLINED'].includes(status)) return 'bg-error-container text-error'
    return 'bg-info-container text-info'
}
async function refresh() {
    loading.value = true; error.value = ''
    try { await store.handleReportOrderProduct() }
    catch (cause: any) { error.value = cause?.message || 'Could not load transaction history.' }
    finally { loading.value = false }
}
function exportCsv() {
    const headers = ['Date', 'Transaction ID', 'Order number', 'Customer', 'Payment method', 'Amount', 'Payment status', 'Order status']
    const rows = filtered.value.map(row => [dateLabel(row.date), row.reference || 'Unavailable', row.order, row.customer, row.method, row.amount.toFixed(2), row.status, row.orderStatus])
    const csv = [headers, ...rows].map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'transaction-history.csv'; anchor.click(); URL.revokeObjectURL(url)
}
onMounted(refresh)
</script>

<template>
    <div class="flex flex-col gap-6 px-4">
        <header class="flex flex-wrap items-start justify-between gap-4">
            <div>
                <p class="mb-1 font-label text-label-md font-bold uppercase tracking-[.16em] text-primary">Finance &amp;
                    orders</p>
                <h1 class="font-headline text-2xl font-bold tracking-tight sm:text-3xl">Transaction history</h1>
                <p class="mt-1 max-w-2xl text-body-md text-on-surface-variant">Review payment status and settlements
                    from the order report.</p>
            </div>
            <div class="flex items-center gap-2">
                <button type="button" aria-label="refresh"
                    class="inline-flex items-center gap-2 rounded border border-outline-variant bg-white px-3 py-2.5 text-sm font-semibold hover:border-green-600"
                    :disabled="loading" @click="refresh">
                    <RefreshCw class="h-4 w-4" :class="loading && 'animate-spin'" aria-hidden="true" />Refresh
                </button>
                <button type="button" aria-label="export"
                    class="inline-flex items-center gap-2 rounded bg-green-500 px-3 py-2.5 text-sm font-semibold text-white hover:bg-green-600"
                    :disabled="!filtered.length" @click="exportCsv">
                    <Download class="h-4 w-4" aria-hidden="true" />Export CSV
                </button>
            </div>
        </header>
        <AnalysisStatCards :items="analysisStats" />
        <section
            class="grid grid-cols-2 gap-3 rounded-lg border border-outline-variant bg-white p-4 sm:flex sm:flex-wrap sm:items-end sm:gap-4 sm:p-5">
            <label class="col-span-2 min-w-0 sm:min-w-55 sm:flex-1">
                <span class="mb-1.5 block font-label text-label-md text-on-surface-variant">Search</span>
                <span class="relative block">
                    <Search aria-hidden="true" class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                    <input v-model="query" aria-label="Search transactions" type="search"
                        placeholder="ID, order or customer"
                        class="h-11 w-full rounded-md border border-outline-variant pl-9 pr-3 text-base outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container sm:text-sm" />
                </span>
            </label>

            <label class="min-w-0">
                <span class="mb-1.5 block font-label text-label-md text-on-surface-variant">Status</span>
                <select v-model="paymentFilter" aria-label="Payment status"
                    class="h-11 w-full rounded-md border border-outline-variant bg-white px-3 text-base outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container sm:w-40 sm:text-sm">
                    <option value="">All statuses</option>
                    <option v-for="status in [...new Set(records.map(row => row.status))]" :key="status">{{ status }}
                    </option>
                </select>
            </label>

            <label class="min-w-0">
                <span class="mb-1.5 block font-label text-label-md text-on-surface-variant">Method</span>
                <select v-model="methodFilter" aria-label="Payment method"
                    class="h-11 w-full rounded-md border border-outline-variant bg-white px-3 text-base outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container sm:w-40 sm:text-sm">
                    <option value="">All methods</option>
                    <option v-for="method in methods" :key="method">{{ method }}</option>
                </select>
            </label>

            <label class="min-w-0">
                <span class="mb-1.5 block font-label text-label-md text-on-surface-variant">From</span>
                <input v-model="dateFrom" type="date"
                    class="block h-11 w-full min-w-0 appearance-none rounded-md border border-outline-variant bg-white px-3 text-base outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container sm:w-auto sm:text-sm" />
            </label>

            <label class="min-w-0">
                <span class="mb-1.5 block font-label text-label-md text-on-surface-variant">To</span>
                <input v-model="dateTo" type="date"
                    class="block h-11 w-full min-w-0 appearance-none rounded-md border border-outline-variant bg-white px-3 text-base outline-none focus:border-brand-green focus:ring-2 focus:ring-primary-container sm:w-auto sm:text-sm" />
            </label>

            <p
                class="col-span-2 border-t border-outline-variant pt-3 text-center text-body-sm text-on-surface-variant sm:ml-auto sm:border-0 sm:pt-0">
                Showing <b class="text-primary">{{ filtered.length }}</b> of {{ records.length }}
            </p>
        </section>
        <section class="overflow-hidden rounded-lg border border-outline-variant bg-white">
            <div class="flex items-center justify-between border-b border-outline-variant px-5 py-4">
                <div class="flex items-center gap-2">
                    <CreditCard aria-hidden="true" class="h-4 w-4 text-primary" />
                    <h2 class="font-headline text-title-lg font-semibold">Payments</h2>
                </div><span class="text-body-sm text-on-surface-variant">{{ filtered.length }} records</span>
            </div>
            <div v-if="error" role="alert"
                class="m-4 flex flex-wrap items-center justify-between gap-3 rounded border border-error bg-error-container p-4 text-sm text-error">
                {{ error }}<button type="button" aria-label="refresh"
                    class="rounded bg-error px-3 py-2 font-semibold text-white" @click="refresh">Retry</button></div>
            <div class="overflow-x-auto sm:block">
                <table class="w-full min-w-225 border-collapse text-left">
                    <thead class="border-b border-outline-variant bg-surface-container-low">
                        <tr>
                            <th class="px-4 py-3 font-label text-label-md text-on-surface-variant">Date &amp; time</th>
                            <th class="px-4 py-3 font-label text-label-md text-on-surface-variant">Transaction ID</th>
                            <th class="px-4 py-3 font-label text-label-md text-on-surface-variant">Order</th>
                            <th class="px-4 py-3 font-label text-label-md text-on-surface-variant">Customer</th>
                            <th class="px-4 py-3 font-label text-label-md text-on-surface-variant">Method</th>
                            <th class="px-4 py-3 text-right font-label text-label-md text-on-surface-variant">Amount
                            </th>
                            <th class="px-4 py-3 font-label text-label-md text-on-surface-variant">Payment status</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-outline-variant">
                        <tr v-if="loading" v-for="index in 5" :key="index">
                            <td colspan="7" class="px-4 py-3">
                                <div class="h-5 animate-pulse rounded bg-surface-container" />
                            </td>
                        </tr>
                        <tr v-else-if="!filtered.length">
                            <td colspan="7" class="px-4 py-12 text-center">
                                <div class="mx-auto flex max-w-sm flex-col items-center gap-2">
                                    <ReceiptText aria-hidden="true" class="h-7 w-7 text-outline" />
                                    <h3 class="font-headline text-title-lg font-semibold">
                                        {{ records.length ? 'No matching transactions' : 'No transactions yet' }}
                                    </h3>
                                    <p class="text-body-sm text-on-surface-variant">
                                        {{ records.length ? 'Try adjusting the filters.' : 'Payment records will appearhere when orders are placed.' }}
                                    </p>
                                </div>
                            </td>
                        </tr>
                        <tr v-else v-for="item in filtered" :key="item.id"
                            class="transition-colors hover:bg-surface-container-low">
                            <td class="whitespace-nowrap px-4 py-3 text-body-sm text-on-surface-variant">{{
                                dateLabel(item.date) }}</td>
                            <td class="px-4 py-3 font-mono-ui text-mono-sm text-on-surface-variant">{{ item.reference ||
                                'Unavailable' }}</td>
                            <td class="px-4 py-3 font-mono-ui text-mono-md font-medium text-primary">#{{ item.order }}
                            </td>
                            <td class="px-4 py-3 text-body-md">{{ item.customer }}</td>
                            <td class="px-4 py-3 text-body-sm text-on-surface-variant">{{ item.method }}</td>
                            <td class="px-4 py-3 text-right text-body-md font-semibold tabular-nums">{{
                                money(item.amount) }}</td>
                            <td class="px-4 py-3"><span
                                    class="inline-flex rounded-full px-2 py-1 font-label text-label-sm"
                                    :class="statusClass(item.status)">{{ item.status }}</span></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- <footer
                class="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant px-5 py-3 text-body-sm text-on-surface-variant">
                <span>Payment information is read from the order report.</span><span>Transaction IDs appear when
                    returned by the API.</span>
            </footer> -->
        </section>

        <!-- Mobile: cards -->
        <div class="sm:hidden">
            <div v-if="loading" class="space-y-3 bg-surface-container-low p-3">
                <div v-for="index in 5" :key="index" class="h-28 animate-pulse rounded-lg bg-surface-container" />
            </div>

            <div v-else-if="!filtered.length"
                class="mx-auto flex max-w-sm flex-col items-center gap-2 px-4 py-12 text-center">
                <ReceiptText aria-hidden="true" class="h-7 w-7 text-outline" />
                <h3 class="font-headline text-title-lg font-semibold">
                    {{ records.length ? 'No matching transactions' : 'No transactions yet' }}
                </h3>
                <p class="text-body-sm text-on-surface-variant">
                    {{ records.length ? 'Try adjusting the filters.' : 'Payment records will appear here when orders are placed.' }}
                </p>
            </div>

            <ul v-else class="space-y-3 bg-surface-container-low p-3">
                <li v-for="item in filtered" :key="item.id"
                    class="rounded-lg border border-outline-variant bg-white p-4">
                    <div class="flex items-center justify-between gap-3">
                        <p class="min-w-0 truncate font-mono-ui text-mono-md font-medium text-primary">
                            #{{ item.order }}</p>
                        <span class="shrink-0 rounded-full px-2.5 py-1 font-label text-label-sm"
                            :class="statusClass(item.status)">{{ item.status }}</span>
                    </div>

                    <div class="mt-3 flex items-end justify-between gap-3">
                        <div class="min-w-0">
                            <p class="wrap-break-word text-body-md font-semibold">{{ item.customer }}</p>
                            <p class="text-body-sm text-on-surface-variant">{{ item.method }}</p>
                        </div>
                        <p class="shrink-0 text-title-lg font-semibold tabular-nums">{{ money(item.amount) }}</p>
                    </div>

                    <div class="mt-3 border-t border-outline-variant pt-3 text-body-sm text-on-surface-variant">
                        <p>{{ dateLabel(item.date) }}</p>
                        <p v-if="item.reference" class="mt-1 break-all font-mono-ui text-mono-sm">ID:
                            {{ item.reference }}</p>
                    </div>
                </li>
            </ul>
        </div>

    </div>
</template>
