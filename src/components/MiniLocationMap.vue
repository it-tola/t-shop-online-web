<template>
  <div class="w-full space-y-2.5">
    <!-- Header with Label and Map Actions -->
    <div class="flex items-center justify-between">
      <label class="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
        <MapPin class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
        <span>Shipping Address & Delivery Pin</span>
        <span class="text-rose-500 font-bold">*</span>
      </label>

      <div class="flex items-center gap-2">
        <!-- Locate Me Button -->
        <button
          type="button"
          @click="locateUser"
          :disabled="isLocating"
          class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition cursor-pointer disabled:opacity-50"
          title="Use my current GPS location"
        >
          <Loader2 v-if="isLocating" class="w-3 h-3 animate-spin text-indigo-600 dark:text-indigo-400" />
          <LocateFixed v-else class="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
          <span>{{ isLocating ? 'Locating...' : 'My Location' }}</span>
        </button>

        <!-- Toggle Map Button -->
        <button
          type="button"
          @click="isMapVisible = !isMapVisible"
          class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg border border-indigo-200 dark:border-indigo-500/20 bg-indigo-50/80 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 transition cursor-pointer"
        >
          <Map class="w-3 h-3" />
          <span>{{ isMapVisible ? 'Hide Map' : 'Show Map' }}</span>
        </button>
      </div>
    </div>

    <!-- Mini Map Box -->
    <div
      v-show="isMapVisible"
      class="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-2.5 shadow-xs space-y-2 transition-all duration-200"
    >
      <!-- Search Location Input -->
      <div class="relative">
        <div class="relative flex items-center">
          <Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            v-model="searchQuery"
            @keydown.enter.prevent="handleSearch"
            type="text"
            placeholder="Search area in Cambodia (e.g. BKK1, Toul Kork, Street 2004)..."
            class="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/5 pl-8.5 pr-16 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none transition focus:border-indigo-400 focus:bg-white dark:focus:bg-white/10 focus:ring-1 focus:ring-indigo-100"
          />
          <button
            type="button"
            @click="handleSearch"
            :disabled="isSearching || !searchQuery.trim()"
            class="absolute right-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition disabled:opacity-40 cursor-pointer"
          >
            {{ isSearching ? '...' : 'Find' }}
          </button>
        </div>

        <!-- Search Suggestions Dropdown -->
        <div
          v-if="searchResults.length > 0"
          class="absolute z-30 left-0 right-0 mt-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1a1d24] shadow-lg max-h-48 overflow-y-auto no-scrollbar py-1"
        >
          <div
            v-for="(result, idx) in searchResults"
            :key="idx"
            @click="selectSearchResult(result)"
            class="px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer border-b border-slate-100 dark:border-white/5 last:border-b-0 flex items-start gap-2"
          >
            <MapPin class="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <span class="truncate">{{ result.display_name }}</span>
          </div>
        </div>
      </div>

      <!-- Map Canvas Container -->
      <div class="relative w-full h-52 sm:h-60 rounded-lg overflow-hidden border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-white/5">
        <!-- Map Canvas Mount Element -->
        <div ref="mapContainerRef" class="w-full h-full z-0"></div>

        <!-- Loading / Resolving Overlay -->
        <div
          v-if="isLoadingMap"
          class="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-100/80 dark:bg-slate-900/80 backdrop-blur-xs text-slate-600 dark:text-slate-300 text-xs gap-2"
        >
          <Loader2 class="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
          <span>Loading interactive mini map...</span>
        </div>

        <!-- Reverse Geocode Loading Pill -->
        <div
          v-if="isResolvingAddress"
          class="absolute top-2 left-2 z-20 px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-white/10 shadow-xs flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200"
        >
          <Loader2 class="w-3 h-3 animate-spin text-indigo-500" />
          <span>Finding street address...</span>
        </div>

        <!-- Floating Tip -->
        <div
          class="absolute bottom-2 left-2 right-2 z-20 pointer-events-none flex items-center justify-between"
        >
          <div class="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-white text-[10px] font-medium shadow-xs">
            👉 Click map or drag the pin to set your exact location
          </div>
          <div v-if="selectedCoords" class="px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-900/85 backdrop-blur-xs text-[10px] text-slate-600 dark:text-slate-300 font-mono">
            {{ selectedCoords.lat.toFixed(4) }}, {{ selectedCoords.lng.toFixed(4) }}
          </div>
        </div>
      </div>
    </div>

    <!-- Final Address Text Input -->
    <div class="relative">
      <div class="relative">
        <input
          aria-label="Address"
          id="address"
          type="text"
          v-model="localAddress"
          @input="onAddressInput"
          placeholder="Street name, house/building number, district, city"
          autocomplete="street-address"
          class="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 pl-3.5 pr-24 py-2.5 text-sm text-slate-800 dark:text-slate-100 outline-none transition focus:border-indigo-400 focus:bg-white dark:focus:bg-[#111318] focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20"
        />
        
        <!-- Pinned status badge inside input -->
        <div class="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <span
            v-if="selectedCoords"
            class="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-600 border border-indigo-200/60 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20"
          >
            <Check class="w-3 h-3" />
            Pinned
          </span>
          <button
            v-if="!isMapVisible"
            type="button"
            @click="isMapVisible = true"
            class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 px-1.5 py-0.5 cursor-pointer"
          >
            Pin on Map
          </button>
        </div>
      </div>

      <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
        Selected from the mini map. You can also type or add your apartment, room, or floor details.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import {
  MapPin,
  Map,
  LocateFixed,
  Search,
  Loader2,
  Check,
} from 'lucide-vue-next';

declare global {
  interface Window {
    L?: any;
  }
}

interface Props {
  modelValue?: string;
  defaultLat?: number;
  defaultLng?: number;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  defaultLat: 11.5564, // Phnom Penh center
  defaultLng: 104.9282,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'selectLocation', payload: { lat: number; lng: number; address: string }): void;
}>();

const mapContainerRef = ref<HTMLDivElement | null>(null);
const isMapVisible = ref(true);
const isLoadingMap = ref(true);
const isLocating = ref(false);
const isSearching = ref(false);
const isResolvingAddress = ref(false);

const localAddress = ref(props.modelValue || '');
const searchQuery = ref('');
const searchResults = ref<Array<{ lat: number; lng: number; display_name: string }>>([]);
const selectedCoords = ref<{ lat: number; lng: number } | null>(null);

let mapInstance: any = null;
let markerInstance: any = null;

// Synchronize localAddress when modelValue changes from parent
watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal !== localAddress.value) {
      localAddress.value = newVal || '';
    }
  }
);

// Watch map visibility to trigger map resize
watch(isMapVisible, async (visible) => {
  if (visible && mapInstance) {
    await nextTick();
    setTimeout(() => {
      mapInstance.invalidateSize();
    }, 150);
  }
});

function onAddressInput() {
  emit('update:modelValue', localAddress.value);
}

// -------------------------------------------------------------
// Leaflet Asset Injector
// -------------------------------------------------------------
function loadLeafletAssets(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('SSR'));
  if (window.L) return Promise.resolve(window.L);

  return new Promise((resolve, reject) => {
    // 1. Injects CSS if missing
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.crossOrigin = '';
      document.head.appendChild(link);
    }

    // 2. Injects JS if missing
    const existingScript = document.getElementById('leaflet-js') as HTMLScriptElement | null;
    if (existingScript) {
      if (window.L) {
        resolve(window.L);
      } else {
        existingScript.addEventListener('load', () => resolve(window.L));
        existingScript.addEventListener('error', (e) => reject(e));
      }
      return;
    }

    const script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.crossOrigin = '';
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = (err) => reject(err);
    document.body.appendChild(script);
  });
}

// -------------------------------------------------------------
// Custom Map Pin Icon (Zero External Asset Dependency)
// -------------------------------------------------------------
function createCustomPin(L: any) {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `
      <div style="position: relative; width: 34px; height: 34px; transform: translate(-50%, -100%);">
        <div style="
          position: absolute;
          left: 50%;
          top: 0;
          transform: translate(-50%, 0) rotate(-45deg);
          width: 30px;
          height: 30px;
          background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
          border-radius: 50% 50% 50% 0;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
          border: 2.5px solid #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="
            width: 9px;
            height: 9px;
            background: #ffffff;
            border-radius: 50%;
            transform: rotate(45deg);
          "></div>
        </div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [0, 0],
  });
}

// -------------------------------------------------------------
// Reverse Geocoding via OpenStreetMap Nominatim
// -------------------------------------------------------------
function formatAddressParts(data: any): string {
  if (!data) return '';
  const addr = data.address || {};
  const parts: string[] = [];

  const street = addr.road || addr.pedestrian || addr.street || addr.footway || addr.path;
  if (street) parts.push(street);

  const localArea = addr.suburb || addr.neighbourhood || addr.quarter || addr.village;
  if (localArea) parts.push(localArea);

  const district = addr.city_district || addr.district || addr.county;
  if (district) parts.push(district);

  const city = addr.city || addr.town || addr.state || addr.municipality;
  if (city) parts.push(city);

  const country = addr.country || 'Cambodia';
  if (country) parts.push(country);

  if (parts.length > 0) {
    return parts.join(', ');
  }
  return data.display_name || '';
}

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    isResolvingAddress.value = true;
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const formatted = formatAddressParts(data);
    return formatted || `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  } catch (err) {
    console.warn('Reverse geocoding error:', err);
    return `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  } finally {
    isResolvingAddress.value = false;
  }
}

// -------------------------------------------------------------
// Set Location & Update Form
// -------------------------------------------------------------
async function updateLocation(lat: number, lng: number, autoResolveAddress = true) {
  selectedCoords.value = { lat, lng };

  if (markerInstance) {
    markerInstance.setLatLng([lat, lng]);
  }
  if (mapInstance) {
    mapInstance.panTo([lat, lng]);
  }

  if (autoResolveAddress) {
    const resolved = await reverseGeocode(lat, lng);
    localAddress.value = resolved;
    emit('update:modelValue', resolved);
    emit('selectLocation', { lat, lng, address: resolved });
  } else {
    emit('selectLocation', { lat, lng, address: localAddress.value });
  }
}

// -------------------------------------------------------------
// Current Geolocation Action
// -------------------------------------------------------------
async function locateUser() {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }

  isLocating.value = true;
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      isLocating.value = false;
      const { latitude, longitude } = position.coords;
      if (mapInstance) {
        mapInstance.setView([latitude, longitude], 16);
      }
      await updateLocation(latitude, longitude, true);
    },
    (error) => {
      isLocating.value = false;
      console.warn('Geolocation error:', error);
      alert('Could not retrieve your location. Please check browser location permissions or click on the map.');
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
    }
  );
}

// -------------------------------------------------------------
// Forward Search Place / Street in Cambodia
// -------------------------------------------------------------
async function handleSearch() {
  const query = searchQuery.value.trim();
  if (!query) return;

  isSearching.value = true;
  searchResults.value = [];

  try {
    const formattedQuery = /cambodia|phnom penh/i.test(query) ? query : `${query}, Cambodia`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      formattedQuery
    )}&limit=5`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    searchResults.value = data.map((item: any) => ({
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      display_name: item.display_name,
    }));

    if (searchResults.value.length === 1) {
      selectSearchResult(searchResults.value[0]);
    }
  } catch (err) {
    console.warn('Geocoding search error:', err);
  } finally {
    isSearching.value = false;
  }
}

function selectSearchResult(result: { lat: number; lng: number; display_name: string }) {
  searchResults.value = [];
  searchQuery.value = '';
  if (mapInstance) {
    mapInstance.setView([result.lat, result.lng], 16);
  }
  updateLocation(result.lat, result.lng, true);
}

// -------------------------------------------------------------
// Initialize Map
// -------------------------------------------------------------
async function initMap() {
  if (!mapContainerRef.value) return;

  try {
    isLoadingMap.value = true;
    const L = await loadLeafletAssets();
    if (!mapContainerRef.value) return;

    const initialLat = props.defaultLat;
    const initialLng = props.defaultLng;

    // Create Leaflet Map Instance
    mapInstance = L.map(mapContainerRef.value, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: true,
      attributionControl: false,
    });

    // Add OpenStreetMap Standard Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: ['a', 'b', 'c'],
    }).addTo(mapInstance);

    // Create Draggable Marker with custom icon
    const customPin = createCustomPin(L);
    markerInstance = L.marker([initialLat, initialLng], {
      icon: customPin,
      draggable: true,
    }).addTo(mapInstance);

    selectedCoords.value = { lat: initialLat, lng: initialLng };

    // Event: Click anywhere on map to move marker
    mapInstance.on('click', async (e: any) => {
      const { lat, lng } = e.latlng;
      await updateLocation(lat, lng, true);
    });

    // Event: Drag marker
    markerInstance.on('dragend', async () => {
      const pos = markerInstance.getLatLng();
      await updateLocation(pos.lat, pos.lng, true);
    });

    // If an address is already provided but no pin resolved, try geolocating or reverse
    if (!localAddress.value) {
      // Auto resolve default center address once
      const initialAddress = await reverseGeocode(initialLat, initialLng);
      localAddress.value = initialAddress;
      emit('update:modelValue', initialAddress);
      emit('selectLocation', { lat: initialLat, lng: initialLng, address: initialAddress });
    }

    // Invalidate size after render
    setTimeout(() => {
      if (mapInstance) {
        mapInstance.invalidateSize();
      }
    }, 200);
  } catch (err) {
    console.error('Failed to initialize Leaflet mini map:', err);
  } finally {
    isLoadingMap.value = false;
  }
}

onMounted(() => {
  initMap();
});

onBeforeUnmount(() => {
  if (mapInstance) {
    try {
      mapInstance.remove();
    } catch (_) {}
    mapInstance = null;
  }
});
</script>

<style>
/* Leaflet map pin pulse animation */
@keyframes mapPinPulse {
  0% {
    transform: translate(-50%, -50%) scale(0.6);
    opacity: 0.9;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.6);
    opacity: 0;
  }
}
</style>
