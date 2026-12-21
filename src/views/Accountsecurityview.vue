<template>
  <ion-header class="ion-no-border">
    <ion-toolbar class="border-b border-slate-100" style="--background: #ffffff;">
      <ion-buttons slot="start">
        <ion-back-button default-href="/profile" text="" class="text-green-600"></ion-back-button>
      </ion-buttons>
      <ion-title class="text-lg font-bold text-slate-900">{{ t('accountSecurity.title') }}</ion-title>
    </ion-toolbar>
  </ion-header>

  <!-- <div class="flex flex-col relative w-full pb-20 bg-slate-50/70 min-h-full font-['Inter','Kantumruy_Pro',sans-serif] text-base"> -->
  <div class="flex flex-col w-full max-w-xxl mx-auto px-3 sm:px-4 pt-4 pb-8 space-y-5">
    <!-- Toast Notification -->
    <div
      class="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-full shadow-lg pointer-events-none transition-all duration-300 flex items-center gap-2.5"
      :class="toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'" role="status" aria-live="polite">
      <CheckCircle2 aria-hidden="true" class="w-5 h-5 text-green-500 shrink-0" />
      <span class="text-base font-semibold">{{ toastMessage }}</span>
    </div>

    <!-- Security Overview Card -->
    <section class="rounded-md bg-green-500 text-white p-6">
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div
            class="w-12 h-12 rounded-md bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <ShieldCheck aria-hidden="true" class="w-7 h-7 text-white" />
          </div>
          <div>
            <p class="text-base text-green-100 font-medium">{{ t('accountSecurity.protection') }}</p>
            <h2 class="text-xl font-bold text-white leading-snug">{{ securityScoreLabel }}</h2>
          </div>
        </div>
        <span class="px-3.5 py-1.5 rounded-md bg-white text-green-600 text-base font-bold shrink-0">
          {{ t('accountSecurity.activeCount', { count: activeSecurityCount }) }}
        </span>
      </div>

      <div class="mt-4 pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <Wallet aria-hidden="true" class="w-5 h-5 text-green-100 shrink-0" />
          <span class="text-base text-green-50 font-medium">
            {{ t('accountSecurity.appWallet') }} <strong class="text-white">${{ walletStore.formattedBalance }}</strong>
          </span>
        </div>
        <button type="button" :aria-label="t('accountSecurity.topUpBakong')" @click="router.push('/TopUpWallet')"
          class="px-4 py-2 rounded-md bg-white hover:bg-green-50 text-green-600 text-base font-bold transition cursor-pointer">
          {{ t('accountSecurity.topUpBakong') }}
        </button>
      </div>
    </section>

    <!-- Account credentials header -->
    <div>
      <h3 class="text-base font-bold uppercase tracking-wider text-slate-600 px-1 mb-2.5">
        {{ t('accountSecurity.credentials') }}
      </h3>

      <!-- Account credentials card -->
      <div class="w-full bg-white rounded-md border border-slate-200 overflow-hidden flex flex-col">
        <!-- My Profile -->
        <button type="button" :aria-label="t('accountSecurity.myProfile')" @click="router.push('/profile')"
          class="row group w-full px-4 py-4 flex items-center justify-between text-left hover:bg-green-50/40 transition-colors min-h-16 cursor-pointer">
          <div class="flex items-center gap-3.5 min-w-0">
            <BadgeCheck aria-hidden="true" class="w-6 h-6 text-slate-500 group-hover:text-green-600 transition-colors" />
            <span class="text-base font-bold text-slate-900">{{ t('accountSecurity.myProfile') }}</span>
          </div>
          <div class="flex items-center gap-2.5 shrink-0">
            <img :alt="t('accountSecurity.profilePhoto')" class="w-9 h-9 rounded-full object-cover shadow-2xs border border-slate-200"
              :src="userAvatar" />
            <span class="text-base text-slate-600 font-medium hidden sm:inline">{{ username }}</span>
            <ChevronRight aria-hidden="true" class="w-5 h-5 text-slate-400 group-hover:text-green-600" />
          </div>
        </button>

        <!-- Username (read-only) -->
        <div class="row w-full px-4 py-4 flex items-center justify-between gap-3 min-h-16">
          <div class="flex items-center gap-3.5 min-w-0">
            <AtSign aria-hidden="true" class="w-6 h-6 text-slate-500" />
            <div class="flex flex-col">
              <span class="text-base font-bold text-slate-900">{{ t('accountSecurity.username') }}</span>
              <span class="text-base text-slate-500">{{ t('accountSecurity.uniqueIdentifier') }}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-md shrink-0">
            <span class="text-base font-semibold text-slate-800">{{ username }}</span>
            <Lock aria-hidden="true" class="w-4 h-4 text-slate-500" />
          </div>
        </div>

        <!-- Phone / email / social / password -->
        <button v-for="row in credentialRows" :key="row.id" type="button" @click="handleRowClick(row.id)"
          class="row group w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-green-50/40 transition-colors min-h-16 cursor-pointer">
          <div class="flex items-center gap-3.5 min-w-0">
            <component :is="credentialIconMap[row.icon]" aria-hidden="true"
              class="w-6 h-6 text-slate-500 group-hover:text-green-600 transition-colors" />
            <div class="flex flex-col min-w-0">
              <span class="text-base font-bold text-slate-900">{{ row.title }}</span>
              <span v-if="row.subtitle" class="text-base text-slate-500 truncate">{{ row.subtitle }}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span v-if="row.value" class="text-base hidden sm:inline"
              :class="row.valueMuted ? 'text-slate-400' : 'text-slate-700 font-medium'">
              {{ row.value }}
            </span>
            <span v-if="row.verified"
              class="bg-green-50 text-green-500 border border-green-200 text-base font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <CheckCircle2 aria-hidden="true" class="w-4 h-4 text-green-500" />
              {{ t('accountSecurity.verified') }}
            </span>
            <ChevronRight aria-hidden="true" class="w-5 h-5 text-slate-400 group-hover:text-green-600" />
          </div>
        </button>
      </div>
    </div>

    <!-- Security & Payment Controls -->
    <div>
      <h3 class="text-base font-bold uppercase tracking-wider text-slate-600 px-1 mb-2.5">
        {{ t('accountSecurity.securityPaymentProtection') }}
      </h3>

      <div class="w-full bg-white rounded-md border border-slate-200 overflow-hidden flex flex-col">
        <div v-for="row in toggleRows" :key="row.id"
          class="row w-full px-4 py-4 flex items-center justify-between gap-4 min-h-18">
          <div class="flex items-start gap-3.5 min-w-0 pr-2">
            <component :is="toggleIconMap[row.icon]" aria-hidden="true" class="w-6 h-6 text-green-600 mt-0.5" />
            <div class="flex flex-col">
              <span class="text-base font-bold text-slate-900">{{ t(row.titleKey) }}</span>
              <span class="text-base text-slate-500 leading-snug">{{ t(row.subtitleKey) }}</span>
            </div>
          </div>
          <button type="button" role="switch" :aria-checked="row.enabled" :aria-label="t(row.toastLabelKey)"
            class="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
            :class="row.enabled ? 'bg-green-600' : 'bg-slate-300'" @click="toggle(row)">
            <span class="inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 shadow-xs"
              :class="row.enabled ? 'translate-x-6' : 'translate-x-1'" />
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Change Password Modal -->
  <div v-if="showPasswordModal"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
    <div class="relative w-full max-w-md bg-white rounded-md p-6 flex flex-col border border-slate-100">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-xl font-bold text-slate-900">{{ t('accountSecurity.changePassword') }}</h3>
        <button type="button" @click="showPasswordModal = false"
          class="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 text-base font-bold cursor-pointer"
          :aria-label="t('accountSecurity.closeModal')">
          ✕
        </button>
      </div>

      <form @submit.prevent="submitChangePassword" class="flex flex-col gap-4">
        <div>
          <label class="text-base font-semibold text-slate-700 block mb-1.5">{{ t('accountSecurity.currentPassword') }}</label>
          <div class="relative">
            <input :aria-label="t('accountSecurity.currentPassword')" v-model="pwdForm.currentPassword" :type="showCurrentPwd ? 'text' : 'password'" required
              class="w-full text-base px-3.5 py-2.5 pr-11 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-slate-900"
              :placeholder="t('accountSecurity.enterCurrentPassword')" />
            <button type="button" @click="showCurrentPwd = !showCurrentPwd"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-green-600 cursor-pointer"
              :aria-label="t('accountSecurity.toggleCurrentPasswordVisibility')" :aria-pressed="showCurrentPwd">
              <EyeOff aria-hidden="true" v-if="showCurrentPwd" class="w-5 h-5" />
              <Eye aria-hidden="true" v-else class="w-5 h-5" />
            </button>
          </div>
        </div>

        <div>
          <label class="text-base font-semibold text-slate-700 block mb-1.5">{{ t('accountSecurity.newPassword') }}</label>
          <div class="relative">
            <input :aria-label="t('accountSecurity.newPassword')" v-model="pwdForm.newPassword" :type="showNewPwd ? 'text' : 'password'" required minlength="6"
              class="w-full text-base px-3.5 py-2.5 pr-11 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-slate-900"
              :placeholder="t('accountSecurity.atLeastSixCharacters')" />
            <button type="button" @click="showNewPwd = !showNewPwd"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-green-600 cursor-pointer"
              :aria-label="t('accountSecurity.toggleNewPasswordVisibility')" :aria-pressed="showNewPwd">
              <EyeOff aria-hidden="true" v-if="showNewPwd" class="w-5 h-5" />
              <Eye aria-hidden="true" v-else class="w-5 h-5" />
            </button>
          </div>
        </div>

        <div>
          <label class="text-base font-semibold text-slate-700 block mb-1.5">{{ t('accountSecurity.confirmNewPassword') }}</label>
          <input :aria-label="t('accountSecurity.confirmNewPassword')" v-model="pwdForm.confirmPassword" :type="showNewPwd ? 'text' : 'password'" required minlength="6"
            class="w-full text-base px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-slate-900"
            :placeholder="t('accountSecurity.confirmNewPasswordPlaceholder')" />
        </div>

        <div class="flex items-center justify-end gap-3 mt-2">
          <button type="button" @click="showPasswordModal = false"
            class="px-4 py-2.5 text-base font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer">
            {{ t('accountSecurity.cancel') }}
          </button>
          <button type="submit" :disabled="isSubmittingPwd"
            class="px-5 py-2.5 text-base font-semibold bg-green-600 hover:bg-green-700 text-white rounded-xl transition disabled:opacity-50 cursor-pointer">
            {{ isSubmittingPwd ? t('accountSecurity.saving') : t('accountSecurity.updatePassword') }}
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- Change Email Modal -->
  <div v-if="showEmailModal"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
    <div class="relative w-full max-w-md bg-white rounded-2xl shadow-xl p-6 flex flex-col border border-slate-100">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-xl font-bold text-slate-900">{{ t('accountSecurity.changeEmailAddress') }}</h3>
        <button type="button" @click="showEmailModal = false"
          class="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 text-base font-bold cursor-pointer"
          :aria-label="t('accountSecurity.closeModal')">
          ✕
        </button>
      </div>

      <form @submit.prevent="submitChangeEmail" class="flex flex-col gap-4">
        <div>
          <label class="text-base font-semibold text-slate-700 block mb-1.5">{{ t('accountSecurity.newEmailAddress') }}</label>
          <div class="flex gap-2">
            <input :aria-label="t('accountSecurity.newEmailAddress')" v-model="emailForm.newEmail" type="email" required
              class="w-full text-base px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-slate-900"
              placeholder="newemail@example.com" />
            <button type="button" @click="sendChangeEmailOtp" :disabled="isSendingEmailOtp || !emailForm.newEmail"
              class="shrink-0 text-base font-semibold bg-green-50 text-green-600 border border-green-200 hover:bg-green-100 px-3.5 py-2.5 rounded-xl transition disabled:opacity-50 cursor-pointer">
              {{ isSendingEmailOtp ? t('accountSecurity.sending') : t('accountSecurity.sendOtp') }}
            </button>
          </div>
        </div>

        <div>
          <label class="text-base font-semibold text-slate-700 block mb-1.5">{{ t('accountSecurity.currentPassword') }}</label>
          <input :aria-label="t('accountSecurity.currentPassword')" v-model="emailForm.password" type="password" required
            class="w-full text-base px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none text-slate-900"
            :placeholder="t('accountSecurity.verifyWithPassword')" />
        </div>

        <div>
          <label class="text-base font-semibold text-slate-700 block mb-1.5">{{ t('accountSecurity.emailOtp') }}</label>
          <input :aria-label="t('accountSecurity.emailOtp')" v-model="emailForm.otpCode" type="text" maxlength="6" required
            class="w-full text-base px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none tracking-widest text-center font-bold text-slate-900"
            placeholder="123456" />
        </div>

        <div class="flex items-center justify-end gap-3 mt-2">
          <button type="button" @click="showEmailModal = false"
            class="px-4 py-2.5 text-base font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer">
            {{ t('accountSecurity.cancel') }}
          </button>
          <button type="submit" :disabled="isSubmittingEmail"
            class="px-5 py-2.5 text-base font-semibold bg-green-600 hover:bg-green-700 text-white rounded-xl transition disabled:opacity-50 cursor-pointer">
            {{ isSubmittingEmail ? t('accountSecurity.updating') : t('accountSecurity.updateEmail') }}
          </button>
        </div>
      </form>
    </div>
  </div>
  <!-- </div> -->
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import type { Component } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  IonHeader,
  IonToolbar,
  IonButtons,
  IonBackButton,
  IonTitle,
} from '@ionic/vue'
import {
  AtSign,
  BadgeCheck,
  Bolt,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  Mail,
  Share2,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.store'
import { useWalletStore } from '../stores/wallet.store'
import { sendEmailOtp } from '../services/authService'

const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()
const walletStore = useWalletStore()

const showPasswordModal = ref(false)
const isSubmittingPwd = ref(false)
const showCurrentPwd = ref(false)
const showNewPwd = ref(false)
const pwdForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const showEmailModal = ref(false)
const isSubmittingEmail = ref(false)
const isSendingEmailOtp = ref(false)
const emailForm = reactive({
  newEmail: '',
  password: '',
  otpCode: '',
})

function handleRowClick(rowId: string) {
  if (rowId === 'password') {
    pwdForm.currentPassword = ''
    pwdForm.newPassword = ''
    pwdForm.confirmPassword = ''
    showCurrentPwd.value = false
    showNewPwd.value = false
    showPasswordModal.value = true
  } else if (rowId === 'email') {
    emailForm.newEmail = ''
    emailForm.password = ''
    emailForm.otpCode = ''
    showEmailModal.value = true
  } else if (rowId === 'phone') {
    showToast(t('accountSecurity.phoneUpdatesMessage'))
  } else if (rowId === 'provider' || rowId === 'social') {
    showToast(t('accountSecurity.providerVerified'))
  }
}

async function submitChangePassword() {
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    showToast(t('accountSecurity.passwordsDoNotMatch'))
    return
  }
  isSubmittingPwd.value = true
  try {
    await authStore.changePassword({
      currentPassword: pwdForm.currentPassword,
      newPassword: pwdForm.newPassword,
      confirmPassword: pwdForm.confirmPassword,
    })
    showToast(t('accountSecurity.passwordUpdated'))
    showPasswordModal.value = false
  } catch (err: any) {
    showToast(err?.message || t('accountSecurity.passwordUpdateFailed'))
  } finally {
    isSubmittingPwd.value = false
  }
}

async function sendChangeEmailOtp() {
  if (!emailForm.newEmail || !emailForm.newEmail.includes('@')) {
    showToast(t('accountSecurity.invalidEmail'))
    return
  }
  isSendingEmailOtp.value = true
  try {
    await sendEmailOtp(emailForm.newEmail)
    showToast(t('accountSecurity.otpSent', { email: emailForm.newEmail }))
  } catch (err: any) {
    showToast(err?.message || t('accountSecurity.otpSendFailed'))
  } finally {
    isSendingEmailOtp.value = false
  }
}

async function submitChangeEmail() {
  if (!emailForm.newEmail || !emailForm.password || !emailForm.otpCode) {
    showToast(t('accountSecurity.emailFieldsRequired'))
    return
  }
  isSubmittingEmail.value = true
  try {
    await authStore.changeEmail({
      newEmail: emailForm.newEmail,
      password: emailForm.password,
      otpCode: emailForm.otpCode,
    })
    showToast(t('accountSecurity.emailUpdated'))
    showEmailModal.value = false
    if (authStore.user) {
      authStore.user.email = emailForm.newEmail
    }
  } catch (err: any) {
    showToast(err?.message || t('accountSecurity.emailUpdateFailed'))
  } finally {
    isSubmittingEmail.value = false
  }
}

interface CredentialRow {
  id: string
  icon: 'security' | 'smartphone' | 'mail' | 'hub' | 'password'
  title: string
  subtitle?: string
  value?: string
  valueMuted?: boolean
  verified?: boolean
}

interface ToggleRow {
  id: 'bio' | 'seamless' | 'walletPin'
  icon: 'fingerprint' | 'bolt' | 'payments'
  titleKey: string
  subtitleKey: string
  toastLabelKey: string
  enabled: boolean
}

const credentialIconMap: Record<CredentialRow['icon'], Component> = {
  security: ShieldCheck,
  smartphone: Smartphone,
  mail: Mail,
  hub: Share2,
  password: KeyRound,
}

const toggleIconMap: Record<ToggleRow['icon'], Component> = {
  fingerprint: Fingerprint,
  bolt: Bolt,
  payments: CreditCard,
}

const SECURITY_PREFS_KEY = 'shopkh_security_prefs_v1'
function loadSecurityPrefs(): { bio: boolean; seamless: boolean } {
  try {
    const raw = localStorage.getItem(SECURITY_PREFS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        bio: typeof parsed.bio === 'boolean' ? parsed.bio : true,
        seamless: typeof parsed.seamless === 'boolean' ? parsed.seamless : true,
      }
    }
  } catch {
    // ignore storage errors
  }
  return { bio: true, seamless: true }
}

const initialPrefs = loadSecurityPrefs()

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
  const phoneVal = p && p.length > 7
    ? `${p.slice(0, 4)} •••• ${p.slice(-4)}`
    : (isGoogleProvider.value ? t('accountSecurity.notConfigured') : '+855 88 •••• 1349')

  const e = authStore.user?.email || 'sarah.tan@gmail.com'
  let emailVal = e
  if (e.includes('@')) {
    const [n, d] = e.split('@')
    emailVal = `${n.slice(0, 1)}••••••${n.slice(-1)}@${d}`
  }

  const socialStatus = isGoogleProvider.value
    ? t('accountSecurity.googleConnected')
    : (authStore.user?.provider || t('accountSecurity.googleLinked'))

  return [
    { id: 'provider', icon: 'security', title: t('accountSecurity.loginProvider'), value: isGoogleProvider.value ? t('accountSecurity.googleAccount') : (authStore.user?.provider || t('accountSecurity.passwordDirect')), verified: true },
    { id: 'phone', icon: 'smartphone', title: t('accountSecurity.phoneNumber'), value: phoneVal, verified: Boolean(p) },
    { id: 'email', icon: 'mail', title: t('accountSecurity.emailAddress'), value: emailVal, verified: true },
    { id: 'social', icon: 'hub', title: t('accountSecurity.socialMediaAccounts'), value: socialStatus, verified: isGoogleProvider.value },
    { id: 'password', icon: 'password', title: t('accountSecurity.passwordRecovery'), subtitle: isGoogleProvider.value ? t('accountSecurity.protectedByGoogle') : t('accountSecurity.updatePasswordSecurely') },
  ]
})

const toggleRows = reactive<ToggleRow[]>([
  {
    id: 'bio',
    icon: 'fingerprint',
    titleKey: 'accountSecurity.biometricLogin',
    subtitleKey: 'accountSecurity.biometricSubtitle',
    toastLabelKey: 'accountSecurity.biometricAuthentication',
    enabled: initialPrefs.bio,
  },
  {
    id: 'seamless',
    icon: 'bolt',
    titleKey: 'accountSecurity.quickLogin',
    subtitleKey: 'accountSecurity.quickLoginSubtitle',
    toastLabelKey: 'accountSecurity.seamlessLogin',
    enabled: initialPrefs.seamless,
  },
  {
    id: 'walletPin',
    icon: 'payments',
    titleKey: 'accountSecurity.walletLock',
    subtitleKey: 'accountSecurity.walletLockSubtitle',
    toastLabelKey: 'accountSecurity.walletPaymentSecurityLock',
    enabled: walletStore.requirePinForPayment,
  },
])

const activeSecurityCount = computed(() => {
  const togglesEnabled = toggleRows.filter((r) => r.enabled).length
  const emailVerified = Boolean(authStore.user?.email || true) ? 1 : 0
  return togglesEnabled + emailVerified
})

const securityScoreLabel = computed(() => {
  if (activeSecurityCount.value >= 4) return t('accountSecurity.maximumProtection')
  if (activeSecurityCount.value >= 3) return t('accountSecurity.strongProtection')
  return t('accountSecurity.standardProtection')
})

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
  if (row.id === 'walletPin') {
    walletStore.setRequirePinForPayment(row.enabled)
  } else {
    try {
      const bioRow = toggleRows.find((r) => r.id === 'bio')
      const seamlessRow = toggleRows.find((r) => r.id === 'seamless')
      localStorage.setItem(
        SECURITY_PREFS_KEY,
        JSON.stringify({
          bio: bioRow?.enabled ?? true,
          seamless: seamlessRow?.enabled ?? true,
        })
      )
    } catch {
      // ignore storage errors
    }
  }
  showToast(t('accountSecurity.toggleUpdated', {
    preference: t(row.toastLabelKey),
    state: t(row.enabled ? 'accountSecurity.enabled' : 'accountSecurity.disabled'),
  }))
}
</script>

<style scoped>
.row {
  position: relative;
}

.row+.row::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  left: 3.5rem;
  height: 1px;
  background: #f1f5f9;
}
</style>