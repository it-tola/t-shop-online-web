<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { AddToCartResponse } from '@/types/addToCart';
import *as AddToCartService from "../services/addToCartService"
const router = useRouter();
const addToCartData = ref<AddToCartResponse[]>( [] )

onMounted( async () =>
{
	await retrieveAddToCartData()
}
)

const retrieveAddToCartData = async () =>
{
	const data = await AddToCartService.retrievedData();
	console.log( data.data )
	if ( data?.success )
	{
		addToCartData.value = data.data;
	}
}


function increment ( item: AddToCartResponse )
{
	item.quantity += 1
}
function decrement ( item: AddToCartResponse )
{
	if ( item.quantity > 1 ) item.quantity -= 1
}
function removeItem ( id: string )
{
	// items.value = items.value.filter( ( i ) => i.id !== id )
}

const subtotal = computed( () =>
	addToCartData.value.reduce( ( sum, i ) => sum + i.salePrice * i.quantity, 0 )
)
const estimatedShipping = 0
const taxRate = 0.08
const estimatedTax = computed( () => subtotal.value * taxRate )
const total = computed( () => subtotal.value + estimatedShipping + estimatedTax.value )

const promoCode = ref( '' )
const promoApplied = ref( false )
function applyPromo ()
{
	if ( !promoCode.value ) return
	promoApplied.value = true
}

const currency = ( n: number ) =>
	new Intl.NumberFormat( 'en-US', { style: 'currency', currency: 'USD' } ).format( n )

const isCheckingOut = ref( false )
async function proceedToCheckout ()
{
	isCheckingOut.value = true
	await new Promise( ( resolve ) => setTimeout( resolve, 600 ) )
	isCheckingOut.value = false
}

const navigate = ( path: string ): void =>
{
	router.push( path );
}
</script>

<template>
	<div class="bg-base-200">
		<div class="mx-auto max-w-5xl px-6 py-10">
			<h1 class="text-2xl font-bold mb-6">Shopping Bag</h1>
			<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

				<!-- Items list -->
				<div class="lg:col-span-2 space-y-4">
					<div v-if=" addToCartData.length === 0 "
						class="bg-base-100 rounded-xl p-10 text-center text-sm text-neutral-500">
						Your bag is empty.
					</div>

					<div v-for=" item in addToCartData " :key=" item.id "
						class="bg-base-100 rounded-xl p-4 flex gap-4 items-start">
						<!-- <div class="h-20 w-20 rounded-lg bg-neutral-200 shrink-0"></div> -->
						<div class="h-20 w-20 rounded-lg overflow-hidden bg-neutral-200 shrink-0">
							<img :src=" item.thumbnail " :alt=" item.productName " class="w-full h-full object-cover" />
						</div>

						<div class="flex-1 min-w-0">
							<div class="flex items-start justify-between">
								<h3 class="font-semibold text-sm">{{ item.productName }}</h3>
								<button class="btn btn-ghost btn-xs btn-square" aria-label="Remove item"
									@click="removeItem( item.id )">
									<svg class="h-4 w-4 text-neutral-400" fill="none" viewBox="0 0 24 24"
										stroke="currentColor" stroke-width="1.8">
										<path stroke-linecap="round" stroke-linejoin="round"
											d="M6 7h12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-7 0 .6 12.4A2 2 0 0 0 9.6 21h4.8a2 2 0 0 0 2-1.6L17 7" />
									</svg>
								</button>
							</div>

							<!-- <p class="text-xs text-neutral-500 mt-1">
								<span v-if=" item.size ">Size: {{ item.size }} | </span>Color: {{ item.color }}
							</p> -->

							<div class="flex items-end justify-between mt-4">
								<div class="join">
									<button class="btn btn-xs join-item" @click="decrement( item )"
										aria-label="Decrease quantity">-</button>
									<span class="btn btn-xs join-item btn-disabled w-8 pointer-events-none">{{
										item.quantity }}</span>
									<button class="btn btn-xs join-item" @click="increment( item )"
										aria-label="Increase quantity">+</button>
								</div>

								<div class="text-right">
									<p v-if=" item.salePrice " class="text-xs text-neutral-400 line-through">
										{{ currency( item.salePrice ) }}
									</p>
									<p class="text-sm font-semibold text-primary">{{ currency( item.salePrice ) }}</p>
								</div>
							</div>
						</div>
					</div>

					<a href="#" class="link link-primary text-sm inline-flex items-center gap-1">
						<span>‹</span> Continue shopping
					</a>
				</div>

				<!-- Order summary -->
				<aside class="bg-base-100 rounded-xl p-5 h-fit">
					<h2 class="font-semibold mb-4">Order summary</h2>

					<div class="text-sm space-y-2">
						<div class="flex justify-between">
							<span class="text-neutral-500">Subtotal</span>
							<span>{{ currency( subtotal ) }}</span>
						</div>
						<div class="flex justify-between">
							<span class="text-neutral-500">Estimated shipping</span>
							<span>{{ estimatedShipping === 0 ? 'Free' : currency( estimatedShipping ) }}</span>
						</div>
						<div class="flex justify-between">
							<span class="text-neutral-500">Estimated tax</span>
							<span>{{ currency( estimatedTax ) }}</span>
						</div>
					</div>

					<div class="divider my-3"></div>

					<div class="flex justify-between font-semibold mb-4">
						<span>Total</span>
						<span class="text-primary">{{ currency( total ) }}</span>
					</div>

					<label class="text-xs text-neutral-500 mb-1 block">Promo code</label>
					<div class="join w-full mb-4">
						<input v-model=" promoCode " type="text" placeholder="Enter code"
							class="input input-sm input-bordered join-item flex-1" />
						<button class="btn btn-sm join-item" @click=" applyPromo ">Apply</button>
					</div>
					<p v-if=" promoApplied " class="text-xs text-success -mt-3 mb-3">Promo code applied</p>

					<button class="btn btn-primary w-full" :class=" { loading: isCheckingOut } "
						:disabled=" addToCartData?.length === 0 " @click="navigate( '/checkout' )">
						{{ isCheckingOut ? '' : 'Proceed to checkout →' }}
					</button>

					<!-- <p class="text-xs text-center text-neutral-500 mt-3 mb-2">Secure checkout with</p>
					<div class="flex justify-center gap-3 text-neutral-400">
						<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
							<rect x="2" y="5" width="20" height="14" rx="2" />
							<path d="M2 10h20" />
						</svg>
						<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
							<path d="M12 3 4 7v5c0 5 4 8 8 9 4-1 8-4 8-9V7l-8-4Z" />
						</svg>
						<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
							<circle cx="12" cy="12" r="9" />
							<path d="M9 12h6M12 9v6" />
						</svg>
					</div> -->
				</aside>
			</div>
		</div>
	</div>
</template>