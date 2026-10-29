<template>
  <ion-header class="ion-no-border">
    <ion-toolbar class="border-b border-slate-100" style="--background: #ffffff;">
      <ion-buttons slot="start">
        <ion-back-button default-href="/profile" text=""></ion-back-button>
      </ion-buttons>
      <ion-title class="text-base font-bold text-slate-800">Account & Security</ion-title>
    </ion-toolbar>
  </ion-header>

  <main class="flex flex-col relative w-full pb-16 bg-slate-50 min-h-screen">
    <div class="flex flex-col w-full max-w-lg mx-auto px-4 pt-4 pb-8">
      <!-- Toast Notification -->
      <div
        class="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2 rounded-full shadow-lg pointer-events-none transition-all duration-300 flex items-center gap-2"
        :class="toastVisible ? 'opacity-100' : 'opacity-0'"
        role="status"
        aria-live="polite"
      >
        <span class="material-symbols-outlined text-[16px] text-[#14A44D]">check_circle</span>
        <span class="text-xs font-semibold">{{ toastMessage }}</span>
      </div>

      <!-- Account credentials header -->
      <div class="mb-2">
        <span class="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
          Account Credentials
        </span>
      </div>

      <!-- Account credentials card -->
      <div class="w-full bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden flex flex-col">
        <!-- My Profile -->
        <button
          type="button"
          class="row group w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors min-h-[52px]"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="material-symbols-outlined text-[20px] text-slate-400 group-hover:text-[#14A44D] transition-colors">
              badge
            </span>
            <span class="text-xs font-bold text-slate-800">My Profile</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <img
              alt="Your profile photo"
              class="w-7 h-7 rounded-full object-cover shadow-2xs border border-slate-200"
              :src="userAvatar"
            />
            <span class="text-xs text-slate-500 font-medium">{{ username }}</span>
            <span class="material-symbols-outlined text-[18px] text-slate-400">chevron_right</span>
          </div>
        </button>

        <!-- Username (read-only) -->
        <div class="row w-full px-4 py-3 flex items-center justify-between min-h-[52px]">
          <div class="flex items-center gap-3 min-w-0">
            <span class="material-symbols-outlined text-[20px] text-slate-400">alternate_email</span>
            <div class="flex flex-col">
              <span class="text-xs font-bold text-slate-800">Username</span>
              <span class="text-[11px] text-slate-400">Unique identifier • Cannot be changed</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded">
            <span class="text-xs font-semibold text-slate-700">{{ username }}</span>
            <span class="material-symbols-outlined text-[14px] text-slate-400">lock</span>
          </div>
        </div>

        <!-- Phone / email / social / password -->
        <button
          v-for="row in credentialRows"
          :key="row.id"
          type="button"
          class="row group w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors min-h-[52px]"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="material-symbols-outlined text-[20px] text-slate-400 group-hover:text-[#14A44D] transition-colors">
              {{ row.icon }}
            </span>
            <div class="flex flex-col">
              <span class="text-xs font-bold text-slate-800">{{ row.title }}</span>
              <span v-if="row.subtitle" class="text-[11px] text-slate-400">{{ row.subtitle }}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span
              v-if="row.value"
              class="text-xs"
              :class="row.valueMuted ? 'text-slate-400' : 'text-slate-700 font-medium'"
            >
              {{ row.value }}
            </span>
            <span
              v-if="row.verified"
              class="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5"
            >
              <span class="material-symbols-outlined text-[12px] text-[#14A44D]">check_circle</span>
              Verified
            </span>
            <span class="material-symbols-outlined text-[18px] text-slate-400">chevron_right</span>
          </div>
        </button>

        <!-- Toggles: Biometric & Seamless (Stops at Stay logged in on trusted personal device) -->
        <div
          v-for="row in toggleRows"
          :key="row.id"
          class="row w-full px-4 py-3 flex items-center justify-between min-h-[56px]"
        >
          <div class="flex items-center gap-3 min-w-0 pr-2">
            <span class="material-symbols-outlined text-[20px] text-[#14A44D]">{{ row.icon }}</span>
            <div class="flex flex-col">
              <span class="text-xs font-bold text-slate-800">{{ row.title }}</span>
              <span class="text-[11px] text-slate-400">{{ row.subtitle }}</span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="row.enabled"
            :aria-label="row.toastLabel"
            class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none"
            :class="row.enabled ? 'bg-[#14A44D]' : 'bg-slate-200'"
            @click="toggle(row)"
          >
            <span
              class="inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 shadow-xs"
              :class="row.enabled ? 'translate-x-5' : 'translate-x-0.5'"
            />
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import {
  IonHeader,
  IonToolbar,
  IonButtons,
  IonBackButton,
  IonTitle,
} from '@ionic/vue'
import { useAuthStore } from '../stores/auth.store'

const authStore = useAuthStore()

interface CredentialRow {
  id: string
  icon: string
  title: string
  subtitle?: string
  value?: string
  valueMuted?: boolean
  verified?: boolean
}

interface ToggleRow {
  id: 'bio' | 'seamless'
  icon: string
  title: string
  subtitle: string
  toastLabel: string
  enabled: boolean
}

const AVATAR_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDaIh_55GJ77EgdRcfxY4JSpJ1fTxtkzWiGqfTtRADKiHGz4vQM178GSHJAuicScjTVUDKNEyO8jpqf2QFfBXDGyRLw8f-wOw9xrM0t_10CIqPWh8BLYiRwTSp_1tlc_4U8D0zWmumeOfqZEWweTk6ZQRA30zaemp8minsEw0Sdg3KmxXlHUjpsohTrtfJj_IScePtoyisKAQHFSS7bjjtVzSA9OKB06hBCTsG6MQjrEGxO0NL3b8I'

const username = computed(() => {
  return authStore.user?.firstName
    ? `${authStore.user.firstName.toLowerCase()}.${(authStore.user.lastName || '').toLowerCase()}`.replace(/\s+/g, '')
    : authStore.user?.email?.split('@')[0] || 'sarah.tan'
})

const userAvatar = computed(() => {
  return authStore.userAvatar || authStore.user?.avatar || AVATAR_URL
})

const isGoogleProvider = computed(() => {
  const prov = (authStore.user?.provider || '').toUpperCase()
  return prov.includes('GOOGLE') || (Boolean(authStore.user?.email) && !authStore.user?.phoneNumber)
})

const credentialRows = computed<CredentialRow[]>(() => {
  const p = authStore.user?.phoneNumber
  const phoneVal = p && p.length > 7 ? `${p.slice(0, 4)} •••• ${p.slice(-4)}` : (isGoogleProvider.value ? 'Not configured' : '+62 812 •••• 8892')

  const e = authStore.user?.email || 'sarah.tan@gmail.com'
  let emailVal = e
  if (e.includes('@')) {
    const [n, d] = e.split('@')
    emailVal = `${n.slice(0, 1)}••••••${n.slice(-1)}@${d}`
  }

  const socialStatus = isGoogleProvider.value ? 'Google Connected' : (authStore.user?.provider || 'Google Linked')

  return [
    { id: 'provider', icon: 'security', title: 'Login Provider', value: isGoogleProvider.value ? 'Google Account' : (authStore.user?.provider || 'Password / Direct'), verified: true },
    { id: 'phone', icon: 'smartphone', title: 'Phone Number', value: phoneVal, verified: Boolean(p) },
    { id: 'email', icon: 'mail', title: 'Email Address', value: emailVal, verified: true },
    { id: 'social', icon: 'hub', title: 'Social Media Accounts', value: socialStatus, verified: isGoogleProvider.value },
    { id: 'password', icon: 'password', title: 'Account Security', subtitle: isGoogleProvider.value ? 'Protected by Google OAuth' : 'Last updated 3 months ago' },
  ]
})

const toggleRows = reactive<ToggleRow[]>([
  {
    id: 'bio',
    icon: 'fingerprint',
    title: 'Biometric Login',
    subtitle: 'Quickly authenticate payments & login',
    toastLabel: 'Biometric authentication',
    enabled: true,
  },
  {
    id: 'seamless',
    icon: 'bolt',
    title: 'Quick Login (Seamless)',
    subtitle: 'Stay logged in on trusted personal device',
    toastLabel: 'Seamless login',
    enabled: true,
  },
])

/* ---------- Toast ---------- */
const toastMessage = ref('')
const toastVisible = ref(false)
let toastTimer: ReturnType<typeof setTimeout> | undefined

function showToast(message: string): void {
  toastMessage.value = message
  toastVisible.value = true
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toastVisible.value = false), 2400)
}

onBeforeUnmount(() => {
  if (toastTimer) clearTimeout(toastTimer)
})

function toggle(row: ToggleRow): void {
  row.enabled = !row.enabled
  showToast(`${row.toastLabel} ${row.enabled ? 'enabled' : 'disabled'}`)
}
</script>

<style scoped>
.row {
  position: relative;
}
.row + .row::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  left: 3rem;
  height: 1px;
  background: #f1f5f9;
}
</style>
