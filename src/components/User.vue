<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth.store'
import type { UserContent } from '../types/user'
import {
  Users,
  UserCheck,
  UserMinus,
  ShieldCheck,
  User as UserIcon,
  Plus,
  Search,
  Filter,
  Mail,
  Phone,
  MessageSquare,
  Edit,
  Trash2,
  X,
  Eye,
  RefreshCw,
  Copy,
  Check,
  AlertCircle,
  MapPin,
  Laptop,
  Globe,
  Home,
  CheckCircle2,
} from 'lucide-vue-next'
import { normalizeRole, toAppRole, VALID_ROLES } from '../utils/security'
import { updateSupportChatAccess } from '../services/authService'

const authStore = useAuthStore()

// Primary API State
const users = ref<UserContent[]>([])
const isLoading = ref(false)
const apiError = ref<string | null>(null)
const toastMessage = ref<string | null>(null)
const copiedId = ref<string | null>(null)

// Pagination State (1-based for UI consistency with other admin pages)
const currentPage = ref(1)
const pageSize = ref(10)
const totalPages = ref(1)
const totalElements = ref(0)

// Filter States
const searchQuery = ref('')
const selectedRole = ref<string>('All')
const selectedStatus = ref<string>('All')

// Detail Modal
const selectedUser = ref<UserContent | null>(null)
const isDetailModalOpen = ref(false)

// Form / Edit Modal States
const isModalOpen = ref(false)
const isEditMode = ref(false)
const editUserId = ref<string | null>(null)
const formFirstName = ref('')
const formLastName = ref('')
const formEmail = ref('')
const formPhone = ref('')
const formAddress = ref('')
const formRole = ref<string>('ROLE_USER')
const formStatus = ref<string>('ACTIVE')
const updatingSupportAccess = ref(false)

// Toast helper
function showToast(msg: string) {
  toastMessage.value = msg
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = null
  }, 2500)
}

// Copy helper
async function copyToClipboard(text: string, idKey?: string) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    if (idKey) copiedId.value = idKey
    showToast('Copied to clipboard!')
    setTimeout(() => {
      if (copiedId.value === idKey) copiedId.value = null
    }, 2000)
  } catch {
    showToast('Failed to copy')
  }
}

// Format Name & Initials
function getFullName(u: UserContent): string {
  return [u.firstName, u.lastName].filter(Boolean).join(' ').trim() || u.email
}

function getUserId(u: UserContent | null | undefined): string {
  return u?.userId || u?.id || ''
}

function getInitials(u: UserContent): string {
  const first = u.firstName ? u.firstName.charAt(0).toUpperCase() : ''
  const last = u.lastName ? u.lastName.charAt(0).toUpperCase() : ''
  return (first + last) || u.email.charAt(0).toUpperCase() || 'U'
}

function getAvatarBg(email: string): string {
  const colors = [
    'from-blue-500 to-indigo-600',
    'from-emerald-500 to-teal-600',
    'from-purple-500 to-pink-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-red-600',
    'from-cyan-500 to-blue-600'
  ]
  let hash = 0
  for (let i = 0; i < email.length; i++) {
    hash = email.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

// Fetch users directly from /auth/viewAll API endpoint
async function fetchUsers(page = currentPage.value - 1, size = pageSize.value) {
  isLoading.value = true
  apiError.value = null
  try {
    const res = await authStore.fetchAllUsers(page, size)
    const content = Array.isArray(res?.content)
      ? res.content
      : Array.isArray((res as any)?.data)
        ? (res as any).data
        : Array.isArray(res)
          ? res
          : []

    users.value = content.map((item: any) => ({
      ...item,
      userId: item.userId || item.id || '',
      id: item.id || item.userId || '',
      addresses: Array.isArray(item.addresses) ? item.addresses : []
    }))

    currentPage.value = (typeof res?.number === 'number' ? res.number : page) + 1
    pageSize.value = res?.size || size
    totalElements.value = typeof res?.totalElements === 'number' ? res.totalElements : content.length
    totalPages.value = res?.totalPage || Math.max(1, Math.ceil(totalElements.value / (res?.size || size)))
  } catch (err: any) {
    console.error('Error fetching users from /auth/viewAll:', err)
    apiError.value = err?.message || 'Failed to fetch users from /auth/viewAll'
    users.value = []
    totalElements.value = 0
    totalPages.value = 1
  } finally {
    isLoading.value = false
  }
}

// Stats computed properties
const totalUsersCount = computed(() => totalElements.value || users.value.length)
const activeUsersCount = computed(() => users.value.filter(u => u.status === 'ACTIVE').length)
const adminUsersCount = computed(() => users.value.filter(u => toAppRole(u.role) === 'ADMIN' || toAppRole(u.role) === 'SUPER_ADMIN').length)

function getRoleBadgeMeta(roleStr: string) {
  const norm = toAppRole(roleStr) || 'USER'
  switch (norm) {
    case 'SUPER_ADMIN':
      return { label: 'Super Admin', class: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60' }
    case 'ADMIN':
      return { label: 'Admin', class: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900/60' }
    case 'SUPERVISOR':
      return { label: 'Supervisor', class: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900/60' }
    case 'MANAGER':
      return { label: 'Manager', class: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/60' }
    case 'AUDIT':
      return { label: 'Audit', class: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60' }
    case 'DBA':
      return { label: 'DBA', class: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-900/60' }
    case 'SALE':
      return { label: 'Sales', class: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60' }
    default:
      return { label: 'User', class: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10' }
  }
}

// Telegram deep link formatter
function getTelegramUrl(phone: string | null | undefined): string {
  if (!phone) return '#'
  let clean = phone.replace(/[^\d+]/g, '')
  if (clean.startsWith('+')) {
    return `https://t.me/${clean}`
  }
  if (clean.startsWith('0')) {
    clean = '+855' + clean.slice(1)
    return `https://t.me/${clean}`
  }
  return `https://t.me/+${clean}`
}

// SMS link formatter
function getSmsUrl(phone: string | null | undefined): string {
  if (!phone) return '#'
  const clean = phone.replace(/[^\d+]/g, '')
  return `sms:${clean}`
}

// Mailto link formatter
function getMailtoUrl(email: string | null | undefined): string {
  if (!email) return '#'
  return `mailto:${email}`
}

// Filtered users for search & local filters
const filteredUsers = computed(() => {
  return users.value.filter(u => {
    const q = searchQuery.value.trim().toLowerCase()
    const matchesSearch =
      !q ||
      getFullName(u).toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.phoneNumber && u.phoneNumber.toLowerCase().includes(q)) ||
      getUserId(u).toLowerCase().includes(q) ||
      (u.address && u.address.toLowerCase().includes(q)) ||
      (u.deviceName && u.deviceName.toLowerCase().includes(q)) ||
      (u.ipAddress && u.ipAddress.toLowerCase().includes(q)) ||
      (u.addresses && u.addresses.some(a =>
        a.address?.toLowerCase().includes(q) ||
        a.recipientName?.toLowerCase().includes(q) ||
        a.phoneNumber?.toLowerCase().includes(q)
      ))

    const matchesRole =
      selectedRole.value === 'All' ||
      normalizeRole(u.role) === normalizeRole(selectedRole.value)

    const matchesStatus =
      selectedStatus.value === 'All' ||
      u.status === selectedStatus.value

    return matchesSearch && matchesRole && matchesStatus
  })
})

// Pagination matching other admin pages
const displayedPages = computed(() => {
  const total = totalPages.value
  const cur = currentPage.value
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: (number | string)[] = [1]
  if (cur > 3) pages.push('…')
  const start = Math.max(2, cur - 1)
  const end = Math.min(total - 1, cur + 1)
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  if (cur < total - 2) pages.push('…')
  pages.push(total)
  return pages
})

function goToPage(page: number) {
  if (page < 1 || page > totalPages.value || page === currentPage.value) return
  currentPage.value = page
  fetchUsers(page - 1, pageSize.value)
}

function handlePageSizeChange() {
  currentPage.value = 1
  fetchUsers(0, pageSize.value)
}

// Modals Handlers
function openDetailModal(user: UserContent) {
  selectedUser.value = user
  isDetailModalOpen.value = true
}

function openAddModal() {
  isEditMode.value = false
  editUserId.value = null
  formFirstName.value = ''
  formLastName.value = ''
  formEmail.value = ''
  formPhone.value = ''
  formAddress.value = ''
  formRole.value = 'ROLE_USER'
  formStatus.value = 'ACTIVE'
  isModalOpen.value = true
}

function openEditModal(user: UserContent) {
  isEditMode.value = true
  editUserId.value = getUserId(user)
  formFirstName.value = user.firstName
  formLastName.value = user.lastName || ''
  formEmail.value = user.email
  formPhone.value = user.phoneNumber || ''
  formAddress.value = user.address || (user.addresses?.[0]?.address ?? '')
  formRole.value = user.role
  formStatus.value = user.status
  isModalOpen.value = true
}

async function setSupportChatAccess(enabled: boolean) {
  if (!authStore.isSuperAdmin || !selectedUser.value || selectedUser.value.role !== 'ROLE_ADMIN') return
  updatingSupportAccess.value = true
  try {
    const userId = getUserId(selectedUser.value)
    const result = await updateSupportChatAccess(userId, enabled)
    const nextValue = result.supportChatEnabled === true
    selectedUser.value.supportChatEnabled = nextValue
    const listedUser = users.value.find(user => getUserId(user) === userId)
    if (listedUser) listedUser.supportChatEnabled = nextValue
    showToast(`Support chat ${nextValue ? 'enabled' : 'disabled'} for this admin`)
    if (userId === authStore.userId) await authStore.fetchCurrentUser()
  } catch (error: any) {
    showToast(error?.message || 'Failed to update support chat access')
  } finally {
    updatingSupportAccess.value = false
  }
}

function saveUser() {
  if (!formFirstName.value || !formEmail.value) {
    showToast('Please fill out first name and email')
    return
  }

  if (isEditMode.value && editUserId.value) {
    const idx = users.value.findIndex(u => getUserId(u) === editUserId.value)
    if (idx !== -1) {
      users.value[idx] = {
        ...users.value[idx],
        firstName: formFirstName.value,
        lastName: formLastName.value || null,
        email: formEmail.value,
        phoneNumber: formPhone.value || null,
        address: formAddress.value || users.value[idx].address || null,
        role: formRole.value,
        status: formStatus.value
      }
      showToast('User updated successfully')
    }
  } else {
    const newUid = crypto.randomUUID ? crypto.randomUUID() : 'usr_' + Date.now()
    const newUser: UserContent = {
      id: newUid,
      userId: newUid,
      firstName: formFirstName.value,
      lastName: formLastName.value || null,
      email: formEmail.value,
      phoneNumber: formPhone.value || null,
      address: formAddress.value || null,
      avatar: null,
      provider: 'DIRECT',
      role: formRole.value,
      status: formStatus.value,
      ipAddress: '127.0.0.1',
      deviceName: navigator.userAgent.includes('Chrome') ? 'Chrome / Web' : 'Browser Session',
      addresses: formAddress.value ? [{
        id: crypto.randomUUID ? crypto.randomUUID() : 'addr_' + Date.now(),
        address: formAddress.value,
        phoneNumber: formPhone.value || null,
        recipientName: [formFirstName.value, formLastName.value].filter(Boolean).join(' '),
        isDefault: true,
        isActive: true,
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0],
        userId: newUid
      }] : []
    }
    users.value.unshift(newUser)
    totalElements.value += 1
    showToast('User created successfully')
  }
  isModalOpen.value = false
}

function toggleUserStatus(user: UserContent) {
  user.status = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  showToast(`User status updated to ${user.status}`)
}

function deleteUser(uid: string) {
  if (confirm('Are you sure you want to remove this user?')) {
    users.value = users.value.filter(u => getUserId(u) !== uid)
    totalElements.value = Math.max(0, totalElements.value - 1)
    showToast('User removed')
  }
}

onMounted(() => {
  fetchUsers(0, pageSize.value)
})
</script>

<template>
  <div class="p-3 sm:p-5 md:p-6 space-y-4 sm:space-y-6">

    <!-- Toast Notification -->
    <div v-if="toastMessage" class="toast toast-top toast-end z-50">
      <div
        class="alert alert-info bg-slate-900 text-white shadow-xl text-xs sm:text-sm py-2 px-3 sm:px-4 rounded-xl flex items-center gap-2">
        <Check class="w-4 h-4 text-[#14A44D]" />
        <span>{{ toastMessage }}</span>
      </div>
    </div>

    <!-- Header Section -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <div class="flex items-center gap-2.5">
          <h1 class="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            User Management
          </h1>
          <!-- <span
            class="badge badge-sm bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 font-mono text-[10px] sm:text-[11px]">
            /auth/viewAll
          </span> -->
        </div>
        <p class="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
          Manage system users, customer profiles, shipping locations, security sessions and roles.
        </p>
      </div>

      <div class="flex items-center gap-2 w-full sm:w-auto">
        <button @click="fetchUsers(currentPage - 1, pageSize)" :disabled="isLoading"
          class="btn btn-outline btn-sm sm:btn-md gap-1.5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 text-xs sm:text-sm flex-1 sm:flex-none"
          title="Refresh Data from API">
          <RefreshCw class="w-3.5 h-3.5 sm:w-4 sm:h-4" :class="{ 'animate-spin': isLoading }" />
          <span>Refresh</span>
        </button>

        <button @click="openAddModal"
          class="btn bg-[#14A44D] hover:bg-[#118c41] text-white btn-sm sm:btn-md gap-1.5 shadow-xs transition-all border-0 text-xs sm:text-sm flex-1 sm:flex-none">
          <Plus class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Add User</span>
        </button>
      </div>
    </div>

    <!-- API Error Banner -->
    <div v-if="apiError"
      class="alert bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300 text-xs py-2.5 px-3.5 rounded-2xl flex items-center justify-between shadow-2xs">
      <div class="flex items-center gap-2">
        <AlertCircle class="w-4 h-4 text-red-600 shrink-0" />
        <div>
          <span class="font-bold">Failed to load /auth/viewAll: </span>
          <span>{{ apiError }}</span>
        </div>
      </div>
      <button @click="fetchUsers(currentPage - 1, pageSize)"
        class="btn btn-xs bg-red-600 hover:bg-red-700 text-white border-none rounded-lg px-2.5">
        Retry
      </button>
    </div>

    <!-- Stats Grid: STRICTLY 1 ROW on both Mobile & Desktop with responsive card layout -->
    <div class="grid grid-cols-3 gap-2 sm:gap-4">
      <!-- Total Users -->
      <div
        class="card bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/5 shadow-xs sm:shadow-sm p-2.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-1 sm:gap-4 rounded-xl sm:rounded-2xl min-w-0 transition-all hover:border-slate-200 dark:hover:border-white/10">
        <div
          class="p-2 sm:p-3.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl sm:rounded-2xl shrink-0">
          <Users class="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
        <div class="min-w-0 w-full sm:w-auto">
          <p
            class="text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
            Total Users</p>
          <h3 class="text-sm sm:text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5 truncate">{{
            totalUsersCount }}</h3>
        </div>
      </div>

      <!-- Active Users -->
      <div
        class="card bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/5 shadow-xs sm:shadow-sm p-2.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-1 sm:gap-4 rounded-xl sm:rounded-2xl min-w-0 transition-all hover:border-slate-200 dark:hover:border-white/10">
        <div
          class="p-2 sm:p-3.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl sm:rounded-2xl shrink-0">
          <UserCheck class="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
        <div class="min-w-0 w-full sm:w-auto">
          <p
            class="text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
            Active Users</p>
          <h3 class="text-sm sm:text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5 truncate">{{
            activeUsersCount }}</h3>
        </div>
      </div>

      <!-- Admins -->
      <div
        class="card bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/5 shadow-xs sm:shadow-sm p-2.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-1 sm:gap-4 rounded-xl sm:rounded-2xl min-w-0 transition-all hover:border-slate-200 dark:hover:border-white/10">
        <div
          class="p-2 sm:p-3.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-xl sm:rounded-2xl shrink-0">
          <ShieldCheck class="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
        <div class="min-w-0 w-full sm:w-auto">
          <p
            class="text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
            Admins</p>
          <h3 class="text-sm sm:text-2xl font-bold text-slate-800 dark:text-slate-100 mt-0.5 truncate">{{
            adminUsersCount }}</h3>
        </div>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <!-- <div
      class="card bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/5 shadow-xs sm:shadow-sm p-2.5 sm:p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4 transition-colors"> -->
    <!-- Search Input -->
    <div class="relative flex-1 min-w-0">
      <span
        class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500 pointer-events-none">
        <Search class="w-4 h-4" />
      </span>

      <input v-model="searchQuery" type="text"
        placeholder="Search by name, email, phone, location address, device, or ID..."
        class="input input-sm sm:input-md w-full pl-9 pr-8 rounded-xl text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 dark:text-slate-100 focus:outline-none focus:border-[#14A44D] focus:ring-1 focus:ring-[#14A44D]" />

      <button v-if="searchQuery" type="button" @click="searchQuery = ''"
        class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
        aria-label="Clear search">
        <X class="w-3.5 h-3.5" />
      </button>
    </div>

    <!-- Role & Status Selects -->
    <div class="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-3">
      <div
        class="flex items-center gap-1.5 bg-slate-50 dark:bg-white/5 rounded-xl px-2.5 py-1 sm:py-0 border border-slate-200 dark:border-white/10">
        <Filter class="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
        <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">Role:</span>
        <select v-model="selectedRole"
          class="select select-ghost select-xs sm:select-sm font-medium w-full text-xs focus:outline-none bg-transparent dark:text-slate-200">
          <option value="All">All Roles</option>
          <option v-for="r in VALID_ROLES" :key="r" :value="r">{{ r }}</option>
        </select>
      </div>

      <div
        class="flex items-center gap-1.5 bg-slate-50 dark:bg-white/5 rounded-xl px-2.5 py-1 sm:py-0 border border-slate-200 dark:border-white/10">
        <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">Status:</span>
        <select v-model="selectedStatus"
          class="select select-ghost select-xs sm:select-sm font-medium w-full text-xs focus:outline-none bg-transparent dark:text-slate-200">
          <option value="All">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
    </div>
    <!-- </div> -->

    <!-- MOBILE VIEW: Clean Card List (visible on mobile < sm) -->
    <div class="sm:hidden space-y-3">
      <!-- Loading Skeleton for Mobile -->
      <div v-if="isLoading" class="space-y-3">
        <div v-for="n in 3" :key="'mob-skel-' + n"
          class="bg-white dark:bg-[#111318] rounded-2xl p-4 border border-slate-100 dark:border-white/5 animate-pulse space-y-3 shadow-xs">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 bg-slate-200 dark:bg-white/10 rounded-full shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="w-28 h-3.5 bg-slate-200 dark:bg-white/10 rounded"></div>
              <div class="w-40 h-2.5 bg-slate-100 dark:bg-white/5 rounded"></div>
            </div>
            <div class="w-14 h-5 bg-slate-200 dark:bg-white/10 rounded-full"></div>
          </div>
          <div class="h-8 bg-slate-100 dark:bg-white/5 rounded-xl"></div>
          <div class="flex justify-between pt-2 border-t border-slate-100 dark:border-white/5">
            <div class="w-20 h-4 bg-slate-200 dark:bg-white/10 rounded"></div>
            <div class="w-24 h-6 bg-slate-100 dark:bg-white/5 rounded-lg"></div>
          </div>
        </div>
      </div>

      <!-- Empty State for Mobile -->
      <div v-else-if="filteredUsers.length === 0"
        class="text-center py-12 px-4 bg-white dark:bg-[#111318] rounded-2xl border border-slate-100 dark:border-white/5 shadow-xs">
        <div class="w-12 h-12 rounded-2xl bg-[#14A44D]/10 text-[#14A44D] flex items-center justify-center mx-auto mb-3">
          <Users class="w-6 h-6" />
        </div>
        <h3 class="font-bold text-sm text-slate-800 dark:text-slate-100 mb-1">No Users Found</h3>
        <p class="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto mb-4">
          {{ apiError ? 'Could not retrieve users from /auth/viewAll.' : 'No users match your search criteria.' }}
        </p>
        <button v-if="apiError" @click="fetchUsers(currentPage - 1, pageSize)"
          class="btn btn-xs bg-[#14A44D] text-white border-0">
          Try Again
        </button>
        <button v-else-if="searchQuery || selectedRole !== 'All' || selectedStatus !== 'All'"
          @click="searchQuery = ''; selectedRole = 'All'; selectedStatus = 'All'" class="btn btn-xs btn-ghost text-xs">
          Reset Filters
        </button>
        <button v-else @click="openAddModal" class="btn btn-xs bg-[#14A44D] text-white border-0">
          <Plus class="w-3.5 h-3.5" /> Add User
        </button>
      </div>

      <!-- User Mobile Cards -->
      <div v-else v-for="user in filteredUsers" :key="'mob-' + getUserId(user)"
        class="bg-white dark:bg-[#111318] rounded-2xl p-3.5 shadow-xs border border-slate-100 dark:border-white/5 flex flex-col gap-3 transition-all hover:border-slate-200 dark:hover:border-white/10">

        <!-- Top Row: Avatar + Name & Role Badge + Status Badge -->
        <div class="flex items-start justify-between gap-2.5">
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <!-- Avatar -->
            <div
              class="relative w-11 h-11 rounded-full overflow-hidden shrink-0 shadow-xs border border-slate-100 dark:border-white/10">
              <img v-if="user.avatar" :src="user.avatar" :alt="getFullName(user)" class="w-full h-full object-cover"
                referrerpolicy="no-referrer" loading="lazy" />
              <div v-else
                class="w-full h-full flex items-center justify-center text-white text-xs font-bold bg-gradient-to-tr"
                :class="getAvatarBg(user.email)">
                {{ getInitials(user) }}
              </div>
              <span class="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-[#111318]"
                :class="user.status === 'ACTIVE' ? 'bg-[#14A44D]' : 'bg-slate-400'">
              </span>
            </div>

            <!-- Name, Provider & Role -->
            <div class="min-w-0 flex-1">
              <div class="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5 truncate">
                <span class="truncate">{{ getFullName(user) }}</span>
                <span v-if="user.provider"
                  class="badge badge-xs bg-slate-100 dark:bg-white/10 text-[9px] text-slate-500 dark:text-slate-400 shrink-0 border-0">
                  {{ user.provider }}
                </span>
              </div>
              <div class="mt-1">
                <span class="badge border gap-1 text-[10px] font-semibold px-2 py-0.5"
                  :class="getRoleBadgeMeta(user.role).class">
                  <ShieldCheck v-if="toAppRole(user.role) === 'ADMIN' || toAppRole(user.role) === 'SUPER_ADMIN'"
                    class="w-3 h-3 text-purple-600 dark:text-purple-400" />
                  <UserIcon v-else class="w-3 h-3 opacity-70" />
                  {{ getRoleBadgeMeta(user.role).label }}
                </span>
              </div>
            </div>
          </div>

          <!-- Status Badge -->
          <span class="badge badge-sm font-bold text-[10px] px-2 py-0.5 shrink-0 border-0 text-white"
            :class="user.status === 'ACTIVE' ? 'badge-success' : 'badge-ghost text-slate-400 dark:text-slate-500'">
            {{ user.status }}
          </span>
        </div>

        <!-- Location / Address Row (NEW) -->
        <div v-if="user.address || (user.addresses && user.addresses.length > 0)"
          class="flex items-start justify-between bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl px-3 py-2 border border-emerald-100 dark:border-emerald-900/40 text-xs">
          <div class="flex items-start gap-1.5 min-w-0 flex-1 mr-2">
            <MapPin class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div class="min-w-0 flex-1">
              <p class="text-slate-700 dark:text-slate-200 text-[11px] font-medium leading-relaxed line-clamp-2">
                {{ user.address || user.addresses?.[0]?.address }}
              </p>
              <div v-if="user.addresses && user.addresses.length > 1" class="mt-1 flex items-center gap-1.5">
                <span
                  class="badge badge-xs bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border-0 font-semibold">
                  +{{ user.addresses.length - 1 }} more address
                </span>
              </div>
            </div>
          </div>
          <button
            @click="copyToClipboard(user.address || user.addresses?.[0]?.address || '', 'addr-' + getUserId(user))"
            class="p-1 text-slate-400 hover:text-emerald-600 active:scale-95 transition-all shrink-0 cursor-pointer"
            title="Copy address">
            <Check v-if="copiedId === 'addr-' + getUserId(user)" class="w-3.5 h-3.5 text-emerald-500" />
            <Copy v-else class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Email Row -->
        <div
          class="flex items-center justify-between bg-slate-50 dark:bg-white/5 rounded-xl px-3 py-2 border border-slate-100 dark:border-white/5 text-xs">
          <div class="flex items-center gap-1.5 min-w-0 flex-1 mr-2">
            <Mail class="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <a :href="getMailtoUrl(user.email)"
              class="text-slate-600 dark:text-slate-300 hover:text-primary hover:underline truncate font-medium text-[11px]"
              :title="'Send email to ' + user.email">
              {{ user.email }}
            </a>
          </div>
          <button @click="copyToClipboard(user.email, 'email-' + getUserId(user))"
            class="p-1 text-slate-400 hover:text-primary active:scale-95 transition-all shrink-0 cursor-pointer"
            title="Copy email address">
            <Check v-if="copiedId === 'email-' + getUserId(user)" class="w-3.5 h-3.5 text-emerald-500" />
            <Copy v-else class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Phone & Messaging Row: TELEGRAM & SMS (NO CALL OPTION) -->
        <div
          class="flex items-center justify-between bg-slate-50 dark:bg-white/5 rounded-xl px-3 py-2 border border-slate-100 dark:border-white/5 text-xs">
          <div class="flex items-center gap-1.5 min-w-0">
            <Phone class="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span v-if="user.phoneNumber || user.addresses?.[0]?.phoneNumber"
              class="font-mono text-[11px] text-slate-700 dark:text-slate-300 font-medium truncate">
              {{ user.phoneNumber || user.addresses?.[0]?.phoneNumber }}
            </span>
            <span v-else class="text-slate-400 italic text-[11px]">No phone</span>
          </div>

          <!-- Message Actions -->
          <div v-if="user.phoneNumber" class="flex items-center gap-1.5 shrink-0">
            <a :href="getTelegramUrl(user.phoneNumber)" target="_blank" rel="noopener noreferrer"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#229ED9] hover:bg-[#1e8ec3] text-white text-[11px] font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
              title="Send Telegram Message">
              <svg class="w-3 h-3 fill-current" viewBox="0 0 24 24">
                <path
                  d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
              </svg>
              <span>Telegram</span>
            </a>

            <a :href="getSmsUrl(user.phoneNumber)"
              class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold transition-all active:scale-95 cursor-pointer"
              title="Send SMS Message">
              <MessageSquare class="w-3 h-3" />
              <span>SMS</span>
            </a>
          </div>
        </div>

        <!-- Device & Session Info (NEW) -->
        <div v-if="user.deviceName || user.ipAddress"
          class="flex items-center justify-between bg-slate-50/70 dark:bg-white/[0.03] rounded-xl px-3 py-1.5 border border-slate-100 dark:border-white/5 text-[11px]">
          <div class="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 truncate">
            <Laptop class="w-3 h-3 text-slate-400 shrink-0" />
            <span class="truncate">{{ user.deviceName || 'Web Session' }}</span>
          </div>
          <div v-if="user.ipAddress"
            class="flex items-center gap-1 font-mono text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
            <Globe class="w-3 h-3" />
            <span>{{ user.ipAddress }}</span>
          </div>
        </div>

        <!-- User ID with Copy Pill -->
        <div
          class="flex items-center justify-between bg-slate-50/60 dark:bg-white/[0.02] rounded-xl px-3 py-1.5 border border-slate-100 dark:border-white/5 text-[11px]">
          <span class="text-slate-400 dark:text-slate-500 font-medium">User ID:</span>
          <button @click="copyToClipboard(getUserId(user), getUserId(user))"
            class="flex items-center gap-1 font-mono text-slate-500 dark:text-slate-400 hover:text-primary active:scale-95 transition-all cursor-pointer"
            title="Click to copy full User ID">
            <span>{{ getUserId(user).slice(0, 10) }}...</span>
            <Check v-if="copiedId === getUserId(user)" class="w-3 h-3 text-emerald-500" />
            <Copy v-else class="w-3 h-3 text-slate-400" />
          </button>
        </div>

        <!-- Action Row -->
        <div class="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
          <!-- Toggle Status switch -->
          <label class="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" :checked="user.status === 'ACTIVE'" @change="toggleUserStatus(user)"
              class="toggle toggle-success toggle-xs cursor-pointer" aria-label="Toggle user status" />
            <span class="text-[11px] font-bold"
              :class="user.status === 'ACTIVE' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'">
              {{ user.status === 'ACTIVE' ? 'Active' : 'Disabled' }}
            </span>
          </label>

          <!-- Action buttons (View, Edit, Delete) -->
          <div class="flex items-center gap-1">
            <button @click="openDetailModal(user)"
              class="btn btn-ghost btn-xs rounded-lg text-slate-500 dark:text-slate-300 hover:text-primary hover:bg-slate-100 dark:hover:bg-white/5 px-2"
              title="View User Details">
              <Eye class="w-3.5 h-3.5" />
              <span class="text-[11px]">View</span>
            </button>

            <button @click="openEditModal(user)"
              class="btn btn-ghost btn-xs rounded-lg text-slate-500 dark:text-slate-300 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 px-2"
              title="Edit User">
              <Edit class="w-3.5 h-3.5" />
              <span class="text-[11px]">Edit</span>
            </button>

            <button @click="deleteUser(getUserId(user))"
              class="btn btn-ghost btn-xs rounded-lg text-slate-400 hover:text-error hover:bg-error/10 px-2"
              title="Delete User">
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>
    </div>

    <!-- DESKTOP VIEW: Table Card (visible on sm+) -->
    <div
      class="card bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden rounded-2xl transition-colors">
      <div class="hidden sm:block overflow-x-auto">
        <table class="table table-zebra w-full text-left">
          <thead>
            <tr
              class="bg-slate-50/80 dark:bg-white/5 border-b border-slate-100 dark:border-white/5 text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              <th class="py-3 px-4">User</th>
              <th class="py-3 px-4">Contact</th>
              <th class="py-3 px-4">Delivery Address</th>
              <th class="py-3 px-4">Session / Device</th>
              <th class="py-3 px-4">Role</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            <!-- Loading Skeletons -->
            <tr v-if="isLoading" v-for="n in 5" :key="'skeleton-' + n"
              class="animate-pulse border-b border-slate-50 dark:border-white/5">
              <td class="py-4 px-4">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 bg-slate-200 dark:bg-white/10 rounded-full"></div>
                  <div class="space-y-1.5">
                    <div class="w-28 h-3.5 bg-slate-200 dark:bg-white/10 rounded"></div>
                    <div class="w-36 h-2.5 bg-slate-100 dark:bg-white/5 rounded"></div>
                  </div>
                </div>
              </td>
              <td class="py-4 px-4">
                <div class="w-24 h-3 bg-slate-200 dark:bg-white/10 rounded"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-36 h-3 bg-slate-200 dark:bg-white/10 rounded"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-20 h-3 bg-slate-200 dark:bg-white/10 rounded"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-16 h-5 bg-slate-200 dark:bg-white/10 rounded-full"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-14 h-5 bg-slate-200 dark:bg-white/10 rounded-full"></div>
              </td>
              <td class="py-4 px-4 text-right">
                <div class="w-16 h-6 bg-slate-200 dark:bg-white/10 rounded ml-auto"></div>
              </td>
            </tr>

            <!-- User Rows -->
            <tr v-else v-for="user in filteredUsers" :key="getUserId(user)"
              class="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors border-b border-slate-50 dark:border-white/5">
              <!-- Avatar & Names & Email -->
              <td class="py-3.5 px-4">
                <div class="flex items-center gap-3">
                  <div
                    class="relative w-10 h-10 rounded-full overflow-hidden shrink-0 shadow-xs border border-slate-100 dark:border-white/10">
                    <img v-if="user.avatar" :src="user.avatar" :alt="getFullName(user)"
                      class="w-full h-full object-cover" referrerpolicy="no-referrer" loading="lazy" />
                    <div v-else
                      class="w-full h-full flex items-center justify-center text-white text-xs font-bold bg-gradient-to-tr"
                      :class="getAvatarBg(user.email)">
                      {{ getInitials(user) }}
                    </div>
                  </div>

                  <div class="min-w-0">
                    <div
                      class="font-bold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-1.5 truncate">
                      <span>{{ getFullName(user) }}</span>
                      <span v-if="user.provider"
                        class="badge badge-xs bg-slate-100 dark:bg-white/10 text-[10px] text-slate-400 dark:text-slate-300 border-0">
                        {{ user.provider }}
                      </span>
                    </div>
                    <div class="text-xs text-slate-400 dark:text-slate-400 truncate flex items-center gap-1 mt-0.5">
                      <Mail class="w-3 h-3 text-slate-400 shrink-0" />
                      <a :href="getMailtoUrl(user.email)" class="hover:text-primary hover:underline truncate"
                        :title="'Email ' + user.email">
                        {{ user.email }}
                      </a>
                    </div>
                  </div>
                </div>
              </td>

              <!-- Contact & Message Actions (Telegram / SMS, NO CALL) -->
              <td class="py-3.5 px-4">
                <div v-if="user.phoneNumber || user.addresses?.[0]?.phoneNumber" class="flex flex-col gap-1">
                  <span class="font-mono text-xs text-slate-700 dark:text-slate-200 font-medium">{{ user.phoneNumber ||
                    user.addresses?.[0]?.phoneNumber }}</span>
                  <div class="flex items-center gap-1.5">
                    <!-- Telegram button -->
                    <a :href="getTelegramUrl(user.phoneNumber)" target="_blank" rel="noopener noreferrer"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#229ED9]/10 hover:bg-[#229ED9]/20 text-[#229ED9] text-[10px] font-bold transition-all"
                      title="Send Telegram Message">
                      <svg class="w-3 h-3 fill-current" viewBox="0 0 24 24">
                        <path
                          d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
                      </svg>
                      <span>TG</span>
                    </a>
                    <!-- SMS button -->
                    <a :href="getSmsUrl(user.phoneNumber)"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold transition-all"
                      title="Send SMS Message">
                      <MessageSquare class="w-3 h-3" />
                      <span>SMS</span>
                    </a>
                  </div>
                </div>
                <div v-else class="text-xs text-slate-400 dark:text-slate-500 italic">
                  Not provided
                </div>
              </td>

              <!-- Delivery Address (NEW) -->
              <td class="py-3.5 px-4 max-w-xs">
                <div v-if="user.address || (user.addresses && user.addresses.length > 0)" class="space-y-1">
                  <div class="flex items-start gap-1.5">
                    <MapPin class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <p class="text-xs text-slate-700 dark:text-slate-200 line-clamp-2 leading-tight"
                      :title="user.address || user.addresses?.[0]?.address">
                      {{ user.address || user.addresses?.[0]?.address }}
                    </p>
                  </div>
                  <div v-if="user.addresses && user.addresses.length > 1" class="flex items-center gap-1 pl-5">
                    <span
                      class="badge badge-xs bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold cursor-pointer"
                      @click="openDetailModal(user)">
                      +{{ user.addresses.length - 1 }} more
                    </span>
                  </div>
                </div>
                <div v-else class="text-xs text-slate-400 dark:text-slate-500 italic">
                  No address saved
                </div>
              </td>

              <!-- Session / Device & IP (NEW) -->
              <td class="py-3.5 px-4">
                <div class="space-y-1">
                  <div class="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <Laptop class="w-3 h-3 text-slate-400 shrink-0" />
                    <span class="truncate max-w-[140px]">{{ user.deviceName || 'Web Session' }}</span>
                  </div>
                  <div v-if="user.ipAddress"
                    class="flex items-center gap-1 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                    <Globe class="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{{ user.ipAddress }}</span>
                  </div>
                </div>
              </td>

              <!-- Role -->
              <td class="py-3.5 px-4">
                <span class="badge border gap-1 text-xs font-semibold px-2.5 py-1"
                  :class="getRoleBadgeMeta(user.role).class">
                  <ShieldCheck v-if="toAppRole(user.role) === 'ADMIN' || toAppRole(user.role) === 'SUPER_ADMIN'"
                    class="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <UserIcon v-else class="w-3.5 h-3.5 opacity-70" />
                  {{ getRoleBadgeMeta(user.role).label }}
                </span>
              </td>

              <!-- Status -->
              <td class="py-3.5 px-4">
                <span class="badge text-xs font-bold px-2.5 py-1"
                  :class="user.status === 'ACTIVE' ? 'badge-success text-white' : 'badge-ghost text-slate-400 dark:text-slate-500'">
                  {{ user.status }}
                </span>
              </td>

              <!-- Actions -->
              <td class="py-3.5 px-4 text-right">
                <div class="flex items-center justify-end gap-1">
                  <!-- View Details -->
                  <button @click="openDetailModal(user)"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 dark:text-slate-300 hover:text-primary hover:bg-slate-100 dark:hover:bg-white/5"
                    title="View User Details & Addresses">
                    <Eye class="w-4 h-4" />
                  </button>

                  <!-- Toggle Status -->
                  <button @click="toggleUserStatus(user)"
                    class="btn btn-ghost btn-circle btn-sm hover:bg-slate-100 dark:hover:bg-white/5"
                    :class="user.status === 'ACTIVE' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'"
                    :title="user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'">
                    <UserCheck v-if="user.status === 'ACTIVE'" class="w-4 h-4" />
                    <UserMinus v-else class="w-4 h-4" />
                  </button>

                  <!-- Edit User -->
                  <button @click="openEditModal(user)"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 dark:text-slate-300 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                    title="Edit User">
                    <Edit class="w-4 h-4" />
                  </button>

                  <!-- Delete User -->
                  <button @click="deleteUser(getUserId(user))"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-error hover:bg-error/10"
                    title="Delete User">
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>

            <!-- Empty State Desktop -->
            <tr v-if="!isLoading && filteredUsers.length === 0">
              <td colspan="7" class="text-center py-12">
                <div class="flex flex-col items-center justify-center space-y-2">
                  <div class="p-3 bg-slate-50 dark:bg-white/5 rounded-full text-slate-400">
                    <Users class="w-8 h-8" />
                  </div>
                  <p class="font-bold text-slate-700 dark:text-slate-200 text-sm">No users found</p>
                  <p class="text-slate-400 dark:text-slate-500 text-xs">
                    {{ apiError ? 'Could not retrieve users from /auth/viewAll.' : 'No users match your criteria.' }}
                  </p>
                  <button v-if="apiError" @click="fetchUsers(currentPage - 1, pageSize)"
                    class="btn btn-xs bg-[#14A44D] text-white border-0 mt-2">
                    Try Again
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        class="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-slate-100 dark:border-white/5 bg-white dark:bg-[#111318]">
        <div class="flex items-center justify-between w-full sm:w-auto gap-2">
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Showing <span class="font-semibold text-slate-700 dark:text-slate-200">{{ filteredUsers.length ?
              (currentPage - 1) * pageSize + 1 : 0 }}–{{ Math.min(currentPage * pageSize, totalElements) }}</span> of
            <span class="font-semibold text-slate-700 dark:text-slate-200">{{ totalElements }}</span> users
          </p>
          <select v-model="pageSize" @change="handlePageSizeChange"
            class="select select-bordered select-xs rounded-lg text-xs bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-200">
            <option :value="5">5 / page</option>
            <option :value="10">10 / page</option>
            <option :value="20">20 / page</option>
            <option :value="50">50 / page</option>
          </select>
        </div>

        <!-- Controls -->
        <div class="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-2">
          <span class="sm:hidden text-xs font-medium text-slate-500 dark:text-slate-400">
            Page {{ currentPage }} of {{ totalPages }}
          </span>

          <div class="flex items-center gap-1">
            <button aria-label="previous page"
              class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              :disabled="currentPage === 1 || isLoading" @click="goToPage(currentPage - 1)">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <div class="hidden sm:flex items-center gap-1">
              <button aria-label="page" v-for="page in displayedPages" :key="page"
                @click="typeof page === 'number' && goToPage(page)" :disabled="typeof page !== 'number' || isLoading"
                :class="[
                  'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
                  currentPage === page
                    ? 'bg-[#14A44D] text-white shadow-xs'
                    : typeof page === 'number'
                      ? 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer'
                      : 'text-slate-400 cursor-default'
                ]">{{ page }}</button>
            </div>

            <button aria-label="next page"
              class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              :disabled="currentPage === totalPages || isLoading" @click="goToPage(currentPage + 1)">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- User Detail Modal (Mobile Bottom-Sheet & Desktop Centered) -->
    <div v-if="isDetailModalOpen && selectedUser" class="modal modal-open modal-bottom sm:modal-middle z-50">
      <div
        class="modal-box w-full max-sm:max-w-full max-sm:rounded-t-[28px] max-sm:rounded-b-none max-sm:p-4 max-sm:pb-8 sm:rounded-3xl sm:max-w-lg bg-white dark:bg-[#111318] text-slate-800 dark:text-slate-100 relative shadow-2xl border border-slate-100 dark:border-white/10 max-h-[90vh] overflow-y-auto">
        <!-- Mobile drag handle indicator -->
        <div class="sm:hidden w-12 h-1 bg-slate-300 dark:bg-white/20 rounded-full mx-auto mb-3"></div>

        <button @click="isDetailModalOpen = false"
          class="btn btn-sm btn-circle btn-ghost absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          aria-label="Close modal">
          <X class="w-4 h-4" />
        </button>

        <!-- Profile Header -->
        <div class="flex items-center gap-3.5 mb-5 pb-4 border-b border-slate-100 dark:border-white/10">
          <div
            class="w-14 h-14 rounded-full overflow-hidden shadow-xs border-2 border-slate-100 dark:border-white/10 shrink-0">
            <img v-if="selectedUser.avatar" :src="selectedUser.avatar" :alt="getFullName(selectedUser)"
              class="w-full h-full object-cover" referrerpolicy="no-referrer" />
            <div v-else
              class="w-full h-full flex items-center justify-center text-white text-base font-bold bg-gradient-to-tr"
              :class="getAvatarBg(selectedUser.email)">
              {{ getInitials(selectedUser) }}
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <h3 class="font-extrabold text-lg text-slate-800 dark:text-slate-100 truncate">{{ getFullName(selectedUser)
            }}</h3>
            <div class="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-400 truncate mt-0.5">
              <Mail class="w-3 h-3 shrink-0" />
              <a :href="getMailtoUrl(selectedUser.email)" class="hover:text-primary hover:underline truncate">
                {{ selectedUser.email }}
              </a>
            </div>
            <div class="flex items-center gap-2 mt-2">
              <span class="badge text-[11px] font-bold px-2 py-0.5 border"
                :class="getRoleBadgeMeta(selectedUser.role).class">
                {{ getRoleBadgeMeta(selectedUser.role).label }}
              </span>
              <span class="badge text-[11px] font-bold px-2 py-0.5"
                :class="selectedUser.status === 'ACTIVE' ? 'badge-success text-white' : 'badge-ghost text-slate-400'">
                {{ selectedUser.status }}
              </span>
            </div>
          </div>
        </div>

        <!-- Detail Information Sections -->
        <div class="space-y-4 text-xs text-slate-600 dark:text-slate-300">

          <!-- Basic Account Info -->
          <div
            class="bg-slate-50 dark:bg-white/5 rounded-2xl p-3.5 border border-slate-100 dark:border-white/5 space-y-2.5">
            <h4
              class="font-bold text-slate-800 dark:text-slate-100 text-xs uppercase tracking-wider text-[10px] text-slate-400">
              Account Credentials</h4>

            <div class="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/5">
              <span class="text-slate-400">User ID</span>
              <div class="flex items-center gap-1.5">
                <span class="font-mono text-slate-800 dark:text-slate-200 text-[11px]">{{ getUserId(selectedUser)
                }}</span>
                <button @click="copyToClipboard(getUserId(selectedUser), 'detail-uid')"
                  class="btn btn-ghost btn-xs text-slate-400 hover:text-primary p-1" title="Copy User ID">
                  <Check v-if="copiedId === 'detail-uid'" class="w-3.5 h-3.5 text-emerald-500" />
                  <Copy v-else class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div class="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/5">
              <span class="text-slate-400">Full Name</span>
              <span class="font-semibold text-slate-800 dark:text-slate-200">{{ getFullName(selectedUser) }}</span>
            </div>

            <div class="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/5">
              <span class="text-slate-400">Phone Number</span>
              <div v-if="selectedUser.phoneNumber" class="flex items-center gap-2">
                <span class="font-mono font-semibold text-slate-800 dark:text-slate-200">{{ selectedUser.phoneNumber
                }}</span>
                <a :href="getTelegramUrl(selectedUser.phoneNumber)" target="_blank" rel="noopener noreferrer"
                  class="px-1.5 py-0.5 rounded bg-[#229ED9] text-white text-[10px] font-bold">TG</a>
                <a :href="getSmsUrl(selectedUser.phoneNumber)"
                  class="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">SMS</a>
              </div>
              <span v-else class="text-slate-400 italic">Not provided</span>
            </div>

            <div class="flex justify-between items-center py-1">
              <span class="text-slate-400">Device Session</span>
              <div class="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <Laptop class="w-3.5 h-3.5 text-slate-400" />
                <span>{{ selectedUser.deviceName || 'Chrome / Web' }}</span>
                <span v-if="selectedUser.ipAddress" class="font-mono text-[10px] text-slate-400">({{
                  selectedUser.ipAddress }})</span>
              </div>
            </div>
          </div>

          <div v-if="authStore.isSuperAdmin && selectedUser.role === 'ROLE_ADMIN'"
            class="bg-slate-50 dark:bg-white/5 rounded-2xl p-3.5 border border-slate-100 dark:border-white/5">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h4 class="font-bold text-slate-800 dark:text-slate-100 text-xs">Support chat access</h4>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Controls whether this admin sees and uses the support queue.</p>
              </div>
              <button type="button" role="switch" :aria-checked="selectedUser.supportChatEnabled === true"
                :disabled="updatingSupportAccess"
                @click="setSupportChatAccess(selectedUser.supportChatEnabled !== true)"
                :class="[
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
                  selectedUser.supportChatEnabled === true ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                ]">
                <span :class="[
                  'inline-block h-4 w-4 rounded-full bg-white shadow transition-transform',
                  selectedUser.supportChatEnabled === true ? 'translate-x-6' : 'translate-x-1'
                ]" />
              </button>
            </div>
            <span class="mt-2 block text-[10px] font-semibold"
              :class="selectedUser.supportChatEnabled === true ? 'text-emerald-600' : 'text-slate-400'">
              {{ updatingSupportAccess ? 'Updating…' : selectedUser.supportChatEnabled === true ? 'Enabled' : 'Disabled' }}
            </span>
          </div>

          <!-- Primary Address Section -->
          <div
            class="bg-slate-50 dark:bg-white/5 rounded-2xl p-3.5 border border-slate-100 dark:border-white/5 space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="font-bold text-slate-800 dark:text-slate-100 text-xs flex items-center gap-1.5">
                <Home class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Primary Delivery Address</span>
              </h4>
              <button v-if="selectedUser.address" @click="copyToClipboard(selectedUser.address, 'detail-primary-addr')"
                class="btn btn-ghost btn-xs text-slate-400 hover:text-emerald-600 p-1" title="Copy primary address">
                <Check v-if="copiedId === 'detail-primary-addr'" class="w-3.5 h-3.5 text-emerald-500" />
                <Copy v-else class="w-3.5 h-3.5" />
              </button>
            </div>

            <p v-if="selectedUser.address"
              class="text-slate-700 dark:text-slate-200 text-xs leading-relaxed font-medium bg-white dark:bg-[#161a23] p-2.5 rounded-xl border border-slate-200/60 dark:border-white/5">
              {{ selectedUser.address }}
            </p>
            <p v-else class="text-slate-400 dark:text-slate-500 italic text-xs">
              No primary address recorded.
            </p>
          </div>

          <!-- Multi-Address List (User Addresses Array) -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="font-bold text-slate-800 dark:text-slate-100 text-xs flex items-center gap-1.5">
                <MapPin class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>All Saved Addresses ({{ selectedUser.addresses?.length || 0 }})</span>
              </h4>
            </div>

            <!-- List of Addresses -->
            <div v-if="selectedUser.addresses && selectedUser.addresses.length > 0"
              class="space-y-2 max-h-52 overflow-y-auto pr-1">
              <div v-for="(addr, idx) in selectedUser.addresses" :key="addr.id || 'addr-' + idx"
                class="bg-white dark:bg-[#161a23] p-3 rounded-xl border border-slate-200/80 dark:border-white/5 space-y-1.5 shadow-2xs">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5">
                    <span class="font-bold text-slate-800 dark:text-slate-200 text-xs">
                      {{ addr.recipientName || getFullName(selectedUser) }}
                    </span>
                    <span v-if="addr.phoneNumber" class="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      &bull; {{ addr.phoneNumber }}
                    </span>
                  </div>

                  <div class="flex items-center gap-1">
                    <span v-if="addr.isDefault"
                      class="badge badge-xs bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-0 font-bold flex items-center gap-0.5">
                      <CheckCircle2 class="w-2.5 h-2.5" /> Default
                    </span>
                    <button @click="copyToClipboard(addr.address, 'sub-addr-' + addr.id)"
                      class="p-1 text-slate-400 hover:text-primary active:scale-95 transition cursor-pointer"
                      title="Copy this address">
                      <Check v-if="copiedId === 'sub-addr-' + addr.id" class="w-3 h-3 text-emerald-500" />
                      <Copy v-else class="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {{ addr.address }}
                </p>

                <div v-if="addr.createdAt"
                  class="text-[10px] text-slate-400 dark:text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5">
                  <span>Created: {{ addr.createdAt }}</span>
                  <span v-if="addr.updatedAt">Updated: {{ addr.updatedAt }}</span>
                </div>
              </div>
            </div>

            <div v-else
              class="text-center py-4 bg-slate-50/70 dark:bg-white/[0.02] rounded-xl border border-dashed border-slate-200 dark:border-white/10 text-slate-400 text-xs">
              No additional addresses registered.
            </div>
          </div>

        </div>

        <!-- Modal Footer Actions: Telegram, SMS, Email, Close (NO CALL) -->
        <div
          class="mt-5 pt-3.5 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-end gap-2">
          <!-- Send Telegram -->
          <a v-if="selectedUser.phoneNumber" :href="getTelegramUrl(selectedUser.phoneNumber)" target="_blank"
            rel="noopener noreferrer"
            class="btn btn-sm bg-[#229ED9] hover:bg-[#1e8ec3] text-white border-0 gap-1.5 rounded-xl text-xs shadow-2xs">
            <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
              <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
            </svg>
            <span>Send Telegram</span>
          </a>

          <!-- Send SMS -->
          <a v-if="selectedUser.phoneNumber" :href="getSmsUrl(selectedUser.phoneNumber)"
            class="btn btn-sm bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 gap-1.5 rounded-xl text-xs">
            <MessageSquare class="w-3.5 h-3.5" />
            <span>Send SMS</span>
          </a>

          <!-- Send Email -->
          <a :href="getMailtoUrl(selectedUser.email)"
            class="btn btn-sm btn-outline border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 gap-1.5 rounded-xl text-xs">
            <Mail class="w-3.5 h-3.5" />
            <span>Email</span>
          </a>

          <!-- Close -->
          <button @click="isDetailModalOpen = false"
            class="btn bg-[#14A44D] hover:bg-[#118c41] text-white btn-sm rounded-xl px-4 border-0 text-xs">
            Close
          </button>
        </div>
      </div>
    </div>

    <!-- Add / Edit Modal (Mobile Bottom-Sheet & Desktop Centered) -->
    <div v-if="isModalOpen" class="modal modal-open modal-bottom sm:modal-middle z-50">
      <div
        class="modal-box w-full max-sm:max-w-full max-sm:rounded-t-[28px] max-sm:rounded-b-none max-sm:p-4 max-sm:pb-8 sm:rounded-3xl sm:max-w-md bg-white dark:bg-[#111318] text-slate-800 dark:text-slate-100 relative shadow-2xl border border-slate-100 dark:border-white/10">
        <!-- Mobile drag handle indicator -->
        <div class="sm:hidden w-12 h-1 bg-slate-300 dark:bg-white/20 rounded-full mx-auto mb-3"></div>

        <button @click="isModalOpen = false"
          class="btn btn-sm btn-circle btn-ghost absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          aria-label="Close modal">
          <X class="w-4 h-4" />
        </button>

        <h3 class="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-slate-100 mb-4">
          {{ isEditMode ? 'Edit User Profile' : 'Add New User' }}
        </h3>

        <form @submit.prevent="saveUser" class="space-y-3.5">
          <!-- First Name & Last Name -->
          <div class="grid grid-cols-2 gap-2.5">
            <div class="form-control">
              <label class="label pb-1 pt-0"><span
                  class="label-text text-xs font-bold text-slate-700 dark:text-slate-300">First Name *</span></label>
              <input v-model="formFirstName" type="text" placeholder="First name"
                class="input input-bordered input-sm w-full rounded-xl focus:border-[#14A44D] focus:outline-none text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100"
                required />
            </div>

            <div class="form-control">
              <label class="label pb-1 pt-0"><span
                  class="label-text text-xs font-bold text-slate-700 dark:text-slate-300">Last Name</span></label>
              <input v-model="formLastName" type="text" placeholder="Last name"
                class="input input-bordered input-sm w-full rounded-xl focus:border-[#14A44D] focus:outline-none text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100" />
            </div>
          </div>

          <!-- Email -->
          <div class="form-control">
            <label class="label pb-1 pt-0"><span
                class="label-text text-xs font-bold text-slate-700 dark:text-slate-300">Email Address *</span></label>
            <input v-model="formEmail" type="email" placeholder="user@example.com"
              class="input input-bordered input-sm w-full rounded-xl focus:border-[#14A44D] focus:outline-none text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100"
              required />
          </div>

          <!-- Phone Number -->
          <div class="form-control">
            <label class="label pb-1 pt-0"><span
                class="label-text text-xs font-bold text-slate-700 dark:text-slate-300">Phone Number</span></label>
            <input v-model="formPhone" type="tel" placeholder="012 345 678"
              class="input input-bordered input-sm w-full rounded-xl focus:border-[#14A44D] focus:outline-none text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100" />
          </div>

          <!-- Primary Address (NEW) -->
          <div class="form-control">
            <label class="label pb-1 pt-0"><span
                class="label-text text-xs font-bold text-slate-700 dark:text-slate-300">Primary Delivery
                Address</span></label>
            <textarea v-model="formAddress" placeholder="Street, house number, sangkat, khan, province/city" rows="2"
              class="textarea textarea-bordered textarea-sm w-full rounded-xl focus:border-[#14A44D] focus:outline-none text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100"></textarea>
          </div>

          <!-- Role -->
          <div class="form-control">
            <label class="label pb-1 pt-0"><span
                class="label-text text-xs font-bold text-slate-700 dark:text-slate-300">Role</span></label>
            <select v-model="formRole"
              class="select select-bordered select-sm w-full rounded-xl text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100 focus:border-[#14A44D]">
              <option v-for="r in VALID_ROLES" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>

          <!-- Status -->
          <div class="form-control">
            <label class="label pb-1 pt-0"><span
                class="label-text text-xs font-bold text-slate-700 dark:text-slate-300">Status</span></label>
            <select v-model="formStatus"
              class="select select-bordered select-sm w-full rounded-xl text-xs sm:text-sm bg-slate-50/80 dark:bg-white/5 border-slate-200 dark:border-white/10 dark:text-slate-100 focus:border-[#14A44D]">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center justify-end gap-2.5 mt-5 pt-3.5 border-t border-slate-100 dark:border-white/10">
            <button type="button" @click="isModalOpen = false"
              class="btn btn-ghost btn-sm rounded-xl text-xs text-slate-600 dark:text-slate-300">
              Cancel
            </button>
            <button type="submit"
              class="btn bg-[#14A44D] hover:bg-[#118c41] text-white btn-sm rounded-xl px-4 text-xs border-0 shadow-xs">
              {{ isEditMode ? 'Update User' : 'Create User' }}
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>

<style scoped>
.toast {
  animation: slideInDown 0.25s ease-out forwards;
}

@keyframes slideInDown {
  from {
    opacity: 0;
    transform: translateY(-12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
