<script setup lang="ts">
import { ref, computed } from "vue"
import { useClickOutside } from "../composables/useClickOutside.ts"
import { logout } from "../services/authService.ts"
import LogoStore from "../assets/tola-store.webp"
import { LogOut, User, ArrowLeftRight, ChevronUp, ChevronDown, ChevronRight } from "lucide-vue-next"
import { useRouter } from "vue-router"
import Swal from "sweetalert2"
import { useI18n } from "vue-i18n"
import { useAuthStore } from "../stores/auth.store"
import { useLanguageStore } from "../stores/language.store"

interface Props {
  collapsed?: boolean
  placement?: "bottom-end" | "top-start" | "top-end"
  isSidebarBottom?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: false,
  placement: "bottom-end",
  isSidebarBottom: false,
})

const emit = defineEmits<{
  (e: "closeSidebar"): void
}>()

const router = useRouter()
const authStore = useAuthStore()
const languageStore = useLanguageStore()
const { t } = useI18n()

const open = ref(false)
const containerRef = ref<HTMLElement | null>(null)

useClickOutside(containerRef, () => {
  open.value = false
})

function toggleDropdown() {
  open.value = !open.value
}

function handleNavigation(destination: "profile" | "switch" | "profile-setting") {
  open.value = false
  emit("closeSidebar")

  if (destination === "profile") {
    router.push({ name: "profile" })
  } else if (destination === "switch") {
    router.push({ name: "register" })
  } else if (destination === "profile-setting") {
    router.push({ name: "profile-setting" })
  }
}

const handleLogout = async () => {
  open.value = false
  emit("closeSidebar")

  await Swal.fire({
    title: t("profile.logout_confirm.title"),
    icon: "question",
    confirmButtonColor: "#14A44D",
    cancelButtonColor: "#ef4444",
    confirmButtonText: t("profile.logout_confirm.confirm"),
    cancelButtonText: t("profile.logout_confirm.cancel"),
    showCancelButton: true,
    showLoaderOnConfirm: true,
    preConfirm: async () => {
      await logout()
      await router.push({ name: "register" })
    },
  })
}

const userName = computed(() => {
  const u = authStore.user
  if (!u) return "Administrator"
  const fullName = `${u.firstName || ""} ${u.lastName || ""}`.trim()
  return fullName || u.email || "Admin User"
})

const userEmail = computed(() => {
  return authStore.user?.email || authStore.user?.phoneNumber || "admin@shopkh.com"
})

const userRole = computed(() => {
  return authStore.normalizedRole || "ADMIN"
})

const isGoogleUser = computed(() => {
  const prov = (authStore.user?.provider || "").toUpperCase()
  return prov.includes("GOOGLE") || (Boolean(authStore.user?.email) && !authStore.user?.phoneNumber)
})

const avatarSrc = computed(() => {
  return authStore.userAvatar || authStore.user?.avatar || LogoStore
})

const dropdownPositionClasses = computed(() => {
  if (props.isSidebarBottom) {
    if (props.collapsed) {
      return "bottom-0 left-full ml-3"
    }
    return "bottom-full mb-2 left-0 right-0 sm:right-auto sm:w-80"
  }

  // Top navbar default: dropdown downwards aligned to right edge
  return "top-full mt-2 right-0 w-[290px] sm:w-[320px]"
})
</script>

<template>
  <div ref="containerRef" class="relative inline-block" :class="isSidebarBottom && !collapsed ? 'w-full' : ''">
    <!-- Trigger Option 1: Sidebar Bottom (Expanded) -->
    <button v-if="isSidebarBottom && !collapsed" type="button" @click="toggleDropdown"
      class="w-full flex items-center justify-between gap-3 p-2 rounded-xl text-neutral-50 hover:bg-[#0f8a3f] hover:text-white transition-all cursor-pointer group text-left border border-white/5 active:scale-[0.99] touch-manipulation"
      title="User Profile & Settings" aria-label="User Profile" :aria-expanded="open" aria-controls="user-profile-menu">
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="relative shrink-0">
          <img :src="avatarSrc" :alt="userName"
            class="w-9 h-9 rounded-full object-cover border border-white/20 bg-white shadow-xs"
            @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)" />
          <span
            class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 border-2 border-green-500"></span>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-xs font-bold text-white truncate leading-tight">{{ userName }}</p>
          <div class="flex items-center gap-1.5 mt-0.5">
            <span
              class="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold uppercase bg-white/20 text-neutral-100 tracking-wider">
              {{ userRole }}
            </span>
          </div>
        </div>
      </div>
      <ChevronUp aria-hidden="true" class="w-4 h-4 text-white/60 group-hover:text-white transition-transform shrink-0"
        :class="open ? 'rotate-180' : ''" />
    </button>

    <!-- Trigger Option 2: Sidebar Bottom (Collapsed) -->
    <button v-else-if="isSidebarBottom && collapsed" type="button" @click="toggleDropdown"
      class="flex items-center justify-center p-2 rounded-xl text-neutral-50 hover:bg-[#0f8a3f] hover:text-white transition-all cursor-pointer relative group"
      :title="userName" aria-label="User Profile" :aria-expanded="open" aria-controls="user-profile-menu">
      <div class="relative shrink-0">
        <img :src="avatarSrc" :alt="userName"
          class="w-8 h-8 rounded-full object-cover border border-white/20 bg-white shadow-xs"
          @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)" />
        <span
          class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-400 border-2 border-green-500"></span>
      </div>
    </button>

    <!-- Trigger Option 3: Top Navbar (Modern clean button) -->
    <button v-else type="button" @click="toggleDropdown"
      class="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1 rounded-full sm:rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 border border-transparent sm:border-slate-200/60 sm:dark:border-white/10 transition active:scale-95 cursor-pointer touch-manipulation focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
      aria-label="Profile Menu" :aria-expanded="open" aria-controls="user-profile-menu">
      <div class="relative shrink-0">
        <img :src="avatarSrc" :alt="userName"
          class="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 shadow-xs"
          @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)" />
        <span
          class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#111318]"></span>
      </div>
      <div class="hidden sm:flex flex-col text-left pr-0.5">
        <span class="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight truncate max-w-27.5">{{
          userName }}</span>
        <span class="text-[10px] text-slate-400 dark:text-slate-500 leading-none mt-0.5">{{ userRole }}</span>
      </div>
      <ChevronDown aria-hidden="true"
        class="hidden sm:block w-3.5 h-3.5 text-slate-400 dark:text-slate-500 transition-transform duration-200"
        :class="open ? 'rotate-180' : ''" />
    </button>

    <!-- Clean Modern Dropdown / Modal -->
    <Transition enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95 translate-y-1" enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in" leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-1">
      <div v-if="open" id="user-profile-menu"
        class="absolute z-50 rounded-md bg-gray-50 dark:bg-[#161a23] dark:shadow-black/70 border border-slate-100 dark:border-white/10 p-2 overflow-hidden ring-1 ring-black/5 dark:ring-white/5"
        :class="dropdownPositionClasses">
        <!-- Header: User Identity Profile -->
        <div
          class="p-3 rounded-md bg-slate-50/80 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-center gap-3 mb-1.5">
          <img :src="avatarSrc" :alt="userName"
            class="w-10 h-10 rounded-full object-cover border border-white dark:border-white/10 bg-white shadow-xs shrink-0"
            @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)" />
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5">
              <p class="font-bold text-sm text-slate-900 dark:text-slate-100 truncate leading-snug">{{ userName }}</p>
            </div>
            <p class="text-[14px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{{ userEmail }}</p>
            <div class="flex items-center gap-1.5 mt-1">
              <span
                class="inline-block px-1.5 py-0.5 rounded-md text-[10px] uppercase bg-green-200 dark:bg-emerald-950/50 text-emerald-800 dark:text-green-400 tracking-wider">
                {{ userRole }}
              </span>
              <span v-if="isGoogleUser"
                class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-gray-50 dark:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 shadow-2xs">
                <svg class="w-2.5 h-2.5" viewBox="0 0 24 24">
                  <path fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                  <path fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Google
              </span>
            </div>
          </div>
        </div>

        <!-- Clean Menu Actions: ONLY View Profile, Switch Account, and Logout -->
        <div class="space-y-1">
          <!-- 1. View Profile Account -->
          <button type="button" @click="handleNavigation('profile-setting')"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 transition-all cursor-pointer group active:scale-[0.98] touch-manipulation">
            <div
              class="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-green-500 dark:text-green-400 flex items-center justify-center shrink-0 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/50 transition-colors">
              <User aria-hidden="true" class="w-4 h-4" />
            </div>
            <div class="flex-1 text-left min-w-0">
              <p
                class="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 group-hover:text-green-600 dark:group-hover:text-green-400">
                {{ languageStore.currentLocale === 'km' ? 'ប្រវត្តិរូបគណនី' : 'View Profile' }}
              </p>
              <p class="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                {{ languageStore.currentLocale === 'km' ? 'ព័ត៌មានគណនី និងសុវត្ថិភាព' : 'Account details & security' }}
              </p>
            </div>
            <ChevronRight aria-hidden="true"
              class="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-green-500 transition-colors shrink-0" />
          </button>

          <!-- 2. Switch Account -->
          <button type="button" @click="handleNavigation('switch')"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-700 dark:text-slate-300 hover:text-green-700 dark:hover:text-green-400 hover:bg-green-50/70 dark:hover:bg-green-950/30 transition-all cursor-pointer group active:scale-[0.98] touch-manipulation">
            <div
              class="w-8 h-8 rounded-lg bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0 group-hover:bg-green-100 dark:group-hover:bg-green-900/50 transition-colors">
              <ArrowLeftRight aria-hidden="true" class="w-4 h-4" />
            </div>
            <div class="flex-1 text-left min-w-0">
              <p
                class="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-400">
                {{ languageStore.currentLocale === 'km' ? 'ប្ដូរគណនី' : 'Switch Account' }}
              </p>
              <p class="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                {{ languageStore.currentLocale === 'km' ? 'ចូលដោយប្រើគណនីផ្សេង' : 'Sign in to another account' }}
              </p>
            </div>
            <ChevronRight aria-hidden="true"
              class="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-sky-500 transition-colors shrink-0" />
          </button>

          <div class="my-1 border-t border-slate-100 dark:border-white/10"></div>

          <!-- 3. Logout -->
          <button type="button" @click="handleLogout"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-700 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50/80 dark:hover:bg-rose-950/30 transition-all cursor-pointer group active:scale-[0.98] touch-manipulation">
            <div
              class="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 group-hover:bg-rose-100 dark:group-hover:bg-rose-900/50 transition-colors">
              <LogOut aria-hidden="true" class="w-4 h-4" />
            </div>
            <div class="flex-1 text-left min-w-0">
              <p
                class="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 group-hover:text-rose-700 dark:group-hover:text-rose-400">
                {{ t('profile.logout') }}
              </p>
              <p class="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                {{ languageStore.currentLocale === 'km' ? 'ចាកចេញពីប្រព័ន្ធ' : 'End your current session' }}
              </p>
            </div>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
