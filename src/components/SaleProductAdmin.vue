<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { OrderLine, OrderTotals } from '../types/menu'
import type { ProductResponse } from '../types/Product'
import { useProductStore } from '../stores/product.store'
import MenuGrid from '../composables/MenuGrid.vue'
import OrderPanel from '../composables/OrderPanel.vue'

const productStore = useProductStore()

const DISCOUNT_RATE = 0.08
const SERVICE_CHARGE_RATE = 0.08
const TAX_RATE = 0.15

const products = computed<ProductResponse[]>(() => {
    return productStore.productResponse
})

const orderLines = ref<OrderLine[]>([])

onMounted(async () => {
    await productStore.fetchAllProduct()
})

const totals = computed<OrderTotals>(() => {
    const subtotal = orderLines.value.reduce(
        (sum, line) => sum + line.price,
        0
    )

    const discount = subtotal * DISCOUNT_RATE

    const serviceCharge = subtotal * SERVICE_CHARGE_RATE

    const taxable = subtotal - discount + serviceCharge

    const tax = taxable * TAX_RATE

    const total =
        subtotal -
        discount +
        serviceCharge +
        tax

    return {
        subtotal,
        discount,
        serviceCharge,
        tax,
        total
    }
})

function addToOrder(product: ProductResponse) {
    const price =
        product.discountPrice ??
        product.salePrice ??
        0

    const orderLine: OrderLine = {
        id: `${product.id}-${Date.now()}`,
        name: product.name,
        price
    }

    orderLines.value = [
        ...orderLines.value,
        orderLine
    ]

}

function handlePrint() {
    window.print()
}

function handleCharge() {
    console.info(
        'Charging total:',
        totals.value.total
    )
}

const handleRemove = (id: string | number) => {
    orderLines.value = orderLines.value.filter(
        (line) => String(line.id) !== String(id)
    )
}

function getCartQuantity(productId: string | number) {
    const line = orderLines.value.find((l) => String(l.id) === String(productId))
    return line ? 1 : 0
}
</script>

<template>
    <div class="h-screen overflow-hidden bg-cream-100 p-4 sm:p-6">
        <div class="mx-auto flex h-full max-w-7xl gap-6">
            <main class="min-w-0 flex-1 overflow-y-auto space-y-6 pr-2 no-scrollbar">
                <!-- Loading -->
                <div v-if="productStore.loading" class="flex min-h-[300px] items-center justify-center">
                    <span class="loading loading-spinner loading-lg"></span>
                </div>
                <!-- Products -->
                <MenuGrid v-else title="Special Menu for you" :items="products" @add="addToOrder" :cart-quantity="getCartQuantity(productStore.$id)" />

            </main>
            <div class="hidden w-[320px] flex-shrink-0 lg:block">
                <div class="sticky top-0">

                    <OrderPanel table-name="Austin King" :lines="orderLines" :totals="totals" @print="handlePrint"
                        @charge="handleCharge" @remove="handleRemove" />
                </div>
            </div>
        </div>
    </div>
</template>