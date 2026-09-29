<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { Trash, SquarePen, Plus, DollarSign, Rows } from 'lucide-vue-next'
import { useDeliverySettingStore } from '../stores/deliverySetting.store'
import type { DeliverySettingResponse } from '../types/deliverySetting'
import Swal from 'sweetalert2'
const deliverySetting = useDeliverySettingStore()
const deliverySettingResponse = ref<DeliverySettingResponse[]>( [] )

onMounted( async () =>
{
	await deliverySetting.getDeliveySettingStore()
	deliverySettingResponse.value = deliverySetting.item

} )

type SortColumn = keyof DeliverySettingResponse | null

const searchQuery = ref( '' )
const statusFilter = ref<string>( 'all' ) // 'all' | 'active' | 'inactive'
const currentPage = ref( 1 )
const pageSize = ref( 5 )
const sortColumn = ref<SortColumn>( null )
const sortDirection = ref<'asc' | 'desc'>( 'asc' )
const searchInput = ref<HTMLInputElement | null>( null )

const filteredData = computed( () =>
	deliverySettingResponse.value.filter( ( item ) =>
	{
		const matchesSearch =
			searchQuery.value === '' ||
			Object.values( item ).some( ( value ) =>
				String( value ).toLowerCase().includes( searchQuery.value.toLowerCase() )
			)

		const matchesStatus =
			statusFilter.value === 'all' ||
			( statusFilter.value === 'active' && !!item.isActive ) ||
			( statusFilter.value === 'inactive' && !item.isActive )

		return matchesSearch && matchesStatus
	} )
)

const toggleActive = async ( id: string, event: Event ) =>
{
	const checkbox = event.target as HTMLInputElement
	checkbox.disabled = true
	try
	{
		const res = await deliverySetting.updateStatusDeliveryMethodStore( id )
		if ( deliverySettingResponse.value )
		{
			deliverySettingResponse.value = deliverySettingResponse.value.map( c =>
				c.id === id ? { ...c, isActive: !c.isActive } : c
			)
		}
		Swal.fire( {
			toast: true,
			position: "top-end",
			icon: "success",
			title: res?.message,
			timer: 2000,
			showConfirmButton: false,
		} )
	} catch ( error: any )
	{
		console.error( 'Failed to update category status:', error )
		checkbox.checked = !checkbox.checked
	} finally
	{
		checkbox.disabled = false
	}
}

const sortedData = computed( () =>
{
	if ( !sortColumn.value ) return filteredData.value
	const col = sortColumn.value
	return [ ...filteredData.value ].sort( ( a, b ) =>
	{
		const aVal = a[ col ]
		const bVal = b[ col ]
		if ( aVal === bVal ) return 0
		if ( aVal === null || aVal === undefined ) return 1
		if ( bVal === null || bVal === undefined ) return -1
		if ( aVal < bVal ) return sortDirection.value === 'asc' ? -1 : 1
		if ( aVal > bVal ) return sortDirection.value === 'asc' ? 1 : -1
		return 0
	} )
} )

const totalPages = computed( () => Math.max( 1, Math.ceil( sortedData.value.length / pageSize.value ) ) )

const paginatedData = computed( () =>
{
	const start = ( currentPage.value - 1 ) * pageSize.value
	return sortedData.value.slice( start, start + pageSize.value )
} )

watch( [ searchQuery, statusFilter, pageSize ], () =>
{
	currentPage.value = 1
} )

function handleSort ( column: keyof DeliverySettingResponse )
{
	if ( sortColumn.value === column )
	{
		sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
	} else
	{
		sortColumn.value = column
		sortDirection.value = 'asc'
	}
}

function clearSearch ()
{
	searchQuery.value = ''
	searchInput.value?.focus()
}

function goToPage ( page: number )
{
	currentPage.value = Math.min( Math.max( 1, page ), totalPages.value )
}

function formatDate ( value: unknown )
{
	if ( !value ) return ''
	const date = new Date( value as string )
	return Number.isNaN( date.getTime() ) ? String( value ) : date.toLocaleString()
}

const columns: { key: keyof DeliverySettingResponse; label: string }[] = [
	{ key: 'settingKey', label: 'Setting Key' },
	{ key: 'settingValue', label: 'Setting Value' },
	{ key: 'isActive', label: 'Active' },
	{ key: 'createdAt', label: 'Created At' },
	{ key: 'updatedAt', label: 'Updated At' },
	{ key: 'updatedAt', label: 'Action' }
]
</script>

<template>
	<div class="w-full p-4 bg-white">
		<!-- Controls -->
		<div class="flex flex-wrap items-center gap-3 ">
			<!-- Search -->
			<div class="relative flex-1 min-w-[200px]">
				<input ref="searchInput" v-model=" searchQuery " type="text" placeholder="Search..." :class=" [
					'flex h-9 w-full rounded-md border px-3 py-1 pl-9 text-sm',
					searchQuery ? 'pr-9' : '',
				] " />
				<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
						stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<circle cx="11" cy="11" r="8" />
						<path d="m21 21-4.3-4.3" />
					</svg>
				</div>
				<button v-if=" searchQuery " type="button"
					class="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
					@click=" clearSearch ">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
						stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M18 6 6 18" />
						<path d="m6 6 12 12" />
					</svg>
				</button>
			</div>

			<!-- Status Filter -->
			<select v-model=" statusFilter "
				class="h-9 w-[180px] rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none hover:cursor-pointer">
				<option value="all">All Status</option>
				<option value="active">Active</option>
				<option value="inactive">Inactive</option>
			</select>
			<button aria-label="Create Delivery Method" class="btn bg-color rouded hover:bg-color/30 text-white">Create Delivery Method</button>
		</div>

		<!-- Table -->
		<div class="hidden sm:block relative overflow-x-auto shadow mt-4">
			<table class="w-full caption-bottom text-sm">
				<thead>
					<tr class="hover:bg-transparent">
						<th v-for=" col in columns " :key=" col.key "
							class="h-11 px-2 text-left align-middle font-medium whitespace-nowrap">
							<button aria-label="Sort" type="button" class="flex items-center gap-2 hover:text-foreground"
								@click="handleSort( col.key )">
								{{ col.label }}
								<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
									fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
									stroke-linejoin="round" class="opacity-60">
									<path d="m21 16-4 4-4-4" />
									<path d="M17 20V4" />
									<path d="m3 8 4-4 4 4" />
									<path d="M7 4v16" />
								</svg>
							</button>
						</th>

					</tr>
				</thead>
				<tbody>
					<tr v-for=" row in paginatedData " :key=" row.id " class="transition-colors hover:bg-gray-50">
						<td class="p-2 align-middle font-medium whitespace-nowrap">{{ row.settingKey }}</td>
						<td class="p-2 align-middle whitespace-nowrap">
							<span class="inline-flex items-center gap-1">
								{{ row.settingValue }}
								<DollarSign class="h-4 w-4" />
							</span>
						</td>
						<td class="p-2 align-middle whitespace-nowrap">
							<span class="inline-flex items-center rounded-full border px-2 py-0.5 text-xs" :class=" row.isActive
								? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
								: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' ">
								{{ row.isActive ? 'Active' : 'Inactive' }}
							</span>
						</td>
						<td class="p-2 align-middle whitespace-nowrap">{{ formatDate( row.createdAt ) }}</td>
						<td class="p-2 align-middle whitespace-nowrap">{{ formatDate( row.updatedAt ) }}</td>
						<td>
							<div class="flex items-center gap-2 mt-2">
								<button aria-label="Edit" type="button"
									class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer">
									<SquarePen :size=" 13 " />
								</button>
								<button aria-label="Delete" type="button"
									class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer">
									<Trash :size=" 13 " />
								</button>
								<input aria-label="Toggle Active" type="checkbox" :checked=" !row.isActive "
									@change="toggleActive( row.id, $event )" class="toggle toggle-primary" />
							</div>
						</td>
					</tr>
					<tr v-if=" paginatedData.length === 0 ">
						<td colspan="5" class="h-24 p-2 text-center">No results found.</td>
					</tr>
				</tbody>
			</table>
		</div>
		<!-- mobile responsive -->
		<div class="sm:hidden p-1 mt-5">
			<div class="grid grid-cols-2 gap-2">
				<div v-for=" ( item, index ) in paginatedData " :key=" index " class=" bg-white rounded shadow p-2 border
        border-gray-200 text-xs">
					<div class="flex flex-col h-full">
						<div class="space-y-0.5 grow">
							<div class="truncate font-medium first-letter:uppercase">
								{{ item.settingKey }} </div>
							<div class="text-gray-500 first-letter:uppercase">
								{{ item.settingValue }}</div>
							<!-- <div class="text-gray-500">{{ item.description }}</div> -->
							<div class="truncate text-gray-500">
								<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
									:class=" { 'bg-green-100 text-green-800': item.isActive, 'bg-red-100 text-red-800': !item.isActive } ">
									{{ item.isActive ? 'Active' : 'Inactive' }}
								</span>
							</div>
							<div class="text-gray-500">{{ item.createdAt }}</div>
							<div class="text-gray-500">{{ item.updatedAt }}</div>
						</div>
						<div class="flex items-center gap-2 mt-2">
							<button aria-label="Edit" type="button"
								class="bg-warning text-white px-2 py-1.5 rounded text-xs w-full hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer"
								title="កែប្រែ">
								<SquarePen :size=" 13 " />
							</button>
							<button aria-label="Delete" type="button"
								class="bg-red-500 text-white px-2 py-1.5 rounded text-xs w-full hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer"
								title="លុប">
								<Trash :size=" 13 " />
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
		<!-- Pagination -->
		<div class="flex items-center justify-between mt-4 text-sm">
			<div class="text-muted-foreground">
				Showing {{ paginatedData.length ? ( currentPage - 1 ) * pageSize + 1 : 0 }}
				–{{ Math.min( currentPage * pageSize, sortedData.length ) }}
				of {{ sortedData.length }}
			</div>
			<div class="flex items-center gap-2">
				<button aria-label="Previous Page" type="button" class="h-8 rounded-md border px-3 disabled:opacity-50"
					:disabled=" currentPage === 1 " @click="goToPage( currentPage - 1 )">
					Previous
				</button>
				<span>Page {{ currentPage }} of {{ totalPages }}</span>
				<button aria-label="Next Page" type="button" class="h-8 rounded-md border px-3 disabled:opacity-50"
					:disabled=" currentPage === totalPages " @click="goToPage( currentPage + 1 )">
					Next
				</button>
			</div>
		</div>

	</div>
</template>