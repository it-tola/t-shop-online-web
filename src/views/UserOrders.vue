<template>
	<div class="w-full pb-16 md:pb-0">
		<header class="relative h-[200px] w-full overflow-hidden bg-[#eef1f6] md:rounded-b-3xl shrink-0">
			<img src="https://imgs.search.brave.com/LjDWQTW31LQPkrCZlMXQzgz5-E1G-IZUxv1cGUnujrg/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/aW1nYWNhZGVteS5j/b20vc2l0ZXMvZGVm/YXVsdC9maWxlcy9p/bWctYWNhZGVteS1h/Y2FkZW1pY3MtdHJh/bnNpdGlvbi5qcGc"
				alt="" class="absolute inset-0 h-full w-full object-cover opacity-90" @error=" onMapError " />
			<div v-if=" mapFailed " class="absolute inset-0 bg-linear-to-br from-[#eef1f6] to-[#e3e8f0]" />

			<div class="absolute top-0 inset-x-0 flex items-center justify-between px-4 pt-4 pb-2 z-20 md:px-6 md:pt-6">
				<button @click="navigate( '/order' )"
					class="h-9 w-9 md:h-10 md:w-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:shadow-md active:scale-95 transition"
					aria-label="Go back">
					<ChevronLeft class="h-5 w-5 text-slate-700" />
				</button>
				<h1 class="text-[15px] md:text	-base font-bold tracking-wide text-green-700">
					ORDER #{{ order.id }}
				</h1>
				<button
					class="h-9 w-9 md:h-10 md:w-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:shadow-md active:scale-95 transition"
					aria-label="Help">
					<HelpCircle class="h-5 w-5 text-slate-700" />
				</button>
			</div>

			<div class="absolute bottom-3 inset-x-4 z-20 md:inset-x-6">
				<div class="bg-white/95 backdrop-blur rounded-2xl shadow-lg px-3 py-2.5 flex items-center gap-3">
					<img :src=" order.courier.avatar " :alt=" order.courier.name "
						class="h-10 w-10 rounded-full object-cover shrink-0" />
					<div class="flex-1 min-w-0">
						<p class="text-[10px] text-slate-500 leading-tight">Your Courier</p>
						<p class="text-[14px] font-semibold text-green-700 truncate leading-tight">
							{{ order.courier.name }}
						</p>
					</div>
					<button
						class="h-9 w-9 rounded-full border border-slate-200 flex items-center justify-center shrink-0 hover:bg-slate-50 active:scale-95 transition"
						aria-label="Call courier">
						<Phone class="h-4 w-4 text-green-600" />
					</button>
					<button @click="navigate( '/chart' )"
						class="h-9 w-9 rounded-full bg-green-600 flex items-center justify-center shrink-0 hover:bg-green-700 active:scale-95 transition"
						aria-label="Message courier">
						<MessageSquare class="h-4 w-4 text-white" />
					</button>
				</div>
			</div>
		</header>

		<div class="px-5 pt-5 md:px-8 md:grid md:grid-cols-[1.1fr_1fr] md:gap-8">
			<div>
				<span
					class="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-semibold px-3 py-1">
					<Truck class="h-3.5 w-3.5" />
					IN TRANSIT
				</span>

				<h2 class="mt-3 text-[26px] md:text-3xl font-bold text-slate-900 tracking-tight">
					{{ order.statusTitle }}
				</h2>
				<p class="mt-1.5 text-[14px] text-slate-500 leading-relaxed md:max-w-sm">
					{{ order.statusDescription }}
				</p>

				<!-- Timeline -->
				<ol class="mt-6">
					<li v-for=" ( step, i ) in order.timeline " :key=" step.label "
						class="relative pl-9 pb-6 last:pb-0">
						<span v-if=" i < order.timeline.length - 1 " class="absolute left-[11px] top-6 w-px h-full"
							:class=" step.done ? 'bg-green-600' : 'bg-slate-200' " />
						<span
							class="absolute left-0 top-0.5 h-[22px] w-[22px] rounded-full flex items-center justify-center"
							:class=" step.done ? 'bg-green-600' : 'bg-slate-200' ">
							<Check v-if=" step.done " class="h-3 w-3 text-white" />
							<span v-else class="h-2 w-2 rounded-full bg-white" />
						</span>

						<p class="text-[15px] font-semibold leading-tight"
							:class=" step.done ? 'text-green-600' : 'text-slate-400' ">
							{{ step.label }}
						</p>
						<p class="text-[13px] leading-snug mt-0.5"
							:class=" step.done ? 'text-slate-600' : 'text-slate-400' ">
							{{ step.description }}
						</p>
						<p v-if=" step.timestamp " class="text-[13px] font-medium mt-1"
							:class=" step.active ? 'text-green-600' : 'text-slate-400' ">
							{{ step.timestamp }}
						</p>
					</li>
				</ol>
			</div>

			<div class="mt-2 md:mt-0">
				<button
					class="w-full bg-white rounded-2xl shadow-sm px-3.5 py-3 flex items-center gap-3.5 text-left hover:shadow-md active:scale-[0.99] transition">
					<img :src=" order.parcel.image " :alt=" order.parcel.name "
						class="h-14 w-14 rounded-lg object-cover shrink-0 bg-slate-100" />
					<div class="flex-1 min-w-0">
						<p class="text-[11px] font-semibold tracking-wide text-indigo-600">PARCEL CONTENT</p>
						<p class="text-[14px] font-semibold text-slate-900 leading-tight mt-0.5">
							{{ order.parcel.name }}
						</p>
						<p class="text-[13px] text-slate-500 leading-tight">{{ order.parcel.detail }}</p>
					</div>
					<ChevronRight class="h-4 w-4 text-slate-400 shrink-0" />
				</button>

				<!-- Small detail cards grid: this is the "a lot of small cards" section -->
				<div class="mt-3 grid grid-cols-2 gap-3">
					<div v-for=" detail in order.details " :key=" detail.label "
						class="bg-white rounded-2xl shadow-sm px-3.5 py-3 hover:shadow-md transition">
						<span class="h-8 w-8 rounded-lg bg-green-50 flex items-center justify-center">
							<component :is=" detail.icon " class="h-4 w-4 text-green-600" />
						</span>
						<p class="text-[12px] text-slate-500 mt-2 leading-tight">{{ detail.label }}</p>
						<p class="text-[13.5px] font-semibold text-slate-900 mt-0.5 leading-tight truncate">
							{{ detail.value }}
						</p>
					</div>
				</div>
			</div>
		</div>
		<!-- </div> -->

		<!-- ===================== Bottom nav (mobile only) ===================== -->
		<nav
			class="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-white border-t border-slate-100 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
			<ul class="flex items-stretch justify-between">
				<li v-for=" tab in tabs " :key=" tab.name " class="flex-1">
					<button class="w-full flex flex-col items-center gap-1 py-1.5 text-[11px] transition"
						:class=" tab.active ? 'text-green-600' : 'text-slate-400' ">
						<component :is=" tab.icon " class="h-5 w-5" />
						{{ tab.name }}
					</button>
				</li>
			</ul>
		</nav>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import
{
	ChevronLeft,
	HelpCircle,
	Phone,
	MessageSquare,
	Check,
	ChevronRight,
	Package,
	ShieldCheck,
	Clock,
	Hash,
	CreditCard,
	MapPin,
	Home,
	LayoutGrid,
	ShoppingCart,
	FileText,
	User,
	Truck,
} from 'lucide-vue-next'
import { useRouter } from 'vue-router'

const router = useRouter();

const navigate = ( path: string ) =>
{
	router.push( path );
}

interface TimelineStep
{
	label: string
	description: string
	timestamp?: string
	done: boolean
	active?: boolean
}

interface DetailCard
{
	label: string
	value: string
	icon: unknown
}

interface Order
{
	id: string
	etaWindow: string
	statusTitle: string
	statusDescription: string
	courier: {
		name: string
		avatar: string
	}
	timeline: TimelineStep[]
	parcel: {
		name: string
		detail: string
		image: string
	}
	details: DetailCard[]
}

const order = ref<Order>( {
	id: '8842',
	etaWindow: '2:45 PM - 4:15 PM',
	statusTitle: 'Out for Delivery',
	statusDescription:
		'Your LUXE parcel is just a few blocks away. Get ready for your premium experience.',
	courier: {
		name: 'Julian Vance',
		avatar: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=200&h=200&fit=crop&crop=faces',
	},
	timeline: [
		{
			label: 'Delivered',
			description: 'Package signed and received',
			done: false,
		},
		{
			label: 'Out for Delivery',
			description: 'Courier is on the way to your location',
			timestamp: '1:52 PM',
			done: true,
			active: true,
		},
		{
			label: 'Shipped',
			description: 'Left the fulfillment center',
			timestamp: '08:15 AM',
			done: true,
		},
		{
			label: 'Order Confirmed',
			description: "We've received your order",
			timestamp: 'Yesterday, 10:30 PM',
			done: true,
		},
	],
	parcel: {
		name: "L'Essence de Luxe",
		detail: 'Limited Edition EDP 100ml',
		image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=200&h=200&fit=crop',
	},
	details: [
		{ label: 'Estimated Arrival', value: '2:45 – 4:15 PM', icon: Clock },
		{ label: 'Weight', value: '1.2 kg', icon: Package },
		{ label: 'Security', value: 'Insured', icon: ShieldCheck },
		{ label: 'Tracking No.', value: 'LX-88420931', icon: Hash },
		{ label: 'Payment', value: 'Visa •••• 4471', icon: CreditCard },
		{ label: 'Delivery To', value: '221B Baker Street', icon: MapPin },
	],
} )

const mapFailed = ref( false )
function onMapError ()
{
	mapFailed.value = true
}

const tabs = [
	{ name: 'Home', icon: Home, active: false },
	{ name: 'Categories', icon: LayoutGrid, active: false },
	{ name: 'Cart', icon: ShoppingCart, active: false },
	{ name: 'Orders', icon: FileText, active: true },
	{ name: 'Account', icon: User, active: false },
]
</script>