<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Clock, Mail, MapPin, Phone, Send, CheckCircle2 } from 'lucide-vue-next'
import type { ContactFormState } from '../types/ui'

const form = reactive<ContactFormState>({
	name: '',
	email: '',
	subject: '',
	message: '',
})

const submitted = ref(false)
const formError = ref('')

const contactCards = [
	{
		id: 'email',
		icon: Mail,
		label: 'Email',
		value: 'namtola.kh@gmail.com',
		note: 'We reply within 24 hours',
		href: 'mailto:namtola.kh@gmail.com',
	},
	{
		id: 'phone',
		icon: Phone,
		label: 'Phone',
		value: '+855 88 7991 349',
		note: 'Mon–Fri from 9am to 6pm',
		href: 'tel:+855887991349',
	},
	{
		id: 'showroom',
		icon: MapPin,
		label: 'Showroom',
		value: 'Phnom Penh, Cambodia',
		note: 'Open for appointments',
		href: '',
	},
]

function handleSubmit() {
	formError.value = ''
	if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
		formError.value = 'Please fill in all required fields.'
		return
	}
	submitted.value = true
}

function resetForm() {
	form.name = ''
	form.email = ''
	form.subject = ''
	form.message = ''
	formError.value = ''
	submitted.value = false
}
</script>

<template>
	<section class="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
		<!-- Header -->
		<header class="pb-8 border-b border-slate-200/80">
			<p class="text-xs font-bold uppercase tracking-[0.16em] text-brand-green">
				Contact
			</p>
			<h1 class="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
				We’re here to help.
			</h1>
			<p class="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-slate-500">
				Have questions about products, delivery timelines, or orders? Send us a message and our team
				will get back to you.
			</p>
		</header>

		<!-- Two-Column Contact Layout -->
		<div class="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
			<!-- Left Column: Info Cards -->
			<div class="lg:col-span-5 space-y-4">
				<component :is="card.href ? 'a' : 'div'" v-for="card in contactCards" :key="card.id"
					:href="card.href || undefined"
					class="flex items-start gap-4 rounded-md border border-slate-200/80 bg-white p-5 transition-colors hover:border-green-300">
					<span
						class="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-green-50 text-brand-green">
						<component :is="card.icon" :size="18" aria-hidden="true" />
					</span>
					<div class="min-w-0">
						<p class="text-xs font-medium text-slate-500">{{ card.label }}</p>
						<p class="mt-0.5 text-sm font-bold text-slate-900 break-all">{{ card.value }}</p>
						<p class="mt-0.5 text-xs text-slate-500">{{ card.note }}</p>
					</div>
				</component>

				<!-- Customer Care Hours -->
				<div class="rounded-md border border-slate-200/80 bg-slate-50/70 p-5 space-y-2">
					<div class="flex items-center gap-2 text-sm font-bold text-slate-900">
						<Clock :size="16" class="text-brand-green shrink-0" aria-hidden="true" />
						<span>Customer Care Hours</span>
					</div>
					<div class="space-y-1 text-xs leading-relaxed text-slate-600">
						<p>Monday – Friday: 6:00 AM – 6:00 PM (ICT)</p>
						<p>Saturday – Sunday: Order support via Telegram or hotline.</p>
					</div>
				</div>
			</div>

			<!-- Right Column: Message Form Card -->
			<div class="lg:col-span-7 rounded-md border border-slate-200/80 bg-white p-6 sm:p-8">
				<h2 class="text-lg font-bold text-slate-900">Send a message</h2>
				<p class="mt-1 text-xs sm:text-sm text-slate-500">
					Fill out the form below and we will reply to your email.
				</p>

				<!-- Success Feedback -->
				<div v-if="submitted" role="status"
					class="mt-6 rounded-md border border-green-200 bg-green-50 p-6 text-center space-y-3">
					<CheckCircle2 :size="32" class="mx-auto text-brand-green" aria-hidden="true" />
					<div>
						<h3 class="text-base font-bold text-slate-900">Message received</h3>
						<p class="mt-1 text-sm text-slate-600">
							Thank you, {{ form.name }}. Our team will reply to {{ form.email }} within 24 hours.
						</p>
					</div>
					<button type="button" @click="resetForm" aria-label="send-other-message"
						class="inline-flex items-center justify-center rounded-xl border border-green-500 bg-white px-4 py-2 text-xs font-semibold text-brand-green hover:bg-green-50 transition-colors cursor-pointer">
						Send another message
					</button>
				</div>

				<!-- Contact Form -->
				<form v-else class="mt-6 space-y-5" @submit.prevent="handleSubmit">
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<label class="block text-xs font-semibold text-slate-800">
							Your Name *
							<input v-model="form.name" type="text" required placeholder="e.g. Nam Tola"
								class="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-green-100" />
						</label>

						<label class="block text-xs font-semibold text-slate-800">
							Email Address *
							<input v-model="form.email" type="email" required placeholder="you@domain.com"
								class="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-green-100" />
						</label>
					</div>

					<label class="block text-xs font-semibold text-slate-800">
						Subject *
						<input v-model="form.subject" type="text" required
							placeholder="Order inquiry or product question"
							class="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-green-100" />
					</label>

					<label class="block text-xs font-semibold text-slate-800">
						Message *
						<textarea v-model="form.message" rows="5" required
							placeholder="Write your question or request here..."
							class="mt-1.5 w-full resize-y rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-green-100" />
					</label>

					<p v-if="formError" role="alert" class="text-xs font-medium text-rose-600">
						{{ formError }}
					</p>

					<button type="submit"
						class="inline-flex items-center gap-2 rounded-md bg-green-500 hover:bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer">
						<span>Send Message</span>
						<Send :size="15" aria-hidden="true" />
					</button>
				</form>
			</div>
		</div>
	</section>
</template>
