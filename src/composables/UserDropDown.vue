<script setup lang="ts">
import { ref, computed } from "vue"
import { useClickOutside } from "../composables/useClickOutside.ts"
import { logout } from "../services/authService.ts"
import LogoStore from "../assets/LogoStore.png"
import { LogOut, User, ArrowLeftRight, ChevronUp, ChevronRight } from "lucide-vue-next"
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

function handleNavigation(destination: "profile" | "switch") {
  open.value = false
  emit("closeSidebar")

  if (destination === "profile") {
    router.push({ name: "profile" })
  } else if (destination === "switch") {
    router.push({ name: "register" })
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
    <button
      v-if="isSidebarBottom && !collapsed"
      type="button"
      @click="toggleDropdown"
      class="w-full flex items-center justify-between gap-3 p-2 rounded-xl text-neutral-50 hover:bg-[#0f8a3f] hover:text-white transition-all cursor-pointer group text-left border border-white/5 active:scale-[0.99] touch-manipulation"
      title="User Profile & Settings"
      aria-label="User Profile"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="relative shrink-0">
          <img
            :src="avatarSrc"
            :alt="userName"
            class="w-9 h-9 rounded-full object-cover border border-white/20 bg-white shadow-xs"
            @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)"
          />
          <span class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#14A44D]"></span>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-xs font-bold text-white truncate leading-tight">{{ userName }}</p>
          <div class="flex items-center gap-1.5 mt-0.5">
            <span class="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold uppercase bg-white/20 text-neutral-100 tracking-wider">
              {{ userRole }}
            </span>
          </div>
        </div>
      </div>
      <ChevronUp class="w-4 h-4 text-white/60 group-hover:text-white transition-transform shrink-0" :class="open ? 'rotate-180' : ''" />
    </button>

    <!-- Trigger Option 2: Sidebar Bottom (Collapsed) -->
    <button
      v-else-if="isSidebarBottom && collapsed"
      type="button"
      @click="toggleDropdown"
      class="flex items-center justify-center p-2 rounded-xl text-neutral-50 hover:bg-[#0f8a3f] hover:text-white transition-all cursor-pointer relative group"
      :title="userName"
      aria-label="User Profile"
    >
      <div class="relative shrink-0">
        <img
          :src="avatarSrc"
          :alt="userName"
          class="w-8 h-8 rounded-full object-cover border border-white/20 bg-white shadow-xs"
          @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)"
        />
        <span class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border-2 border-[#14A44D]"></span>
      </div>
    </button>

    <!-- Trigger Option 3: Top Navbar (Modern clean button) -->
    <button
      v-else
      type="button"
      @click="toggleDropdown"
      class="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 transition active:scale-95 cursor-pointer touch-manipulation focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
      aria-label="Profile Menu"
    >
      <div class="relative shrink-0">
        <img
          :src="avatarSrc"
          :alt="userName"
          class="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border border-slate-200 bg-white shadow-xs ring-1 ring-slate-100"
          @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)"
        />
        <span class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white"></span>
      </div>
    </button>

    <!-- Clean Modern Dropdown / Modal -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95 translate-y-1"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-1"
    >
      <div
        v-if="open"
        class="absolute z-50 rounded-2xl bg-white shadow-2xl border border-slate-100 p-2 overflow-hidden ring-1 ring-black/5"
        :class="dropdownPositionClasses"
      >
        <!-- Header: User Identity Profile -->
        <div class="p-3 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3 mb-1.5">
          <img
            :src="avatarSrc"
            :alt="userName"
            class="w-10 h-10 rounded-full object-cover border border-white bg-white shadow-xs shrink-0"
            @error="(e) => ((e.target as HTMLImageElement).src = LogoStore)"
          />
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5">
              <p class="font-bold text-sm text-slate-900 truncate leading-snug">{{ userName }}</p>
            </div>
            <p class="text-xs text-slate-500 truncate mt-0.5">{{ userEmail }}</p>
            <span class="inline-block mt-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 tracking-wider">
              {{ userRole }}
            </span>
          </div>
        </div>

        <!-- Clean Menu Actions: ONLY View Profile, Switch Account, and Logout -->
        <div class="space-y-1">
          <!-- 1. View Profile Account -->
          <button
            type="button"
            @click="handleNavigation('profile')"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/70 transition-all cursor-pointer group active:scale-[0.98] touch-manipulation"
          >
            <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
              <User class="w-4 h-4" />
            </div>
            <div class="flex-1 text-left min-w-0">
              <p class="text-xs font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                {{ languageStore.currentLocale === 'km' ? 'ប្រវត្តិរូបគណនី' : 'View Profile' }}
              </p>
              <p class="text-[11px] text-slate-400 truncate">
                {{ languageStore.currentLocale === 'km' ? 'ព័ត៌មានគណនី និងសុវត្ថិភាព' : 'Account details & security' }}
              </p>
            </div>
            <ChevronRight class="w-4 h-4 text-slate-300 group-hover:text-emerald-500 transition-colors shrink-0" />
          </button>

          <!-- 2. Switch Account -->
          <button
            type="button"
            @click="handleNavigation('switch')"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-700 hover:text-sky-700 hover:bg-sky-50/70 transition-all cursor-pointer group active:scale-[0.98] touch-manipulation"
          >
            <div class="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 group-hover:bg-sky-100 transition-colors">
              <ArrowLeftRight class="w-4 h-4" />
            </div>
            <div class="flex-1 text-left min-w-0">
              <p class="text-xs font-bold leading-snug text-slate-900 group-hover:text-sky-700">
                {{ languageStore.currentLocale === 'km' ? 'ប្ដូរគណនី' : 'Switch Account' }}
              </p>
              <p class="text-[11px] text-slate-400 truncate">
                {{ languageStore.currentLocale === 'km' ? 'ចូលដោយប្រើគណនីផ្សេង' : 'Sign in to another account' }}
              </p>
            </div>
            <ChevronRight class="w-4 h-4 text-slate-300 group-hover:text-sky-500 transition-colors shrink-0" />
          </button>

          <div class="my-1 border-t border-slate-100"></div>

          <!-- 3. Logout -->
          <button
            type="button"
            @click="handleLogout"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-700 hover:text-rose-700 hover:bg-rose-50/80 transition-all cursor-pointer group active:scale-[0.98] touch-manipulation"
          >
            <div class="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 group-hover:bg-rose-100 transition-colors">
              <LogOut class="w-4 h-4" />
            </div>
            <div class="flex-1 text-left min-w-0">
              <p class="text-xs font-bold leading-snug text-slate-900 group-hover:text-rose-700">
                {{ t('profile.logout') }}
              </p>
              <p class="text-[11px] text-slate-400 truncate">
                {{ languageStore.currentLocale === 'km' ? 'ចាកចេញពីប្រព័ន្ធ' : 'End your current session' }}
              </p>
            </div>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
