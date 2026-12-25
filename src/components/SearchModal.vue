<script setup lang="ts">
import { ref } from 'vue'
import { Search } from 'lucide-vue-next'
import type { SearchModalProps } from '../types/props'

withDefaults(defineProps<SearchModalProps>(), {
	placeholder: 'Search...',
	ariaLabel: 'Search',
})

const emit = defineEmits<{
	(e: 'update:modelValue', value: string): void
	(e: 'input'): void
	(e: 'submit'): void
}>()

const dialogRef = ref<HTMLDialogElement | null>(null)

function open() {
	dialogRef.value?.showModal()
}

function close() {
	dialogRef.value?.close()
}

function onInput(event: Event) {
	const target = event.target as HTMLInputElement
	emit('update:modelValue', target.value)
	emit('input')
}

defineExpose({ open, close })
</script>

<template>
	<dialog ref="dialogRef" class="modal modal-top sm:modal-middle">
		<div class="modal-box w-full md:w-2xl relative bg-white">
			<form @submit.prevent="emit('submit')">
				<div class="relative w-full">
					<Search
						aria-hidden="true"
						class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
					/>
					<input
						:aria-label="ariaLabel"
						:value="modelValue"
						type="search"
						enterkeyhint="search"
						:placeholder="placeholder"
						class="w-full pl-10 pr-16 py-2 text-sm rounded-lg focus:outline-none border-b border-gray-500 text-slate-800 bg-transparent"
						@input="onInput"
					/>
					<button
						type="submit"
						aria-label="Search"
						class="btn btn-sm btn-circle btn-ghost absolute right-10 top-1/2 -translate-y-1/2"
					>
						<Search class="w-4 h-4" aria-hidden="true" />
					</button>
					<button
						type="button"
						aria-label="Close"
						class="btn btn-sm btn-circle btn-ghost absolute right-0 top-1/2 -translate-y-1/2"
						@click="close"
					>
						✕
					</button>
				</div>
			</form>
		</div>
	</dialog>
</template>
