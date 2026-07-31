<template>
	<div class="w-full h-full flex flex-col overflow-hidden bg-slate-50/40 relative">
		<!-- Sticky Map/Courier Header Panel Deck -->
		<header class="relative h-[190px] w-full overflow-hidden bg-[#eef1f6] shrink-0 border-b border-slate-100">
			<img src="https://imgs.search.brave.com/LjDWQTW31LQPkrCZlMXQzgz5-E1G-IZUxv1cGUnujrg/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/aW1nYWNhZGVteS5j/b20vc2l0ZXMvZGVm/YXVsdC9maWxlcy9p/bWctYWNhZGVteS1h/Y2FkZW1pY3MtdHJh/bnNpdGlvbi5qcGc"
				alt="" class="absolute inset-0 h-full w-full object-cover opacity-90" @error=" onMapError " />
			<div v-if=" mapFailed " class="absolute inset-0 bg-gradient-to-br from-[#eef1f6] to-[#e3e8f0]" />

			<!-- Action controls row layout -->
			<div class="absolute top-0 inset-x-0 flex items-center justify-between px-4 pt-4 pb-2 z-20">
				<button @click="navigate( '/inventory' )"
					class="h-9 w-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:shadow-md active:scale-95 transition"
					aria-label="Go back">
					<ChevronLeft class="h-5 w-5 text-slate-700" />
				</button>
				<h1
					class="text-xs font-bold tracking-wider text-green-700 bg-white/80 px-2.5 py-1 rounded-full shadow-xs">
					ORDER #{{ order.id }}
				</h1>
				<button
					class="h-9 w-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:shadow-md transition">
					<HelpCircle class="h-5 w-5 text-slate-700" />
				</button>
			</div>

			<!-- Floating Profile Bar Container Block -->
			<div class="absolute bottom-3 inset-x-4 z-20">
				<div class="bg-white/95 backdrop-blur rounded-xl shadow-md px-3 py-2 flex items-center gap-3">
					<img :src=" order.courier.avatar " :alt=" order.courier.name "
						class="h-9 w-9 rounded-full object-cover shrink-0 ring-2 ring-white" />
					<div class="flex-1 min-w-0">
						<p class="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Courier Assigned</p>
						<p class="text-xs font-bold text-green-700 truncate leading-tight">{{ order.courier.name }}</p>
					</div>
					<button
						class="h-8 w-8 rounded-full border border-slate-100 flex items-center justify-center shrink-0 hover:bg-slate-50 transition">
						<Phone class="h-3.5 w-3.5 text-green-600" />
					</button>
					<button @click="navigate( '/chart' )"
						class="h-8 w-8 rounded-full bg-green-600 flex items-center justify-center shrink-0 hover:bg-green-700 transition">
						<MessageSquare class="h-3.5 w-3.5 text-white" />
					</button>
				</div>
			</div>
		</header>

		<!-- Interactive Scroll Workspace Content Blocks Grid Layout -->
		<div
			class="flex-1 overflow-y-auto px-4 pt-5 pb-28 space-y-5 md:grid md:grid-cols-[1.1fr_1fr] md:gap-8 md:space-y-0 md:px-8">
			<div>
				<span
					class="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-1 uppercase tracking-wider">
					<Truck class="h-3 w-3" /> In Transit
				</span>

				<h2 class="mt-2 text-xl font-bold text-slate-900 tracking-tight">{{ order.statusTitle }}</h2>
				<p class="mt-1 text-xs text-slate-400 leading-relaxed md:max-w-sm">{{ order.statusDescription }}</p>

				<!-- Logistics Timeline Trace Block -->
				<ol class="mt-5">
					<li v-for=" ( step, i ) in order.timeline " :key=" step.label "
						class="relative pl-7 pb-5 last:pb-0">
						<span v-if=" i < order.timeline.length - 1 "
							class="absolute left-[9px] top-5 w-px h-full bg-slate-200"
							:class=" { 'bg-green-600': step.done } " />
						<span
							class="absolute left-0 top-0.5 h-[18px] w-[18px] rounded-full flex items-center justify-center border-2 border-white shadow-xs"
							:class=" step.done ? 'bg-green-600' : 'bg-slate-200' ">
							<Check v-if=" step.done " class="h-2.5 w-2.5 text-white" />
							<span v-else class="h-1.5 w-1.5 rounded-full bg-white" />
						</span>

						<p class="text-sm font-bold leading-tight"
							:class=" step.done ? 'text-green-600' : 'text-slate-400' ">{{ step.label }}</p>
						<p class="text-xs leading-snug mt-0.5"
							:class=" step.done ? 'text-slate-500' : 'text-slate-400' ">{{ step.description }}</p>
						<p v-if=" step.timestamp " class="text-[10px] font-mono mt-0.5 font-semibold text-slate-400"
							:class=" { 'text-green-600': step.active } ">{{ step.timestamp }}</p>
					</li>
				</ol>
			</div>

			<!-- Package Details Grid Container Frame Block -->
			<div class="space-y-3">
				<button
					class="w-full bg-white rounded-xl border border-slate-100 shadow-xs px-3 py-2.5 flex items-center gap-3 text-left hover:shadow-sm transition">
					<img :src=" order.parcel.image " :alt=" order.parcel.name "
						class="h-12 w-12 rounded-lg object-cover shrink-0 bg-slate-50 border border-slate-100" />
					<div class="flex-1 min-w-0">
						<p class="text-[9px] font-bold tracking-wider text-indigo-600 uppercase">Parcel Description</p>
						<p class="text-xs font-bold text-slate-900 truncate leading-snug mt-0.5">{{ order.parcel.name }}
						</p>
						<p class="text-[11px] text-slate-400 truncate leading-none">{{ order.parcel.detail }}</p>
					</div>
					<ChevronRight class="h-4 w-4 text-slate-300 shrink-0" />
				</button>

				<!-- Meta Fields Info Box Grid Matrices -->
				<div class="grid grid-cols-2 gap-2.5">
					<div v-for=" detail in order.details " :key=" detail.label "
						class="bg-white border border-slate-100 rounded-xl shadow-xs p-3">
						<span class="h-7 w-7 rounded-lg bg-green-50/50 flex items-center justify-center">
							<component :is=" detail.icon " class="h-3.5 w-3.5 text-green-600" />
						</span>
						<p class="text-[10px] text-slate-400 mt-2 leading-tight uppercase font-medium tracking-wide">{{
							detail.label }}</p>
						<p class="text-xs font-bold text-slate-800 mt-0.5 truncate leading-tight">{{ detail.value }}</p>
					</div>
				</div>
			</div>
		</div>

		<!-- Mobile Bottom Safe Navigation Deck Frame -->
		<nav
			class="fixed bottom-0 inset-x-0 bg-white border-t border-slate-100 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden z-30 shadow-lg">
			<ul class="flex items-stretch justify-between">
				<li v-for=" tab in tabs " :key=" tab.name " class="flex-1">
					<button class="w-full flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium transition"
						:class=" tab.active ? 'text-green-600' : 'text-slate-400' ">
						<component :is=" tab.icon " class="h-4.5 w-4.5" />
						{{ tab.name }}
					</button>
				</li>
			</ul>
		</nav>
	</div>
</template>

<script setup lang="ts">
import { ref ,onMounted} from 'vue'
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
const navigate = ( path: string ) => { router.push( path ); }

interface TimelineStep { label: string; description: string; timestamp?: string; done: boolean; active?: boolean }
interface DetailCard { label: string; value: string; icon: unknown }
interface Order { id: string; etaWindow: string; statusTitle: string; statusDescription: string; courier: { name: string; avatar: string }; timeline: TimelineStep[]; parcel: { name: string; detail: string; image: string }; details: DetailCard[] }

const order = ref<Order>( {
	id: '8842',
	etaWindow: '2:45 PM - 4:15 PM',
	statusTitle: 'Out for Delivery',
	statusDescription: 'Your LUXE parcel is just a few blocks away. Get ready for your premium experience.',
	courier: {
		name: 'Julian Vance',
		avatar: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=200&h=200&fit=crop&crop=faces',
	},
	timeline: [
		{ label: 'Delivered', description: 'Package signed and received', done: false },
		{ label: 'Out for Delivery', description: 'Courier is on the way to your location', timestamp: '1:52 PM', done: true, active: true },
		{ label: 'Shipped', description: 'Left the fulfillment center', timestamp: '08:15 AM', done: true },
		{ label: 'Order Confirmed', description: "We've received your order", timestamp: 'Yesterday, 10:30 PM', done: true },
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
function onMapError () { mapFailed.value = true }

const tabs = [
	{ name: 'Home', icon: Home, active: false },
	{ name: 'Categories', icon: LayoutGrid, active: false },
	{ name: 'Cart', icon: ShoppingCart, active: false },
	{ name: 'Orders', icon: FileText, active: true },
	{ name: 'Account', icon: User, active: false },
]
</script>