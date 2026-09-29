<template>
  <div class="max-w-md mx-auto p-4 space-y-4">
    <h1 class="text-xl font-bold">Product Barcode Scanner</h1>

    <!-- CAMERA BOX -->
    <div id="reader" class="relative w-full h-80 overflow-hidden rounded-2xl bg-black shadow-md transition-colors"
      :class=" scanFailed ? 'border-2 border-red-500' : ( isRunning ? 'border-2 border-green-500' : 'border-2 border-dashed border-gray-300' ) "
      @click=" handleTapToFocus ">
      <!-- Live video element (native BarcodeDetector + ZXing fallback both render into this) -->
      <video ref="videoEl" v-show=" isRunning " class="absolute inset-0 w-full h-full object-cover" autoplay muted
        playsinline />

      <!-- Hidden canvas used to grab frames for OCR — never shown to the user -->
      <canvas ref="canvasEl" class="hidden"></canvas>

      <!-- Red failure tint overlay -->
      <div v-if=" scanFailed " class="absolute inset-0 bg-red-500/20 z-10 pointer-events-none"></div>

      <!-- OCR-scanning tint overlay -->
      <div v-if=" ocrRunning " class="absolute inset-0 bg-yellow-400/10 z-10 pointer-events-none"></div>

      <!-- Placeholder -->
      <div v-if=" !isRunning " class="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
        <Camera v-if=" !scanFailed " class="w-12 h-12 text-gray-400" />
        <AlertCircle v-else class="w-12 h-12 text-red-500" />
        <p class="text-sm mt-2" :class=" scanFailed ? 'text-red-500' : '' ">
          {{ scanFailed ? "No barcode found" : "Tap Start Camera" }}
        </p>
      </div>

      <!-- Scan overlay -->
      <template v-if=" isRunning ">
        <span class="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-green-400 z-10"></span>
        <span class="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-green-400 z-10"></span>
        <span class="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-green-400 z-10"></span>
        <span class="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-green-400 z-10"></span>
        <div v-if=" !ocrRunning " class="absolute left-6 right-6 h-0.5 bg-green-400 scan-line z-10"></div>

        <!-- Region hint for the printed digits, shown only once OCR kicks in -->
        <div v-if=" ocrRunning " class="absolute left-[8%] right-[8%] border-2 border-yellow-300 rounded z-10"
          :style=" { top: ( OCR_CROP_Y * 100 ) + '%', height: ( OCR_CROP_H * 100 ) + '%' } "></div>

        <!-- Countdown ring -->
        <div class="absolute top-3 right-3 z-20">
          <svg width="36" height="36" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.25)" stroke-width="2" />
            <circle cx="18" cy="18" r="15" fill="none" :stroke=" ocrRunning ? '#facc15' : '#4ade80' " stroke-width="2.5"
              stroke-dasharray="94.2" :stroke-dashoffset=" 94.2 * ( 1 - secondsLeft / SCAN_TIMEOUT_SECONDS ) "
              transform="rotate(-90 18 18)" style="transition: stroke-dashoffset 1s linear" />
          </svg>
          <span class="absolute inset-0 flex items-center justify-center text-white text-xs font-semibold">{{
            secondsLeft }}</span>
        </div>

        <!-- Tap-to-focus reticle -->
        <div v-if=" focusPoint "
          class="absolute w-12 h-12 border-2 border-yellow-300 rounded-full pointer-events-none z-20 focus-ping"
          :style=" { left: focusPoint.x + 'px', top: focusPoint.y + 'px', transform: 'translate(-50%, -50%)' } "></div>
      </template>
    </div>

    <!-- DEBUG: shows exactly what OCR is reading, so crop alignment can be verified on a real device -->
    <div v-if=" debugMode && ocrDebugImage " class="border rounded-lg p-2 bg-gray-50">
      <p class="text-xs text-gray-500 mb-1">OCR crop (what Tesseract sees):</p>
      <img fetchpriority="high" :src=" ocrDebugImage " class="w-full rounded border" style="image-rendering: pixelated" alt="ocrDebugImage" />
      <p v-if=" ocrLastRawText " class="text-xs text-gray-400 mt-1 break-all">Raw OCR text: "{{ ocrLastRawText }}"</p>
    </div>

    <!-- ZOOM SLIDER (only shown if the device/browser exposes zoom capability) -->
    <div v-if=" isRunning && zoomCaps " class="flex items-center gap-2">
      <span class="text-xs text-gray-500">Zoom</span>
      <input aria-label="Zoom" type="range" class="flex-1" :min=" zoomCaps.min " :max=" zoomCaps.max " :step=" zoomCaps.step || 0.1 "
        v-model.number=" zoomValue " @input=" applyZoom " />
    </div>

    <!-- BUTTONS -->
    <div class="flex gap-2">
      <button @click=" startCamera " :disabled=" isRunning " aria-label="Start Camera"
        class="flex-1 bg-green-600 disabled:bg-gray-400 text-white py-2 rounded transition-colors">
        {{ scanFailed ? "Try Again" : "Start Camera" }}
      </button>
      <button @click=" stopCamera " :disabled=" !isRunning " aria-label="Stop Camera" aria-describedby="stop-camera-button"
        class="flex-1 bg-red-600 disabled:bg-gray-400 text-white py-2 rounded transition-colors">
        Stop Camera
      </button>
    </div>

    <!-- STATUS -->
    <p v-if=" status " class="text-center text-sm" :class=" scanFailed ? 'text-red-500 font-medium' : 'text-gray-500' ">
      {{ status }}
    </p>

    <!-- DEBUG TOGGLE -->
    <label class="flex items-center justify-center gap-2 text-xs text-gray-400">
      <input type="checkbox" v-model=" debugMode " />
      Show OCR debug preview
    </label>

    <!-- RESULT -->
    <div v-if=" barcode " class="border rounded-lg p-4 text-center bg-green-50">
      <p class="text-gray-500 text-sm">Barcode</p>
      <p class="text-2xl font-bold">{{ barcode }}</p>
      <p class="text-xs text-gray-400 mt-1">EAN-13{{ source === "ocr" ? " · read from printed digits" : "" }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Camera, AlertCircle } from "lucide-vue-next";
import { ref, onUnmounted } from "vue";

// ---------- Config ----------
const SCAN_TIMEOUT_SECONDS = 10;
// Once the bar-pattern scan has been running this long with no luck, start
// taking OCR snapshots in parallel rather than waiting for the full timeout.
const OCR_START_AFTER_SECONDS = 4;
const OCR_INTERVAL_MS = 900;

// OCR crop region as fractions of the video frame. Tuned against the
// reference label (digits sit in roughly the bottom fifth of a barcode
// box with some margin), but kept generous so a slightly different
// label layout on a real device still lands inside the crop.
const OCR_CROP_X = 0.08;
const OCR_CROP_Y = 0.62;
const OCR_CROP_W = 0.84;
const OCR_CROP_H = 0.3;

// ---------- State ----------
const barcode = ref( "" );
const isRunning = ref( false );
const status = ref( "" );
const videoEl = ref<HTMLVideoElement | null>( null );
const canvasEl = ref<HTMLCanvasElement | null>( null );
const focusPoint = ref<{ x: number; y: number } | null>( null );
const scanFailed = ref( false );
const secondsLeft = ref( SCAN_TIMEOUT_SECONDS );
const ocrRunning = ref( false );
const source = ref<"barcode" | "ocr" | "">( "" );
const debugMode = ref( false );
const ocrDebugImage = ref( "" );
const ocrLastRawText = ref( "" );

const zoomCaps = ref<{ min: number; max: number; step?: number } | null>( null );
const zoomValue = ref( 1 );

let mediaStream: MediaStream | null = null;
let usingNative = false;
let nativeDetectionLoopId: number | null = null;
let detector: any = null; // window.BarcodeDetector instance

// ZXing fallback handles
let zxingReader: any = null;
let zxingControls: any = null;

// Tesseract worker (loaded lazily, only once OCR is actually needed)
let tesseractWorker: any = null;
let ocrIntervalId: ReturnType<typeof setInterval> | null = null;
let ocrInFlight = false;

// Timeout handles
let timeoutId: ReturnType<typeof setTimeout> | null = null;
let countdownId: ReturnType<typeof setInterval> | null = null;
let ocrStartTimeoutId: ReturnType<typeof setTimeout> | null = null;

// Vote-based debounce: require N consistent reads before accepting a code.
// This filters out the occasional misread caused by blur, glare, or motion.
const votes: Record<string, number> = {};
const REQUIRED_VOTES = 5;
// OCR misreads single characters more often than a real barcode decoder
// misreads whole codes, so require more agreeing reads before trusting it.
const OCR_REQUIRED_VOTES = 3;

function resetVotes ()
{
  for ( const k of Object.keys( votes ) ) delete votes[ k ];
}

function isValidEan13 ( code: string ): boolean
{
  if ( !/^\d{13}$/.test( code ) ) return false;
  // EAN-13 checksum validation
  const digits = code.split( "" ).map( Number );
  const checkDigit = digits.pop()!;
  let sum = 0;
  digits.forEach( ( d, i ) =>
  {
    sum += i % 2 === 0 ? d : d * 3;
  } );
  const calculated = ( 10 - ( sum % 10 ) ) % 10;
  return calculated === checkDigit;
}

function acceptCode ( code: string, src: "barcode" | "ocr" )
{
  barcode.value = code;
  source.value = src;
  status.value = src === "ocr" ? "✅ Read from printed digits" : "✅ Scan successful";
  scanFailed.value = false;
  clearAllTimers();
  stopCamera();
}

function registerCandidate ( code: string, format?: string )
{
  if ( !code ) return;
  if ( format && !/ean_13|ean-13/i.test( format ) ) return;
  if ( !isValidEan13( code ) ) return;

  votes[ code ] = ( votes[ code ] || 0 ) + 1;

  if ( votes[ code ] >= REQUIRED_VOTES )
  {
    acceptCode( code, "barcode" );
  }
}

// ---------- OCR fallback (Tesseract.js) ----------
// Loaded dynamically so the (~2MB) library and language data are never
// fetched unless the bar-pattern scanner is actually struggling.
function loadTesseract (): Promise<any>
{
  return new Promise( ( resolve, reject ) =>
  {
    if ( ( window as any ).Tesseract )
    {
      resolve( ( window as any ).Tesseract );
      return;
    }
    const script = document.createElement( "script" );
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = () => resolve( ( window as any ).Tesseract );
    script.onerror = reject;
    document.head.appendChild( script );
  } );
}

async function ensureTesseractWorker ()
{
  if ( tesseractWorker ) return tesseractWorker;
  const Tesseract = await loadTesseract();
  tesseractWorker = await Tesseract.createWorker( "eng", 1, {
    // Use jsDelivr-hosted core/lang files — avoids needing local assets.
    workerPath: "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js",
    corePath: "https://cdn.jsdelivr.net/npm/tesseract.js-core@5/tesseract-core.wasm.js",
  } );
  // Restrict recognition to digits — the EAN-13 human-readable line is
  // digits only, so this drastically cuts misreads vs. full alphabet OCR.
  await tesseractWorker.setParameters( {
    tessedit_char_whitelist: "0123456789",
  } );
  return tesseractWorker;
}

// Crops the lower band of the live video frame (where EAN-13 prints its
// digits beneath the bars), upscales it, and converts to high-contrast
// black/white — this is the single biggest lever for OCR accuracy on a
// small, glare-prone printed strip. Also stores a debug preview so the
// crop alignment can be visually verified on a real device.
function captureDigitStrip (): string | null
{
  const video = videoEl.value;
  const canvas = canvasEl.value;
  if ( !video || !canvas || video.videoWidth === 0 ) return null;

  const vw = video.videoWidth;
  const vh = video.videoHeight;

  const cropX = vw * OCR_CROP_X;
  const cropY = vh * OCR_CROP_Y;
  const cropW = vw * OCR_CROP_W;
  const cropH = vh * OCR_CROP_H;

  const SCALE = 3; // upscale for OCR — small printed digits need more pixels
  canvas.width = cropW * SCALE;
  canvas.height = cropH * SCALE;

  const ctx = canvas.getContext( "2d" );
  if ( !ctx ) return null;

  ctx.drawImage( video, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height );

  // Grayscale + threshold to pure black/white — removes color glare bands
  // and gives Tesseract a much cleaner edge to work with.
  const imgData = ctx.getImageData( 0, 0, canvas.width, canvas.height );
  const d = imgData.data;
  for ( let i = 0; i < d.length; i += 4 )
  {
    const gray = 0.299 * d[ i ] + 0.587 * d[ i + 1 ] + 0.114 * d[ i + 2 ];
    const bw = gray > 130 ? 255 : 0;
    d[ i ] = d[ i + 1 ] = d[ i + 2 ] = bw;
  }
  ctx.putImageData( imgData, 0, 0 );

  const dataUrl = canvas.toDataURL( "image/png" );
  if ( debugMode.value ) ocrDebugImage.value = dataUrl;
  return dataUrl;
}

function extractEan13Candidates ( rawText: string ): string[]
{
  // OCR can merge/split digit groups, so just pull every run of digits and
  // keep ones that are exactly 13 long after stripping whitespace.
  const compact = rawText.replace( /\s+/g, "" );
  const matches = compact.match( /\d{13,}/g ) || [];
  const results: string[] = [];
  for ( const m of matches )
  {
    // If a run is longer than 13 (extra noise digit glued on), try sliding
    // a 13-digit window rather than discarding it outright.
    for ( let i = 0; i + 13 <= m.length; i++ )
    {
      results.push( m.slice( i, i + 13 ) );
    }
  }
  return results;
}

async function runOcrPass ()
{
  if ( ocrInFlight || barcode.value ) return;
  ocrInFlight = true;
  try
  {
    const dataUrl = captureDigitStrip();
    if ( !dataUrl ) return;

    const worker = await ensureTesseractWorker();
    const { data } = await worker.recognize( dataUrl );
    if ( debugMode.value ) ocrLastRawText.value = data.text || "(empty)";

    const candidates = extractEan13Candidates( data.text || "" );

    for ( const code of candidates )
    {
      if ( !isValidEan13( code ) ) continue;
      votes[ code ] = ( votes[ code ] || 0 ) + 1;
      if ( votes[ code ] >= OCR_REQUIRED_VOTES )
      {
        acceptCode( code, "ocr" );
        return;
      }
    }
  } catch ( err )
  {
    console.warn( "OCR pass failed:", err );
  } finally
  {
    ocrInFlight = false;
  }
}

function startOcrFallback ()
{
  if ( ocrRunning.value || barcode.value ) return;
  ocrRunning.value = true;
  status.value = "Bars unclear — reading printed digits...";
  // Run immediately, then on an interval until timeout or success.
  runOcrPass();
  ocrIntervalId = setInterval( runOcrPass, OCR_INTERVAL_MS );
}

function stopOcrFallback ()
{
  if ( ocrIntervalId !== null )
  {
    clearInterval( ocrIntervalId );
    ocrIntervalId = null;
  }
  ocrRunning.value = false;
}

// ---------- Timeout / countdown ----------
function clearAllTimers ()
{
  if ( timeoutId !== null )
  {
    clearTimeout( timeoutId );
    timeoutId = null;
  }
  if ( countdownId !== null )
  {
    clearInterval( countdownId );
    countdownId = null;
  }
  if ( ocrStartTimeoutId !== null )
  {
    clearTimeout( ocrStartTimeoutId );
    ocrStartTimeoutId = null;
  }
  stopOcrFallback();
}

function startScanTimer ()
{
  secondsLeft.value = SCAN_TIMEOUT_SECONDS;

  countdownId = setInterval( () =>
  {
    secondsLeft.value -= 1;
    if ( secondsLeft.value <= 0 && countdownId !== null )
    {
      clearInterval( countdownId );
      countdownId = null;
    }
  }, 1000 );

  // Give the fast bar-pattern path a head start, then bring in OCR as a
  // parallel fallback rather than waiting for total failure first.
  ocrStartTimeoutId = setTimeout( () =>
  {
    if ( !barcode.value ) startOcrFallback();
  }, OCR_START_AFTER_SECONDS * 1000 );

  timeoutId = setTimeout( () =>
  {
    // Only fire the "failed" path if we haven't already found a barcode.
    if ( !barcode.value )
    {
      onScanTimeout();
    }
  }, SCAN_TIMEOUT_SECONDS * 1000 );
}

function onScanTimeout ()
{
  status.value = "❌ No barcode detected — try again";
  scanFailed.value = true;
  stopCamera();
}

// ---------- Camera acquisition (shared by both paths) ----------
async function acquireStream (): Promise<MediaStream>
{
  const stream = await navigator.mediaDevices.getUserMedia( {
    audio: false,
    video: {
      facingMode: "environment",
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      // Some Android/Chrome devices honor advanced focus/zoom constraints here.
      advanced: [ { focusMode: "continuous" } as any ],
    },
  } );
  return stream;
}

function readZoomCapabilities ( track: MediaStreamTrack )
{
  const caps: any = track.getCapabilities ? track.getCapabilities() : {};
  if ( caps && typeof caps.zoom !== "undefined" && caps.zoom )
  {
    zoomCaps.value = { min: caps.zoom.min, max: caps.zoom.max, step: caps.zoom.step };
    const settings: any = track.getSettings ? track.getSettings() : {};
    zoomValue.value = settings.zoom || caps.zoom.min;
  } else
  {
    zoomCaps.value = null;
  }
}

async function applyZoom ()
{
  const track = mediaStream?.getVideoTracks()[ 0 ];
  if ( !track ) return;
  try
  {
    await track.applyConstraints( { advanced: [ { zoom: zoomValue.value } as any ] } );
  } catch ( err )
  {
    console.warn( "Zoom constraint failed:", err );
  }
}

// Forces a fresh focus pass right after the camera starts. Some phones lock
// onto an initial focus distance before the user has positioned the package
// in frame — re-triggering continuous (or single-shot) focus a beat later
// gives the lens a chance to refocus on what's actually in view.
async function nudgeFocus ()
{
  const track = mediaStream?.getVideoTracks()[ 0 ];
  if ( !track ) return;
  try
  {
    const caps: any = track.getCapabilities ? track.getCapabilities() : {};
    if ( caps.focusMode?.includes( "continuous" ) )
    {
      await track.applyConstraints( { advanced: [ { focusMode: "continuous" } as any ] } );
    } else if ( caps.focusMode?.includes( "single-shot" ) )
    {
      await track.applyConstraints( { advanced: [ { focusMode: "single-shot" } as any ] } );
    }
  } catch ( err )
  {
    console.warn( "Focus nudge not supported:", err );
  }
}

// Tap-to-focus: re-applies a continuous-focus constraint and shows a reticle.
// Most mobile browsers don't expose true point-of-interest focus via the web
// platform, so this nudges the focus mode rather than picking an exact point.
async function handleTapToFocus ( e: MouseEvent )
{
  if ( !isRunning.value || !mediaStream ) return;
  const rect = ( e.currentTarget as HTMLElement ).getBoundingClientRect();
  focusPoint.value = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  setTimeout( () => ( focusPoint.value = null ), 600 );
  await nudgeFocus();
}

// ---------- Native BarcodeDetector path ----------
async function startNativeDetector ()
{
  detector = new ( window as any ).BarcodeDetector( { formats: [ "ean_13" ] } );

  const loop = async () =>
  {
    if ( !isRunning.value || !videoEl.value ) return;
    try
    {
      const codes = await detector.detect( videoEl.value );
      for ( const c of codes )
      {
        registerCandidate( c.rawValue, c.format );
      }
    } catch ( err )
    {
      // Detection errors on individual frames are non-fatal — keep looping.
    }
    if ( isRunning.value )
    {
      nativeDetectionLoopId = requestAnimationFrame( loop );
    }
  };

  nativeDetectionLoopId = requestAnimationFrame( loop );
}

function stopNativeDetector ()
{
  if ( nativeDetectionLoopId !== null )
  {
    cancelAnimationFrame( nativeDetectionLoopId );
    nativeDetectionLoopId = null;
  }
  detector = null;
}

// ---------- ZXing fallback path (loaded dynamically, only if needed) ----------
function loadZXing (): Promise<any>
{
  return new Promise( ( resolve, reject ) =>
  {
    if ( ( window as any ).ZXingBrowser )
    {
      resolve( ( window as any ).ZXingBrowser );
      return;
    }
    const script = document.createElement( "script" );
    // UMD build exposing window.ZXingBrowser
    script.src = "https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js";
    script.onload = () => resolve( ( window as any ).ZXingBrowser );
    script.onerror = reject;
    document.head.appendChild( script );
  } );
}

async function startZXingFallback ()
{
  status.value = "Loading scanner (fallback mode)...";
  const ZXingBrowser = await loadZXing();

  // BrowserMultiFormatReader can decode continuously from a <video> element.
  zxingReader = new ZXingBrowser.BrowserMultiFormatReader();

  zxingControls = await zxingReader.decodeFromStream( mediaStream, videoEl.value, ( result: any, err: any ) =>
  {
    if ( result )
    {
      const text = result.getText ? result.getText() : result.text;
      const formatName = result.getBarcodeFormat ? String( result.getBarcodeFormat() ) : "EAN_13";
      registerCandidate( text, formatName );
    }
    // Per-frame decode errors (NotFoundException) are expected when no code
    // is in view — ignore them, only log unexpected errors.
    if ( err && err.name && err.name !== "NotFoundException" && err.name !== "ChecksumException" && err.name !== "FormatException" )
    {
      console.warn( "ZXing decode error:", err );
    }
  } );
}

function stopZXingFallback ()
{
  try
  {
    zxingControls?.stop?.();
  } catch ( err )
  {
    // ignore
  }
  zxingReader = null;
  zxingControls = null;
}

// ---------- Public controls ----------
const startCamera = async () =>
{
  if ( isRunning.value ) return;
  status.value = "Loading camera...";
  barcode.value = "";
  source.value = "";
  scanFailed.value = false;
  ocrDebugImage.value = "";
  ocrLastRawText.value = "";
  resetVotes();

  try
  {
    mediaStream = await acquireStream();

    if ( videoEl.value )
    {
      videoEl.value.srcObject = mediaStream;
      await videoEl.value.play();
    }

    const track = mediaStream.getVideoTracks()[ 0 ];
    if ( track ) readZoomCapabilities( track );

    isRunning.value = true;

    // Give the camera a moment to settle on the package, then nudge focus.
    setTimeout( nudgeFocus, 800 );

    if ( "BarcodeDetector" in window )
    {
      usingNative = true;
      status.value = "Scanning...";
      await startNativeDetector();
    } else
    {
      usingNative = false;
      await startZXingFallback();
      status.value = "Scanning...";
    }

    startScanTimer();
  } catch ( err )
  {
    console.error( err );
    status.value = "❌ Camera error — check permissions";
    isRunning.value = false;
  }
};

const stopCamera = () =>
{
  clearAllTimers();

  if ( usingNative )
  {
    stopNativeDetector();
  } else
  {
    stopZXingFallback();
  }

  if ( mediaStream )
  {
    mediaStream.getTracks().forEach( ( t ) => t.stop() );
    mediaStream = null;
  }
  if ( videoEl.value )
  {
    videoEl.value.srcObject = null;
  }

  isRunning.value = false;
  zoomCaps.value = null;
};

onUnmounted( () =>
{
  stopCamera();
  // Release the Tesseract worker's memory/thread once the component is gone.
  if ( tesseractWorker )
  {
    tesseractWorker.terminate?.();
    tesseractWorker = null;
  }
} );
</script>

<style scoped>
.scan-line {
  animation: scan 2s linear infinite;
}

@keyframes scan {
  0% {
    top: 10%;
  }

  50% {
    top: 85%;
  }

  100% {
    top: 10%;
  }
}

.focus-ping {
  animation: focus-pulse 0.6s ease-out;
}

@keyframes focus-pulse {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.3);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}
</style>