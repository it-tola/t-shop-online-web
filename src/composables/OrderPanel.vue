<script setup lang="ts">
import { ref } from 'vue'

import type {
    OrderLine,
    OrderTotals
} from '../types/menu'

type PanelTab = 'order' | 'table'

defineProps<{
    tableName: string
    lines: OrderLine[]
    totals: OrderTotals
}>()

const emit = defineEmits<{
    (e: 'print'): void
    (e: 'charge'): void
    (e: 'remove', id: string | number): void
    (e: 'updateQuantity', id: string | number, delta: number): void
}>()

const activeTab = ref<PanelTab>('order')

const money = (value: number) => {
    return `$${value.toFixed(2)}`
}
</script>

<template>

    <aside class="flex h-[calc(100vh-2rem)] w-full flex-col rounded-2xl bg-white p-5 shadow-sm">

        <div class="flex items-center justify-between">
            <div role="tablist" class="tabs-boxed tabs bg-cream-100 p-1">

                <button aria-label="Order" role="tab" type="button" class="tab font-body text-xs font-semibold normal-case" :class="activeTab === 'order'
                    ? 'tab-active bg-basil-500 text-cream-50'
                    : 'text-charcoal-500'
                    " @click="activeTab = 'order'">
                    Order
                </button>

                <button aria-label="Table" role="tab" type="button" class="tab font-body text-xs font-semibold normal-case" :class="activeTab === 'table'
                    ? 'tab-active bg-basil-500 text-cream-50'
                    : 'text-charcoal-500'
                    " @click="activeTab = 'table'">
                    Table
                </button>
            </div>

            <span class="font-body text-sm font-semibold text-charcoal-900">
                {{ tableName }}
            </span>
        </div>

        <ul class="mt-5 flex-1 space-y-4 overflow-y-auto pr-1">
            <li v-for="line in lines" :key="line.id" class="group flex items-start justify-between gap-3 border-b border-slate-50 pb-3 last:border-none">
                <div class="flex-1 min-w-0">
                    <p class="font-body text-sm font-medium text-charcoal-900 truncate">
                        {{ line.name }}
                    </p>
                    <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span v-if="line.barcode" class="badge badge-xs font-mono bg-slate-100 text-slate-500 border-none">
                            #{{ line.barcode }}
                        </span>
                        <span v-if="line.badge"
                            class="badge badge-sm border-none font-body text-[10px] font-semibold normal-case" :class="line.badge.tone === 'discount'
                                ? 'bg-ember-500/10 text-ember-600'
                                : 'bg-mustard-400/20 text-mustard-600'
                                ">
                            {{ line.badge.label }}
                        </span>
                    </div>

                    <!-- Quantity Stepper -->
                    <div class="flex items-center gap-1.5 mt-2 bg-slate-100/70 w-fit px-1.5 py-0.5 rounded-lg">
                        <button type="button" aria-label="Decrease quantity"
                            class="h-5 w-5 rounded flex items-center justify-center text-xs font-bold text-slate-500 hover:bg-white transition-colors"
                            @click="emit('updateQuantity', line.id, -1)">-</button>
                        <span class="text-xs font-mono font-bold text-slate-800 px-1">{{ line.quantity || 1 }}</span>
                        <button type="button" aria-label="Increase quantity"
                            class="h-5 w-5 rounded flex items-center justify-center text-xs font-bold text-slate-500 hover:bg-white transition-colors"
                            @click="emit('updateQuantity', line.id, 1)">+</button>
                    </div>
                </div>

                <div class="flex flex-col items-end justify-between self-stretch">
                    <span class="font-mono text-sm font-bold text-charcoal-900">
                        {{ money(line.price * (line.quantity || 1)) }}
                    </span>

                    <!-- Remove Button -->
                    <button type="button" aria-label="Remove item"
                        class="rounded-lg p-1 text-gray-400 hover:bg-ember-500/10 hover:text-ember-600 transition-colors mt-2"
                        title="Remove item" @click="emit('remove', line.id)">
                        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24"
                            stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
            </li>

            <!-- Empty -->
            <li v-if="lines.length === 0" class="py-10 text-center text-sm text-gray-400">
                No items in order
            </li>
        </ul>

        <div class="mt-4 border-t border-dashed border-charcoal-900/15 pt-4">

            <dl class="space-y-2 font-mono text-xs text-charcoal-500">

                <div class="flex items-center justify-between">
                    <dt>Sub Total</dt>
                    <dd class="text-charcoal-900">
                        {{ money(totals.subtotal) }}
                    </dd>
                </div>

                <div class="flex items-center justify-between">
                    <dt>Discount</dt>
                    <dd class="text-ember-600">
                        -{{ money(totals.discount) }}
                    </dd>
                </div>

                <div class="flex items-center justify-between">
                    <dt>Service Charge</dt>
                    <dd class="text-charcoal-900">
                        {{ money(totals.serviceCharge) }}
                    </dd>
                </div>

                <div class="flex items-center justify-between">
                    <dt>Tax</dt>
                    <dd class="text-charcoal-900">
                        {{ money(totals.tax) }}
                    </dd>
                </div>
            </dl>

            <div class="mt-3 flex items-center justify-between border-t border-charcoal-900/10 pt-3">

                <span class="font-body text-sm font-semibold text-charcoal-900">
                    Total
                </span>

                <span class="font-mono text-base font-bold text-charcoal-900">
                    {{ money(totals.total) }}
                </span>
            </div>
        </div>

        <div class="mt-5 grid grid-cols-2 gap-3">

            <button type="button" aria-label="Print"
                class="btn rounded-xl border border-charcoal-900/15 bg-white font-body text-sm font-semibold normal-case text-charcoal-900 hover:bg-cream-100"
                @click="emit('print')">
                Print
            </button>

            <button type="button" aria-label="Charge"
                class="btn rounded-xl border-none bg-basil-500 font-body text-sm font-semibold normal-case text-cream-50 hover:bg-basil-600"
                :disabled="lines.length === 0" @click="emit('charge')">
                Charge {{ money(totals.total) }}
            </button>
        </div>
    </aside>
</template>