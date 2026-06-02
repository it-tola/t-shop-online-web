<template>
  <div class="max-w-2xl mx-auto p-4 space-y-4">

    <!-- HEADER -->
    <div>
      <h2 class="text-lg font-semibold text-gray-900">
        Cosmetic product barcode scanner
      </h2>
      <p class="text-sm text-gray-500">
        Scan EAN-13 / UPC-A barcodes → lookup or register in database
      </p>
    </div>

    <!-- TABS -->
    <div class="flex gap-2">
      <button
        class="px-4 py-2 text-sm rounded border"
        :class="tab === 'scanner' ? 'bg-black text-white' : 'bg-white text-gray-600'"
        @click="tab = 'scanner'"
      >
        Scanner
      </button>

      <button
        class="px-4 py-2 text-sm rounded border"
        :class="tab === 'history' ? 'bg-black text-white' : 'bg-white text-gray-600'"
        @click="tab = 'history'"
      >
        History
      </button>

      <button
        class="px-4 py-2 text-sm rounded border"
        :class="tab === 'api' ? 'bg-black text-white' : 'bg-white text-gray-600'"
        @click="tab = 'api'"
      >
        API
      </button>
    </div>

    <!-- SCANNER -->
    <div v-if="tab === 'scanner'" class="space-y-4">

      <!-- CAMERA BOX -->
      <div
        class="relative h-44 flex items-center justify-center border-2 border-dashed rounded-lg overflow-hidden"
        :class="cameraOn ? 'border-green-500' : 'border-gray-300'"
      >
        <div v-if="cameraOn" class="absolute inset-0">
          <div class="absolute top-0 left-0 w-full h-1 bg-green-500 animate-pulse"></div>
        </div>

        <span class="text-sm text-gray-500">
          {{ cameraOn ? 'Scanning...' : 'Camera inactive' }}
        </span>
      </div>

      <!-- CAMERA BUTTON -->
      <button
        v-if="!cameraOn"
        @click="startCamera"
        class="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700"
      >
        Start camera scan
      </button>

      <button
        v-else
        @click="stopCamera"
        class="w-full bg-red-600 text-white py-2 rounded hover:bg-red-700"
      >
        Stop camera
      </button>

      <!-- MANUAL INPUT -->
      <div class="flex gap-2">
        <input
          v-model="barcodeInput"
          placeholder="Enter barcode..."
          class="flex-1 border rounded px-3 py-2 text-sm focus:outline-none focus:ring"
        />

        <button
          @click="simulateScan"
          class="bg-black text-white px-4 py-2 rounded text-sm"
        >
          <ScanLine />
        </button>
      </div>

      <!-- RESULT -->
      <div v-if="result" class="border rounded-lg overflow-hidden">

        <div class="flex items-center justify-between p-3 border-b">
          <div class="text-sm font-medium">
            {{ result.found ? result.product.name : 'Not found' }}
          </div>

          <span
            class="text-xs px-2 py-1 rounded-full"
            :class="result.found ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'"
          >
            {{ result.found ? 'Found' : 'Not found' }}
          </span>
        </div>

        <div v-if="result.found" class="grid grid-cols-2 text-sm">
          <div class="p-3 border-r border-b">
            <p class="text-gray-400 text-xs">Barcode</p>
            <p>{{ result.code }}</p>
          </div>

          <div class="p-3 border-b">
            <p class="text-gray-400 text-xs">Price</p>
            <p>${{ result.product.price }}</p>
          </div>

          <div class="p-3 border-r">
            <p class="text-gray-400 text-xs">Stock</p>
            <p>{{ result.product.stock }}</p>
          </div>

          <div class="p-3">
            <p class="text-gray-400 text-xs">Expiry</p>
            <p>{{ result.product.expiry }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- HISTORY -->
    <div v-if="tab === 'history'" class="border rounded-lg p-3 space-y-2">
      <div v-if="history.length === 0" class="text-sm text-gray-400 text-center py-4">
        No scans yet
      </div>

      <div
        v-for="(h, i) in history"
        :key="i"
        class="flex items-center justify-between text-sm border-b pb-2"
      >
        <div>
          <p class="font-medium">{{ h.name }}</p>
          <p class="text-xs text-gray-400">{{ h.code }}</p>
        </div>

        <span class="text-xs text-gray-400">{{ h.time }}</span>
      </div>
    </div>

    <!-- API -->
    <div v-if="tab === 'api'" class="border rounded-lg p-3 text-sm space-y-2">
      <p class="font-semibold">Spring Boot APIs</p>
      <p><span class="text-green-600">GET</span> /api/products/scan/{barcode}</p>
      <p><span class="text-blue-600">POST</span> /api/products</p>
      <p><span class="text-yellow-600">PATCH</span> /api/products/{id}/stock</p>
    </div>

  </div>
</template>

<script setup>
import { ref } from "vue";
import { ScanLine } from "lucide-vue-next"
const tab = ref("scanner");
const cameraOn = ref(false);
const barcodeInput = ref("");
const result = ref(null);

const history = ref([]);

const DB = {
  "6912345678901": {
    id: 1,
    name: "Vitamin C Serum",
    price: 28.5,
    stock: 42,
    expiry: "2026-08",
  },
  "4902430130257": {
    id: 2,
    name: "Hydra Moisturizer",
    price: 19,
    stock: 5,
    expiry: "2027-01",
  },
};

let timer = null;

function startCamera() {
  cameraOn.value = true;

  timer = setTimeout(() => {
    simulateScan("6912345678901");
    stopCamera();
  }, 2000);
}

function stopCamera() {
  cameraOn.value = false;
  clearTimeout(timer);
}

function simulateScan(code = barcodeInput.value) {
  if (!code) return;

  const product = DB[code] || null;

  result.value = {
    code,
    found: !!product,
    product,
  };

  history.value.unshift({
    code,
    name: product ? product.name : "Unknown product",
    time: new Date().toLocaleTimeString(),
  });

  barcodeInput.value = "";
}
</script>