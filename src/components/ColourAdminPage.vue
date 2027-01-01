<template>
	<div class="p-2 animate-fade-in animation-delay-1700">

		<!-- Header -->
		<div class="mb-6 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
			<h1 class="font-semibold text-xl text-base-content">All Colours</h1>
			<button type="button"
				class="btn bg-brand-green text-white btn-sm gap-2 hover:bg-brand-green/90 cursor-pointer"
				aria-label="Add colour" @click="toggleForm">
				<Plus :size="16" aria-hidden="true" /> Add Colour
			</button>
		</div>

		<!-- Analysis Stat Cards -->
		<AnalysisStatCards :items="analysisStats" class="mb-6" />

		<div class="border border-base-200 bg-white">

			<!-- Form -->
			<div class="card-body p-6" :class="{ hidden: !isActiveForm }">
				<div class="flex items-center gap-2 mb-6 pb-4 border-b border-base-200">
					<div class="w-8 h-8 rounded-md bg-brand-green/10 text-green-500 flex items-center justify-center">
						<Info aria-hidden="true" :size="16" />
					</div>
					<div>
						<p class="text-sm font-medium text-base-content">
							{{ isEditing ? 'Edit colour' : 'Colour information' }}
						</p>
						<p class="text-xs text-base-content/50">Fill in all required fields</p>
					</div>
				</div>

				<form @submit.prevent="handleSubmit" novalidate>
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5">

						<!-- Name -->
						<div class="form-control">
							<label class="label pb-1">
								<span class="label-text text-sm font-medium">Colour name
									<span class="text-error">*</span></span>
							</label>
							<input aria-label="Colour name" v-model="form.name" type="text"
								placeholder="e.g. Midnight Blue"
								class="input input-bordered input-sm focus:input-success w-full rounded-2xl"
								:class="{ 'input-error': errors.name }" />
							<label v-if="errors.name" class="label pt-1">
								<span class="label-text-alt text-error">{{ errors.name }}</span>
							</label>
						</div>
					</div>

					<!-- Actions -->
					<div class="flex justify-end gap-2 mt-8 pt-4 border-t border-base-200">
						<button type="button" aria-label="Cancel" class="btn btn-ghost btn-sm text-base-content/60"
							@click="cancelForm">
							Cancel
						</button>
						<button type="submit" aria-label="Save colour" :disabled="isSaving"
							class="btn bg-brand-green text-white btn-sm gap-2 hover:bg-brand-green/90 cursor-pointer">
							<span v-if="isSaving" class="loading loading-spinner loading-xs"></span>
							<CloudUpload v-else :size="14" aria-hidden="true" />
							{{ isEditing ? 'Update Colour' : 'Save Colour' }}
						</button>
					</div>
				</form>
			</div>

			<!-- Desktop table -->
			<div class="hidden sm:block overflow-x-auto">
				<table class="table">
					<thead>
						<tr>
							<th>No</th>
							<th>Colour</th>
							<th>Status</th>
							<th>Created At</th>
							<th>Updated At</th>
							<th>Action</th>
						</tr>
					</thead>
					<tbody>
						<SkealatonTable v-if="isLoading" :rows="5" />
						<tr v-else-if="colourList.length === 0">
							<td colspan="6" class="text-center py-8 text-base-content/50">
								No data available
							</td>
						</tr>
						<template v-else>
							<tr v-for="(colour, index) in colourList" :key="colour.id">
								<td>{{ index + 1 }}</td>
								<td>{{ colour.name }}</td>
								<td>
									<span
										class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
										:class="colour.isActive ? 'bg-green-200 text-slate-800' : 'bg-red-100 text-red-800'">
										{{ colour.isActive ? 'Active' : 'Inactive' }}
									</span>
								</td>
								<td>{{ colour.createdAt }}</td>
								<td>{{ colour.updatedAt }}</td>
								<td class="whitespace-nowrap">
									<div class="flex items-center gap-2">
										<button type="button" aria-label="Edit" title="កែប្រែ"
											@click="startEdit(colour)"
											class="bg-warning text-white w-8 h-8 shrink-0 rounded hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer">
											<SquarePen :size="14" aria-hidden="true" />
										</button>
										<button type="button" aria-label="Delete" title="លុប"
											@click="handleDelete(colour)"
											class="bg-red-500 text-white w-8 h-8 shrink-0 rounded hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer">
											<Trash :size="14" aria-hidden="true" />
										</button>
										<input aria-label="Toggle active" type="checkbox"
											class="toggle toggle-primary toggle-sm shrink-0" :checked="colour.isActive"
											@change="handleToggle(colour)" />
									</div>
								</td>
							</tr>
						</template>
					</tbody>
				</table>
			</div>

			<!-- Mobile cards -->
			<div class="sm:hidden p-1 mt-5">
				<div v-if="isLoading" class="text-center py-8 text-xs text-base-content/50">
					<span class="loading loading-spinner loading-sm"></span>
				</div>
				<div v-else-if="colourList.length === 0" class="text-center py-8 text-xs text-base-content/50">
					No data available
				</div>
				<div v-else class="grid grid-cols-2 gap-2">
					<div v-for="item in colourList" :key="item.id"
						class="bg-white rounded p-2 border border-gray-200 text-xs">
						<div class="flex flex-col h-full">
							<div class="space-y-0.5 grow">
								<div class="truncate font-medium first-letter:uppercase">{{ item.name }}</div>
								<div class="truncate text-gray-500">
									<span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-base"
										:class="item.isActive ? 'bg-green-200 text-slate-500' : 'bg-red-100 text-red-800'">
										{{ item.isActive ? 'Active' : 'Inactive' }}
									</span>
								</div>
								<div class="text-gray-500">{{ item.createdAt }}</div>
								<div class="text-gray-500">{{ item.updatedAt }}</div>
							</div>
							<div class="flex items-center gap-2 mt-2">
								<button type="button" aria-label="Edit" title="កែប្រែ" @click="startEdit(item)"
									class="bg-warning text-white h-7 flex-1 min-w-0 rounded hover:bg-warning/80 transition-colors flex items-center justify-center cursor-pointer">
									<SquarePen :size="13" aria-hidden="true" />
								</button>
								<button type="button" aria-label="Delete" title="លុប" @click="handleDelete(item)"
									class="bg-red-500 text-white h-7 flex-1 min-w-0 rounded hover:bg-red-600 transition-colors flex items-center justify-center cursor-pointer">
									<Trash :size="13" aria-hidden="true" />
								</button>
								<input type="checkbox" aria-label="Toggle active"
									class="toggle toggle-primary toggle-xs shrink-0" :checked="item.isActive"
									@change="handleToggle(item)" />
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { Plus, CloudUpload, SquarePen, Trash, Info, Palette, CircleCheck, Ban, CalendarPlus } from 'lucide-vue-next'
import Swal from 'sweetalert2'
import { useColourStore } from '../stores/colour.store.ts'
import type { ColourRequest, ColourResponse } from '../types/colours.ts'
import type { AnalysisStatItem } from '../types/ui'
import SkealatonTable from '../utils/SkealatonTable.vue'
import AnalysisStatCards from './AnalysisStatCards.vue'

type ColourItem = ColourResponse
type FormErrors = Record<keyof ColourRequest, string>

const colourStore = useColourStore()
const { colourResponse } = storeToRefs(colourStore)
const colourList = computed<ColourItem[]>(() => colourResponse.value)

const analysisStats = computed<AnalysisStatItem[]>(() => {
	const list = colourList.value ?? []
	const now = new Date()
	const active = list.filter((c) => c.isActive).length
	const inactive = list.length - active
	const thisMonth = list.filter((c) => {
		const d = new Date(c.createdAt)
		return !Number.isNaN(d.getTime()) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
	}).length
	return [
		{ id: 'total', label: 'Colours', value: list.length, subtitle: 'Recorded colours', icon: Palette, tone: 'primary' },
		{ id: 'active', label: 'Active', value: active, subtitle: 'Available options', subtitleTone: 'success', icon: CircleCheck, tone: 'success' },
		{ id: 'inactive', label: 'Inactive', value: inactive, subtitle: 'Disabled colours', icon: Ban, tone: 'warning' },
		{ id: 'recent', label: 'This month', value: thisMonth, subtitle: 'Recently added', icon: CalendarPlus, tone: 'info' },
	]
})

const isActiveForm = ref(false)
const isLoading = ref(false)
const isSaving = ref(false)
const editingId = ref<ColourItem['id'] | null>(null)
const isEditing = computed(() => editingId.value !== null)

const emptyForm = (): ColourRequest => ({ name: '' })
const emptyErrors = (): FormErrors => ({ name: '' })

const form = reactive<ColourRequest>(emptyForm())
const errors = reactive<FormErrors>(emptyErrors())

const toast = Swal.mixin({
	toast: true,
	position: 'top-end',
	showConfirmButton: false,
	timer: 3000,
	timerProgressBar: true,
	didOpen: (t) => {
		t.onmouseenter = Swal.stopTimer
		t.onmouseleave = Swal.resumeTimer
	},
})

function toggleForm() {
	if (isActiveForm.value) {
		cancelForm()
	} else {
		isActiveForm.value = true
	}
}

function resetForm() {
	Object.assign(form, emptyForm())
	Object.assign(errors, emptyErrors())
	editingId.value = null
}

function cancelForm() {
	resetForm()
	isActiveForm.value = false
}

function validate(): boolean {
	errors.name = form.name.trim() ? '' : 'Name is required.'
	return !errors.name
}

async function loadColours() {
	isLoading.value = true
	try {
		await colourStore.getColourStore()
	} catch (error) {
		console.error(error)
	} finally {
		isLoading.value = false
	}
}

function startEdit(colour: ColourItem) {
	editingId.value = colour.id
	Object.assign(form, { name: colour.name })
	Object.assign(errors, emptyErrors())
	isActiveForm.value = true
	window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function handleSubmit() {
	if (!validate() || isSaving.value) return
	isSaving.value = true
	try {
		const res = isEditing.value
			? await colourStore.updateColour(editingId.value as ColourItem['id'], { ...form })
			: await colourStore.createColour({ ...form })
		toast.fire({ icon: 'success', title: res?.message ?? 'Saved' })
		await loadColours()
		cancelForm()
	} catch (error: any) {
		toast.fire({ icon: 'error', title: error?.message ?? 'Something went wrong' })
	} finally {
		isSaving.value = false
	}
}

async function handleDelete(colour: ColourItem) {
	const result = await Swal.fire({
		title: `Delete "${colour.name}"?`,
		text: 'This action cannot be undone.',
		icon: 'warning',
		showCancelButton: true,
		confirmButtonColor: '#ef4444',
		confirmButtonText: 'Delete',
	})
	if (!result.isConfirmed) return

	try {
		const res = await colourStore.deleteColour(colour.id)
		toast.fire({ icon: 'success', title: res?.message ?? 'Deleted' })
		if (editingId.value === colour.id) cancelForm()
		await loadColours()
	} catch (error: any) {
		toast.fire({ icon: 'error', title: error?.message ?? 'Could not delete' })
	}
}

async function handleToggle(colour: ColourItem) {
	try {
		const res = await colourStore.toggleColour(colour.id)
		toast.fire({ icon: 'success', title: res?.message ?? 'Status updated' })
		await loadColours()
	} catch (error: any) {
		toast.fire({ icon: 'error', title: error?.message ?? 'Could not update status' })
		await loadColours() // re-sync the checkbox with the server state
	}
}

onMounted(loadColours)
</script>