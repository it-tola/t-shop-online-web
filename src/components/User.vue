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
  Search,
  Filter,
  Mail,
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
  Download,
  Clock,
  AlertTriangle,
  UserPlus,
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

// Filter & Selection States
const searchQuery = ref('')
const selectedRole = ref<string>('All')
const selectedStatus = ref<string>('All')
const selectedIds = ref<Set<string>>(new Set())

// Detail Drawer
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

// Confirm Dialog State (Deactivate / Delete)
const confirmDialog = ref<{
  open: boolean
  type: 'deactivate' | 'delete'
  user: UserContent | null
}>({
  open: false,
  type: 'deactivate',
  user: null,
})

function showToast(msg: string) {
  toastMessage.value = msg
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = null
  }, 2500)
}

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
      addresses: Array.isArray(item.addresses) ? item.addresses : [],
    }))

    selectedIds.value.clear()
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
const pendingOrInactiveCount = computed(() => users.value.filter(u => u.status !== 'ACTIVE').length)
const adminUsersCount = computed(() =>
  users.value.filter(u => {
    const role = toAppRole(u.role)
    return role === 'ADMIN' || role === 'SUPER_ADMIN'
  }).length
)

function getRoleBadgeMeta(roleStr: string) {
  const norm = toAppRole(roleStr) || 'USER'
  switch (norm) {
    case 'SUPER_ADMIN':
      return { label: 'Super Admin', class: 'gc-badge-info' }
    case 'ADMIN':
      return { label: 'Admin', class: 'gc-badge-success' }
    case 'SUPERVISOR':
      return { label: 'Supervisor', class: 'gc-badge-info' }
    case 'MANAGER':
      return { label: 'Manager', class: 'gc-badge-success' }
    case 'AUDIT':
      return { label: 'Audit', class: 'gc-badge-warning' }
    case 'DBA':
      return { label: 'DBA', class: 'gc-badge-info' }
    case 'SALE':
      return { label: 'Sales', class: 'gc-badge-success' }
    default:
      return { label: 'Customer', class: 'gc-badge-neutral' }
  }
}

function getStatusBadgeClass(status: string) {
  const s = (status || '').toUpperCase()
  if (s === 'ACTIVE') return 'gc-badge-success'
  if (s === 'PENDING') return 'gc-badge-warning'
  return 'gc-badge-error'
}

// Contact formatters
function getTelegramUrl(phone: string | null | undefined): string {
  if (!phone) return '#'
  let clean = phone.replace(/[^\d+]/g, '')
  if (clean.startsWith('+')) return `https://t.me/${clean}`
  if (clean.startsWith('0')) {
    clean = '+855' + clean.slice(1)
    return `https://t.me/${clean}`
  }
  return `https://t.me/+${clean}`
}

function getSmsUrl(phone: string | null | undefined): string {
  if (!phone) return '#'
  return `sms:${phone.replace(/[^\d+]/g, '')}`
}

function getMailtoUrl(email: string | null | undefined): string {
  return email ? `mailto:${email}` : '#'
}

// Filtered users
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
      (u.status || '').toUpperCase() === selectedStatus.value

    return matchesSearch && matchesRole && matchesStatus
  })
})

// Selection helpers
const allFilteredSelected = computed(() => {
  return filteredUsers.value.length > 0 && filteredUsers.value.every(u => selectedIds.value.has(getUserId(u)))
})

function toggleSelectAll(checked: boolean) {
  const next = new Set(selectedIds.value)
  if (checked) {
    filteredUsers.value.forEach(u => next.add(getUserId(u)))
  } else {
    filteredUsers.value.forEach(u => next.delete(getUserId(u)))
  }
  selectedIds.value = next
}

function toggleSelectRow(uid: string, checked: boolean) {
  const next = new Set(selectedIds.value)
  if (checked) next.add(uid)
  else next.delete(uid)
  selectedIds.value = next
}

function bulkUpdateStatus(nextStatus: 'ACTIVE' | 'INACTIVE') {
  users.value.forEach(u => {
    if (selectedIds.value.has(getUserId(u))) {
      u.status = nextStatus
    }
  })
  const count = selectedIds.value.size
  selectedIds.value = new Set()
  showToast(`Updated ${count} user${count > 1 ? 's' : ''} to ${nextStatus}`)
}

function resetFilters() {
  searchQuery.value = ''
  selectedRole.value = 'All'
  selectedStatus.value = 'All'
}

// Export CSV
function exportUsersCsv() {
  const rows = filteredUsers.value
  if (!rows.length) {
    showToast('No users to export')
    return
  }
  const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`
  const header = ['User ID', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Device', 'IP Address', 'Address']
  const lines = [
    header.map(escape).join(','),
    ...rows.map(u =>
      [
        getUserId(u),
        getFullName(u),
        u.email,
        u.phoneNumber || u.addresses?.[0]?.phoneNumber || '',
        getRoleBadgeMeta(u.role).label,
        u.status,
        u.deviceName || '',
        u.ipAddress || '',
        u.address || u.addresses?.[0]?.address || '',
      ].map(escape).join(',')
    ),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `users-export-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
  showToast(`Exported ${rows.length} user${rows.length > 1 ? 's' : ''}`)
}

// Pagination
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
  for (let i = start; i <= end; i++) pages.push(i)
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

// Modals & Drawer Handlers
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
        status: formStatus.value,
      }
      if (selectedUser.value && getUserId(selectedUser.value) === editUserId.value) {
        selectedUser.value = users.value[idx]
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
      addresses: formAddress.value
        ? [
          {
            id: crypto.randomUUID ? crypto.randomUUID() : 'addr_' + Date.now(),
            address: formAddress.value,
            phoneNumber: formPhone.value || null,
            recipientName: [formFirstName.value, formLastName.value].filter(Boolean).join(' '),
            isDefault: true,
            isActive: true,
            createdAt: new Date().toISOString().split('T')[0],
            updatedAt: new Date().toISOString().split('T')[0],
            userId: newUid,
          },
        ]
        : [],
    }
    users.value.unshift(newUser)
    totalElements.value += 1
    showToast('User created successfully')
  }
  isModalOpen.value = false
}

function handleToggleStatusClick(user: UserContent) {
  if (user.status === 'ACTIVE') {
    confirmDialog.value = { open: true, type: 'deactivate', user }
  } else {
    user.status = 'ACTIVE'
    showToast(`User status updated to ACTIVE`)
  }
}

function requestDeleteUser(user: UserContent) {
  confirmDialog.value = { open: true, type: 'delete', user }
}

function executeConfirmDialog() {
  const target = confirmDialog.value.user
  if (!target) return
  if (confirmDialog.value.type === 'deactivate') {
    target.status = 'INACTIVE'
    showToast(`User status updated to INACTIVE`)
  } else {
    const uid = getUserId(target)
    users.value = users.value.filter(u => getUserId(u) !== uid)
    selectedIds.value.delete(uid)
    totalElements.value = Math.max(0, totalElements.value - 1)
    if (selectedUser.value && getUserId(selectedUser.value) === uid) {
      isDetailModalOpen.value = false
      selectedUser.value = null
    }
    showToast('User removed')
  }
  confirmDialog.value = { open: false, type: 'deactivate', user: null }
}

onMounted(() => {
  fetchUsers(0, pageSize.value)
})
</script>

<template>
  <div class="w-full mx-auto p-4 sm:p-6 flex flex-col gap-5 sm:gap-6">
    <!-- Toast Notification -->
    <div v-if="toastMessage" class="toast toast-top toast-end z-50">
      <div
        class="gc-surface border gc-border text-xs sm:text-sm py-2.5 px-4 rounded-md flex items-center gap-2 gc-text-primary">
        <Check aria-hidden="true" class="w-4 h-4 text-green-500 shrink-0" />
        <span class="font-medium">{{ toastMessage }}</span>
      </div>
    </div>

    <!-- Page Title & Primary CTA -->
    <section class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl gc-text-primary tracking-tight">User Management</h1>
        <!-- <p class="text-xs sm:text-sm gc-text-secondary mt-1">
          Manage administrator accounts, store staff roles, customer profiles, and support chat permissions.
        </p> -->
      </div>

      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button @click="fetchUsers(currentPage - 1, pageSize)" :disabled="isLoading" type="button"
          class="gc-btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium cursor-pointer"
          title="Refresh Data from API">
          <RefreshCw aria-hidden="true" class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
          <span>Refresh</span>
        </button>

        <button @click="exportUsersCsv" type="button"
          class="gc-btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium cursor-pointer">
          <Download aria-hidden="true" class="w-4 h-4" />
          <span>Export List</span>
        </button>

        <button @click="openAddModal" type="button"
          class="gc-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-xs sm:text-sm font-medium cursor-pointer">
          <UserPlus aria-hidden="true" class="w-4 h-4" />
          <span>Add User</span>
        </button>
      </div>
    </section>

    <!-- API Error Banner -->
    <div v-if="apiError"
      class="gc-badge-error border border-current/20 text-xs py-3 px-4 rounded-xl flex items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <AlertCircle aria-hidden="true" class="w-4 h-4 shrink-0" />
        <div>
          <span class="font-bold">Failed to load /auth/viewAll: </span>
          <span>{{ apiError }}</span>
        </div>
      </div>
      <button @click="fetchUsers(currentPage - 1, pageSize)" type="button"
        class="gc-btn-danger px-3 py-1 rounded-lg text-xs font-semibold shrink-0 cursor-pointer">
        Retry
      </button>
    </div>

    <!-- Summary Metric Strip -->
    <section aria-label="User metrics" class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 items-stretch">
      <div class="gc-surface border gc-border rounded-xl p-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-medium gc-text-secondary truncate">Total Users</p>
          <p class="text-xl sm:text-2xl font-bold gc-text-primary tabular-nums mt-1">{{ totalUsersCount }}</p>
          <p class="text-[11px] gc-text-muted mt-0.5 truncate">Across all roles</p>
        </div>
        <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 gc-metric-brand">
          <Users aria-hidden="true" class="w-5 h-5" />
        </div>
      </div>

      <div class="gc-surface border gc-border rounded-xl p-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-medium gc-text-secondary truncate">Active Accounts</p>
          <p class="text-xl sm:text-2xl font-bold gc-text-primary tabular-nums mt-1">{{ activeUsersCount }}</p>
          <p class="text-[11px] gc-text-muted mt-0.5 truncate">Verified &amp; enabled</p>
        </div>
        <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 gc-badge-success">
          <UserCheck aria-hidden="true" class="w-5 h-5" />
        </div>
      </div>

      <div class="gc-surface border gc-border rounded-xl p-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-medium gc-text-secondary truncate">Pending / Inactive</p>
          <p class="text-xl sm:text-2xl font-bold gc-text-primary tabular-nums mt-1">{{ pendingOrInactiveCount }}</p>
          <p class="text-[11px] gc-text-muted mt-0.5 truncate">Awaiting or disabled</p>
        </div>
        <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 gc-badge-warning">
          <Clock aria-hidden="true" class="w-5 h-5" />
        </div>
      </div>

      <div class="gc-surface border gc-border rounded-xl p-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-medium gc-text-secondary truncate">Admins</p>
          <p class="text-xl sm:text-2xl font-bold gc-text-primary tabular-nums mt-1">{{ adminUsersCount }}</p>
          <p class="text-[11px] gc-text-muted mt-0.5 truncate">Admin &amp; Super Admin</p>
        </div>
        <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 gc-badge-info">
          <ShieldCheck aria-hidden="true" class="w-5 h-5" />
        </div>
      </div>
    </section>

    <!-- Directory Card: Filters + Table + Mobile Cards + Pagination -->
    <section aria-label="User directory" class="gc-surface border gc-border rounded-md overflow-hidden flex flex-col">
      <!-- Search & Filter Toolbar -->
      <div class="p-4 border-b gc-border flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div class="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <!-- Search Input -->
          <div class="relative flex-1 max-w-md">
            <Search aria-hidden="true" class="w-4 h-4 gc-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input aria-label="Search users" v-model="searchQuery" type="search" placeholder="Search by name, email, phone, address, or ID..."
              class="gc-input w-full rounded-lg pl-9 pr-8 py-2 text-xs sm:text-sm" />
            <button v-if="searchQuery" type="button" @click="searchQuery = ''"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 gc-text-muted hover:gc-text-primary cursor-pointer"
              aria-label="Clear search">
              <X aria-hidden="true" class="w-3.5 h-3.5" />
            </button>
          </div>

          <!-- Role Filter -->
          <div class="relative flex items-center">
            <Filter aria-hidden="true" class="w-3.5 h-3.5 gc-text-muted absolute left-3 pointer-events-none hidden sm:block" />
            <select v-model="selectedRole" aria-label="Filter by role"
              class="gc-input rounded-lg pl-3 sm:pl-8 pr-8 py-2 text-xs sm:text-sm font-medium w-full sm:w-auto">
              <option value="All">All Roles</option>
              <option v-for="r in VALID_ROLES" :key="r" :value="r">{{ getRoleBadgeMeta(r).label }} ({{ r }})</option>
            </select>
          </div>
        </div>

        <!-- Status Filter Pills -->
        <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <button v-for="status in [
            { value: 'All', label: 'All' },
            { value: 'ACTIVE', label: 'Active' },
            { value: 'PENDING', label: 'Pending' },
            { value: 'INACTIVE', label: 'Inactive' }
          ]" :key="status.value" type="button" :aria-pressed="selectedStatus === status.value"
            @click="selectedStatus = status.value" :class="[
              'px-4 py-1.5 rounded-md border text-[12px] font-medium transition-colors cursor-pointer',
              selectedStatus === status.value ? 'gc-filter-active' : 'gc-border gc-text-secondary hover:gc-surface-container'
            ]">
            {{ status.label }}
          </button>
        </div>
      </div>

      <!-- Bulk Action Bar -->
      <div v-if="selectedIds.size > 0"
        class="px-4 py-2.5 border-b gc-border flex flex-wrap items-center justify-between gap-2 gc-bulk-bar">
        <span class="text-xs font-semibold gc-bulk-text">
          {{ selectedIds.size }} user{{ selectedIds.size > 1 ? 's' : '' }} selected
        </span>
        <div class="flex items-center gap-2">
          <button type="button" @click="bulkUpdateStatus('ACTIVE')"
            class="gc-btn-secondary px-3 py-1 rounded-md text-[12px] font-medium cursor-pointer">
            Activate Selected
          </button>
          <button type="button" @click="bulkUpdateStatus('INACTIVE')"
            class="gc-btn-danger px-3 py-1 rounded-lg text-xs font-medium cursor-pointer">
            Deactivate Selected
          </button>
          <button type="button" @click="selectedIds = new Set()"
            class="px-2 py-1 text-xs font-medium gc-text-secondary hover:gc-text-primary cursor-pointer">
            Clear
          </button>
        </div>
      </div>

      <!-- MOBILE VIEW: Clean Card List (< sm) -->
      <div class="sm:hidden p-3 space-y-3">
        <!-- Loading Skeletons -->
        <div v-if="isLoading" v-for="n in 3" :key="'mob-skel-' + n"
          class="gc-surface-low rounded-xl p-4 border gc-border animate-pulse space-y-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 gc-surface-high rounded-full shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="w-28 h-3.5 gc-surface-high rounded"></div>
              <div class="w-40 h-2.5 gc-surface-container rounded"></div>
            </div>
          </div>
          <div class="h-8 gc-surface-container rounded-md"></div>
        </div>

        <!-- Mobile Cards -->
        <div v-else-if="filteredUsers.length > 0" v-for="user in filteredUsers" :key="'mob-' + getUserId(user)"
          class="gc-surface-low rounded-md p-3.5 border gc-border flex flex-col gap-3">
          <div class="flex items-start justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <input type="checkbox" :checked="selectedIds.has(getUserId(user))"
                @change="toggleSelectRow(getUserId(user), ($event.target as HTMLInputElement).checked)"
                :aria-label="'Select ' + getFullName(user)" class="rounded-sm border gc-border shrink-0" />
              <div
                class="w-10 h-10 rounded-full overflow-hidden shrink-0 border gc-border flex items-center justify-center gc-avatar-initials text-xs font-semibold">
                <img v-if="user.avatar" :src="user.avatar" :alt="getFullName(user)" class="w-full h-full object-cover"
                  referrerpolicy="no-referrer" fetchpriority="high" decoding="async" />
                <span v-else>{{ getInitials(user) }}</span>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="font-semibold text-sm gc-text-primary truncate">{{ getFullName(user) }}</span>
                  <span v-if="user.provider" class="px-1.5 py-0.5 rounded text-[10px] gc-badge-neutral">
                    {{ user.provider }}
                  </span>
                </div>
                <p class="text-xs gc-text-secondary truncate">{{ user.email }}</p>
              </div>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[14px] font-semibold shrink-0"
              :class="getStatusBadgeClass(user.status)">
              {{ user.status }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-2.5 py-0.5 rounded-md text-[14px] font-medium" :class="getRoleBadgeMeta(user.role).class">
              {{ getRoleBadgeMeta(user.role).label }}
            </span>
            <span v-if="user.phoneNumber" class="text-[14px] font-mono gc-text-secondary">
              {{ user.phoneNumber }}
            </span>
          </div>

          <div v-if="user.address || user.addresses?.[0]?.address"
            class="flex items-start gap-1.5 text-xs gc-text-secondary">
            <MapPin aria-hidden="true" class="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
            <span class="line-clamp-2">{{ user.address || user.addresses?.[0]?.address }}</span>
          </div>

          <div class="flex items-center justify-between pt-2 border-t gc-border">
            <button @click="copyToClipboard(getUserId(user), getUserId(user))" type="button"
              class="inline-flex items-center gap-1 font-mono text-[14px] gc-text-muted hover:gc-text-primary cursor-pointer">
              <span>{{ getUserId(user).slice(0, 10) }}...</span>
              <Check aria-hidden="true" v-if="copiedId === getUserId(user)" class="w-3 h-3 text-green-500" />
              <Copy aria-hidden="true" v-else class="w-3 h-3" />
            </button>

            <div class="flex items-center gap-1">
              <button @click="openDetailModal(user)" type="button" title="View User Details"
                aria-label="View user details"
                class="p-1.5 rounded-lg gc-text-secondary hover:gc-surface-container cursor-pointer">
                <Eye aria-hidden="true" class="w-4 h-4" />
              </button>
              <button @click="handleToggleStatusClick(user)" type="button"
                :aria-label="user.status === 'ACTIVE' ? 'Deactivate user' : 'Activate user'"
                :title="user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'"
                class="p-1.5 rounded-lg gc-text-secondary hover:gc-surface-container cursor-pointer">
                <UserCheck aria-hidden="true" v-if="user.status === 'ACTIVE'" class="w-4 h-4 text-emerald-600" />
                <UserMinus aria-hidden="true" v-else class="w-4 h-4" />
              </button>
              <button @click="openEditModal(user)" type="button" title="Edit User"
                aria-label="Edit user"
                class="p-1.5 rounded-lg gc-text-secondary hover:gc-surface-container cursor-pointer">
                <Edit aria-hidden="true" class="w-4 h-4" />
              </button>
              <button @click="requestDeleteUser(user)" type="button" title="Delete User"
                aria-label="Delete user"
                class="p-1.5 rounded-lg gc-text-muted hover:text-rose-500 hover:gc-surface-container cursor-pointer">
                <Trash2 aria-hidden="true" class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- DESKTOP VIEW: Selectable Table (sm+) -->
      <div class="hidden sm:block w-full overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="gc-surface-low border-b gc-border">
            <tr>
              <th scope="col" class="w-11 px-4 py-3">
                <input type="checkbox" :checked="allFilteredSelected"
                  @change="toggleSelectAll(($event.target as HTMLInputElement).checked)" aria-label="Select all users"
                  class="rounded-sm border gc-border" />
              </th>
              <th scope="col" class="px-4 py-3 text-xs font-medium gc-text-secondary">User</th>
              <th scope="col" class="px-4 py-3 text-xs font-medium gc-text-secondary">Contact &amp; Address</th>
              <th scope="col" class="px-4 py-3 text-xs font-medium gc-text-secondary">Session / Device</th>
              <th scope="col" class="px-4 py-3 text-xs font-medium gc-text-secondary">Role</th>
              <th scope="col" class="px-4 py-3 text-xs font-medium gc-text-secondary">Status</th>
              <th scope="col" class="px-4 py-3 text-xs font-medium gc-text-secondary text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            <!-- Loading Skeletons -->
            <tr v-if="isLoading" v-for="n in 5" :key="'skeleton-' + n" class="gc-table-row animate-pulse">
              <td class="px-4 py-3.5">
                <div class="w-4 h-4 gc-surface-high rounded"></div>
              </td>
              <td class="px-4 py-3.5">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 gc-surface-high rounded-full"></div>
                  <div class="space-y-1.5">
                    <div class="w-28 h-3.5 gc-surface-high rounded"></div>
                    <div class="w-36 h-2.5 gc-surface-container rounded"></div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3.5">
                <div class="w-36 h-3 gc-surface-high rounded"></div>
              </td>
              <td class="px-4 py-3.5">
                <div class="w-24 h-3 gc-surface-high rounded"></div>
              </td>
              <td class="px-4 py-3.5">
                <div class="w-20 h-5 gc-surface-high rounded-md"></div>
              </td>
              <td class="px-4 py-3.5">
                <div class="w-16 h-5 gc-surface-high rounded-md"></div>
              </td>
              <td class="px-4 py-3.5 text-right">
                <div class="w-20 h-6 gc-surface-high rounded-md ml-auto"></div>
              </td>
            </tr>

            <!-- User Rows -->
            <tr v-else v-for="user in filteredUsers" :key="getUserId(user)" class="gc-table-row"
              :aria-selected="selectedIds.has(getUserId(user)) ? 'true' : 'false'">
              <td class="px-4 py-3">
                <input type="checkbox" :checked="selectedIds.has(getUserId(user))"
                  @change="toggleSelectRow(getUserId(user), ($event.target as HTMLInputElement).checked)"
                  :aria-label="'Select ' + getFullName(user)" class="rounded-sm border gc-border" />
              </td>

              <!-- User -->
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div
                    class="w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-xs font-semibold gc-avatar-initials">
                    <img v-if="user.avatar" :src="user.avatar" :alt="getFullName(user)"
                      class="w-full h-full object-cover" referrerpolicy="no-referrer" decoding="async" fetchpriority="high" />
                    <span v-else>{{ getInitials(user) }}</span>
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-sm font-medium gc-text-primary truncate">{{ getFullName(user) }}</span>
                      <span v-if="user.provider" class="px-1.5 py-0.5 rounded text-[10px] gc-badge-neutral">
                        {{ user.provider }}
                      </span>
                    </div>
                    <a :href="getMailtoUrl(user.email)"
                      class="text-xs gc-text-secondary hover:underline truncate block max-w-55"
                      :title="'Email ' + user.email">
                      {{ user.email }}
                    </a>
                  </div>
                </div>
              </td>

              <!-- Contact & Address -->
              <td class="px-4 py-3 max-w-xs">
                <div class="space-y-1">
                  <div v-if="user.phoneNumber || user.addresses?.[0]?.phoneNumber"
                    class="flex items-center gap-2 flex-wrap">
                    <span class="font-mono text-xs gc-text-primary">
                      {{ user.phoneNumber || user.addresses?.[0]?.phoneNumber }}
                    </span>
                    <a :href="getTelegramUrl(user.phoneNumber)" target="_blank" rel="noopener noreferrer"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 text-[10px] font-bold">
                      TG
                    </a>
                    <a :href="getSmsUrl(user.phoneNumber)"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded gc-badge-success text-[12px] font-bold">
                      SMS
                    </a>
                  </div>
                  <div v-if="user.address || (user.addresses && user.addresses.length > 0)"
                    class="flex items-start gap-1">
                    <MapPin aria-hidden="true" class="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                    <span class="text-xs gc-text-secondary line-clamp-1"
                      :title="user.address || user.addresses?.[0]?.address">
                      {{ user.address || user.addresses?.[0]?.address }}
                    </span>
                    <button v-if="user.addresses && user.addresses.length > 1" type="button"
                      @click="openDetailModal(user)"
                      class="px-1.5 py-0.5 rounded text-[10px] font-semibold gc-badge-success shrink-0 cursor-pointer">
                      +{{ user.addresses.length - 1 }}
                    </button>
                  </div>
                  <span v-else-if="!user.phoneNumber" class="text-xs gc-text-muted italic">Not provided</span>
                </div>
              </td>

              <!-- Session / Device -->
              <td class="px-4 py-3">
                <div class="space-y-0.5">
                  <div class="flex items-center gap-1.5 text-xs gc-text-primary">
                    <Laptop aria-hidden="true" class="w-3.5 h-3.5 gc-text-muted shrink-0" />
                    <span class="truncate max-w-35">{{ user.deviceName || 'Web Session' }}</span>
                  </div>
                  <div v-if="user.ipAddress" class="flex items-center gap-1 font-mono text-[11px] gc-text-muted">
                    <Globe aria-hidden="true" class="w-3 h-3 shrink-0" />
                    <span>{{ user.ipAddress }}</span>
                  </div>
                </div>
              </td>

              <!-- Role -->
              <td class="px-4 py-3">
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[12px] font-medium"
                  :class="getRoleBadgeMeta(user.role).class">
                  <ShieldCheck aria-hidden="true" v-if="toAppRole(user.role) === 'ADMIN' || toAppRole(user.role) === 'SUPER_ADMIN'"
                    class="w-3.5 h-3.5" />
                  <UserIcon aria-hidden="true" v-else class="w-3.5 h-3.5 opacity-80" />
                  {{ getRoleBadgeMeta(user.role).label }}
                </span>
              </td>

              <!-- Status -->
              <td class="px-4 py-3">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                  :class="getStatusBadgeClass(user.status)">
                  {{ user.status }}
                </span>
              </td>

              <!-- Actions -->
              <td class="px-4 py-3 text-right">
                <div class="inline-flex items-center justify-end gap-1">
                  <button type="button" @click="openDetailModal(user)" aria-label="View user details"
                    title="View Details &amp; Addresses"
                    class="p-1.5 rounded-lg gc-text-secondary hover:gc-surface-container cursor-pointer">
                    <Eye aria-hidden="true" class="w-4 h-4" />
                  </button>
                  <button type="button" @click="openEditModal(user)" aria-label="Edit user" title="Edit User"
                    class="p-1.5 rounded-lg gc-text-secondary hover:gc-surface-container cursor-pointer">
                    <Edit aria-hidden="true" class="w-4 h-4" />
                  </button>
                  <button type="button" @click="handleToggleStatusClick(user)"
                    :aria-label="user.status === 'ACTIVE' ? 'Deactivate user' : 'Activate user'"
                    :title="user.status === 'ACTIVE' ? 'Deactivate Account' : 'Activate Account'"
                    class="p-1.5 rounded-lg gc-text-secondary hover:gc-surface-container cursor-pointer">
                    <UserCheck aria-hidden="true" v-if="user.status === 'ACTIVE'" class="w-4 h-4 text-emerald-600" />
                    <UserMinus aria-hidden="true" v-else class="w-4 h-4" />
                  </button>
                  <button type="button" @click="requestDeleteUser(user)" aria-label="Delete user" title="Delete User"
                    class="p-1.5 rounded-lg gc-text-muted hover:text-rose-500 hover:gc-surface-container cursor-pointer">
                    <Trash2 aria-hidden="true" class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Empty State -->
      <div v-if="!isLoading && filteredUsers.length === 0" class="p-8 text-center flex flex-col items-center gap-2">
        <div class="w-12 h-12 rounded-full gc-surface-container flex items-center justify-center gc-text-secondary">
          <Users aria-hidden="true" class="w-6 h-6" />
        </div>
        <p class="text-base font-medium gc-text-primary">No matching users found</p>
        <p class="text-xs gc-text-secondary max-w-sm">
          {{ apiError ? 'Could not retrieve users from /auth/viewAll.' : 'Try adjusting your search query, role filter, or status selection.' }}
        </p>
        <div class="mt-2 flex items-center gap-2">
          <button v-if="apiError" @click="fetchUsers(currentPage - 1, pageSize)" type="button"
            class="gc-btn-primary px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer">
            Try Again
          </button>
          <button v-else-if="searchQuery || selectedRole !== 'All' || selectedStatus !== 'All'" @click="resetFilters"
            type="button" class="gc-btn-secondary px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer">
            Reset Filters
          </button>
          <button v-else @click="openAddModal" type="button"
            class="gc-btn-primary px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer">
            Add User
          </button>
        </div>
      </div>

      <!-- Table Footer / Pagination -->
      <div
        class="px-4 py-3 border-t gc-border gc-surface-low flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="flex items-center justify-between sm:justify-start gap-3">
          <span class="text-xs gc-text-secondary tabular-nums">
            Showing {{ filteredUsers.length ? (currentPage - 1) * pageSize + 1 : 0 }}–{{ Math.min(currentPage *
              pageSize, totalElements) }} of {{ totalElements }} users
          </span>
          <select v-model="pageSize" @change="handlePageSizeChange" aria-label="Rows per page"
            class="gc-input rounded-lg px-2 py-1 text-xs">
            <option :value="5">5 / page</option>
            <option :value="10">10 / page</option>
            <option :value="20">20 / page</option>
            <option :value="50">50 / page</option>
          </select>
        </div>

        <div class="flex items-center justify-end gap-1.5">
          <button type="button" :disabled="currentPage === 1 || isLoading" @click="goToPage(currentPage - 1)"
            class="gc-btn-secondary px-2.5 py-1 rounded-lg text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
            Previous
          </button>
          <button v-for="page in displayedPages" :key="page" type="button"
            @click="typeof page === 'number' && goToPage(page)" :disabled="typeof page !== 'number' || isLoading"
            :class="[
              'px-2.5 py-1 rounded-lg text-xs font-medium tabular-nums cursor-pointer',
              currentPage === page ? 'gc-btn-primary' : 'gc-btn-secondary'
            ]">
            {{ page }}
          </button>
          <button type="button" :disabled="currentPage === totalPages || isLoading" @click="goToPage(currentPage + 1)"
            class="gc-btn-secondary px-2.5 py-1 rounded-lg text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
            Next
          </button>
        </div>
      </div>
    </section>

    <!-- Account Details Slide-Over Drawer -->
    <div v-if="isDetailModalOpen && selectedUser"
      class="fixed inset-0 z-50 flex justify-end bg-slate-900/55 backdrop-blur-[1px]"
      @click.self="isDetailModalOpen = false">
      <aside role="dialog" aria-modal="true" aria-labelledby="detailUserName"
        class="gc-surface border-l gc-border w-full max-w-md h-full flex flex-col overflow-hidden">
        <header class="flex items-center justify-between px-5 py-4 border-b gc-border shrink-0">
          <h2 class="text-base font-semibold gc-text-primary">Account Details</h2>
          <button type="button" @click="isDetailModalOpen = false" aria-label="Close drawer"
            class="p-1.5 rounded-md gc-text-secondary hover:gc-surface-container cursor-pointer">
            <X aria-hidden="true" class="w-4 h-4" />
          </button>
        </header>

        <div class="flex-1 overflow-y-auto p-5 space-y-5">
          <!-- Profile Header -->
          <div class="flex items-center gap-3.5">
            <div
              class="w-12 h-12 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-base font-semibold gc-avatar-initials">
              <img v-if="selectedUser.avatar" :src="selectedUser.avatar" :alt="getFullName(selectedUser)"
                class="w-full h-full object-cover" referrerpolicy="no-referrer" />
              <span v-else>{{ getInitials(selectedUser) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <h3 id="detailUserName" class="text-base font-semibold gc-text-primary truncate">{{
                getFullName(selectedUser) }}</h3>
              <a :href="getMailtoUrl(selectedUser.email)"
                class="text-xs gc-text-secondary hover:underline truncate block">
                {{ selectedUser.email }}
              </a>
              <div class="flex items-center gap-1.5 mt-1.5">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-medium"
                  :class="getRoleBadgeMeta(selectedUser.role).class">
                  {{ getRoleBadgeMeta(selectedUser.role).label }}
                </span>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-medium"
                  :class="getStatusBadgeClass(selectedUser.status)">
                  {{ selectedUser.status }}
                </span>
              </div>
            </div>
          </div>

          <!-- Support Chat Access Toggle (ROLE_SUPER_ADMIN -> ROLE_ADMIN) -->
          <div v-if="authStore.isSuperAdmin && selectedUser.role === 'ROLE_ADMIN'"
            class="gc-surface-low rounded-xl p-3.5 border gc-border">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h4 class="font-semibold gc-text-primary text-xs">Support chat access</h4>
                <p class="text-[11px] gc-text-secondary mt-0.5">
                  Controls whether this admin sees and uses the support queue.
                </p>
              </div>
              <button type="button" role="switch" aria-label="Support chat access"
                :aria-checked="selectedUser.supportChatEnabled === true"
                :disabled="updatingSupportAccess"
                @click="setSupportChatAccess(selectedUser.supportChatEnabled !== true)" :class="[
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 cursor-pointer',
                  selectedUser.supportChatEnabled === true ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                ]">
                <span :class="[
                  'inline-block h-4 w-4 rounded-full bg-white transition-transform',
                  selectedUser.supportChatEnabled === true ? 'translate-x-6' : 'translate-x-1'
                ]" />
              </button>
            </div>
            <span class="mt-2 block text-[10px] font-semibold"
              :class="selectedUser.supportChatEnabled === true ? 'text-emerald-600' : 'gc-text-muted'">
              {{ updatingSupportAccess ? 'Updating…' : selectedUser.supportChatEnabled === true ? 'Enabled' : 'Disabled'
              }}
            </span>
          </div>

          <!-- Credentials & Device Info -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl border gc-border gc-surface-low text-xs">
            <div class="sm:col-span-2 flex items-center justify-between gap-2 pb-2 border-b gc-border">
              <div class="min-w-0">
                <p class="text-[11px] font-medium gc-text-muted">User ID</p>
                <p class="font-mono gc-text-primary truncate mt-0.5">{{ getUserId(selectedUser) }}</p>
              </div>
              <button @click="copyToClipboard(getUserId(selectedUser), 'detail-uid')" type="button"
                class="p-1.5 rounded-lg gc-text-muted hover:gc-text-primary cursor-pointer" title="Copy User ID"
                aria-label="Copy user ID">
                <Check aria-hidden="true" v-if="copiedId === 'detail-uid'" class="w-3.5 h-3.5 text-emerald-500" />
                <Copy aria-hidden="true" v-else class="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <p class="text-[11px] font-medium gc-text-muted">Phone Number</p>
              <p class="font-mono gc-text-primary mt-0.5">{{ selectedUser.phoneNumber || 'Not provided' }}</p>
            </div>

            <div>
              <p class="text-[11px] font-medium gc-text-muted">Device Session</p>
              <p class="gc-text-primary mt-0.5 truncate">{{ selectedUser.deviceName || 'Chrome / Web' }}</p>
              <p v-if="selectedUser.ipAddress" class="font-mono text-[10px] gc-text-muted">{{ selectedUser.ipAddress }}
              </p>
            </div>
          </div>

          <!-- Primary Address -->
          <div class="gc-surface-low rounded-xl p-3.5 border gc-border space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="font-semibold gc-text-primary text-xs flex items-center gap-1.5">
                <Home aria-hidden="true" class="w-3.5 h-3.5 text-green-500" />
                <span>Primary Delivery Address</span>
              </h4>
              <button v-if="selectedUser.address" @click="copyToClipboard(selectedUser.address, 'detail-primary-addr')"
                type="button" class="p-1 rounded gc-text-muted hover:gc-text-primary cursor-pointer"
                title="Copy primary address" aria-label="Copy primary address">
                <Check aria-hidden="true" v-if="copiedId === 'detail-primary-addr'" class="w-3.5 h-3.5 text-green-500" />
                <Copy aria-hidden="true" v-else class="w-3.5 h-3.5" />
              </button>
            </div>
            <p v-if="selectedUser.address" class="text-xs gc-text-secondary leading-relaxed">
              {{ selectedUser.address }}
            </p>
            <p v-else class="text-xs gc-text-muted italic">No primary address recorded.</p>
          </div>

          <!-- All Saved Addresses -->
          <div class="space-y-2">
            <h4 class="font-semibold gc-text-primary text-xs flex items-center gap-1.5">
              <MapPin aria-hidden="true" class="w-3.5 h-3.5 text-green-500" />
              <span>All Saved Addresses ({{ selectedUser.addresses?.length || 0 }})</span>
            </h4>
            <div v-if="selectedUser.addresses && selectedUser.addresses.length > 0" class="space-y-2">
              <div v-for="(addr, idx) in selectedUser.addresses" :key="addr.id || 'addr-' + idx"
                class="gc-surface-low p-3 rounded-xl border gc-border space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 text-xs">
                    <span class="font-semibold gc-text-primary">{{ addr.recipientName || getFullName(selectedUser)
                    }}</span>
                    <span v-if="addr.phoneNumber" class="font-mono gc-text-muted">&bull; {{ addr.phoneNumber }}</span>
                  </div>
                  <div class="flex items-center gap-1">
                    <span v-if="addr.isDefault"
                      class="px-1.5 py-0.5 rounded text-[10px] font-semibold gc-badge-success inline-flex items-center gap-0.5">
                      <CheckCircle2 aria-hidden="true" class="w-2.5 h-2.5" /> Default
                    </span>
                    <button @click="copyToClipboard(addr.address, 'sub-addr-' + addr.id)" type="button"
                      class="p-1 gc-text-muted hover:gc-text-primary cursor-pointer" title="Copy address"
                      aria-label="Copy address">
                      <Check aria-hidden="true" v-if="copiedId === 'sub-addr-' + addr.id" class="w-3 h-3 text-green-500" />
                      <Copy aria-hidden="true" v-else class="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <p class="text-xs gc-text-secondary leading-relaxed">{{ addr.address }}</p>
              </div>
            </div>
            <div v-else class="text-center py-4 rounded-xl border border-dashed gc-border gc-text-muted text-xs">
              No additional addresses registered.
            </div>
          </div>
        </div>

        <footer
          class="px-5 py-3.5 border-t gc-border gc-surface-low flex flex-wrap items-center justify-end gap-2 shrink-0">
          <a v-if="selectedUser.phoneNumber" :href="getTelegramUrl(selectedUser.phoneNumber)" target="_blank"
            rel="noopener noreferrer"
            class="px-3 py-1.5 rounded-md bg-[#229ED9] hover:bg-[#1e8ec3] text-white text-xs font-medium">
            Telegram
          </a>
          <a v-if="selectedUser.phoneNumber" :href="getSmsUrl(selectedUser.phoneNumber)"
            class="gc-btn-secondary px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1">
            <MessageSquare aria-hidden="true" class="w-3.5 h-3.5" /> SMS
          </a>
          <a :href="getMailtoUrl(selectedUser.email)"
            class="gc-btn-secondary px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1">
            <Mail aria-hidden="true" class="w-3.5 h-3.5" /> Email
          </a>
          <button type="button" @click="isDetailModalOpen = false"
            class="gc-btn-primary px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer">
            Close
          </button>
        </footer>
      </aside>
    </div>

    <!-- Add / Edit User Modal -->
    <div v-if="isModalOpen"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-[1px] p-0 sm:p-4"
      @click.self="isModalOpen = false">
      <div role="dialog" aria-modal="true"
        class="gc-surface border gc-border w-full sm:max-w-2xl rounded-md sm:rounded-md overflow-hidden">
        <header class="flex items-start justify-between gap-4 px-5 py-4 border-b gc-border">
          <div>
            <h2 class="text-base font-semibold gc-text-primary">
              {{ isEditMode ? 'Edit User Account' : 'Add New User' }}
            </h2>
            <p class="text-xs gc-text-secondary mt-0.5">
              Assign a role and configure account access.
            </p>
          </div>
          <button type="button" @click="isModalOpen = false" aria-label="Close dialog"
            class="p-1.5 rounded-md gc-text-secondary hover:gc-surface-container cursor-pointer">
            <X aria-hidden="true" class="w-4 h-4" />
          </button>
        </header>

        <form @submit.prevent="saveUser" class="p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium gc-text-primary">First Name *</span>
              <input aria-label="First name" v-model="formFirstName" type="text" required placeholder="First name"
                class="gc-input w-full rounded-md px-3 py-2 text-sm" />
            </label>
            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium gc-text-primary">Last Name</span>
              <input aria-label="Last name" v-model="formLastName" type="text" placeholder="Last name"
                class="gc-input w-full rounded-md px-3 py-2 text-sm" />
            </label>
          </div>

          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium gc-text-primary">Email Address *</span>
            <input aria-label="Email address" v-model="formEmail" type="email" required placeholder="user@example.com"
              class="gc-input w-full rounded-md px-4 py-2 text-sm" />
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium gc-text-primary">Phone Number</span>
            <input aria-label="Phone number" v-model="formPhone" type="tel" placeholder="012 345 678"
              class="gc-input w-full rounded-md px-3 py-2 text-sm" />
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium gc-text-primary">Primary Delivery Address</span>
            <textarea aria-label="Address" v-model="formAddress" rows="2" placeholder="Street, sangkat, khan, province/city"
              class="gc-input w-full rounded-md px-3 py-2 text-sm"></textarea>
          </label>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium gc-text-primary">Role</span>
              <select aria-label="User role" v-model="formRole" class="gc-input w-full rounded-md px-3 py-2 text-sm">
                <option v-for="r in VALID_ROLES" :key="r" :value="r">{{ getRoleBadgeMeta(r).label }} ({{ r }})</option>
              </select>
            </label>
            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium gc-text-primary">Account Status</span>
              <select aria-label="User status" v-model="formStatus" class="gc-input w-full rounded-md px-3 py-2 text-sm">
                <option value="ACTIVE">ACTIVE</option>
                <option value="PENDING">PENDING</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </label>
          </div>

          <footer class="flex items-center justify-end gap-2 pt-3 gc-border">
            <button type="button" @click="isModalOpen = false"
              class="gc-btn-secondary px-4 py-2 rounded-md text-[16px] sm:text-sm font-medium cursor-pointer">
              Cancel
            </button>
            <button type="submit"
              class="gc-btn-primary px-4 py-2 rounded-md text-[16px] sm:text-sm font-semibold cursor-pointer">
              {{ isEditMode ? 'Update User' : 'Save User' }}
            </button>
          </footer>
        </form>
      </div>
    </div>

    <!-- Confirm Deactivate / Delete Alert Dialog -->
    <div v-if="confirmDialog.open && confirmDialog.user"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[1px] p-4"
      @click.self="confirmDialog.open = false">
      <div role="alertdialog" aria-modal="true"
        class="gc-surface border gc-border w-full max-w-md rounded-md overflow-hidden">
        <header class="px-5 pt-5 pb-2 flex items-center gap-2.5">
          <AlertTriangle aria-hidden="true" class="w-5 h-5 shrink-0 gc-danger-icon" />
          <h2 class="text-base font-semibold gc-text-primary">
            {{ confirmDialog.type === 'deactivate' ? 'Deactivate user account?' : 'Delete user account?' }}
          </h2>
        </header>
        <div class="px-5 pb-5">
          <p class="text-xs sm:text-sm gc-text-secondary leading-relaxed">
            <span class="font-medium gc-text-primary">{{ getFullName(confirmDialog.user) }}</span>
            ({{ confirmDialog.user.email }})
            {{
              confirmDialog.type === 'deactivate'
                ? 'will immediately lose active access until reactivated.'
                : 'will be removed from the directory.'
            }}
          </p>
        </div>
        <footer class="flex items-center justify-end gap-2 px-5 py-3.5 border-t gc-border gc-surface-low">
          <button type="button" @click="confirmDialog.open = false"
            class="gc-btn-secondary px-4 py-2 rounded-md text-xs sm:text-sm font-medium cursor-pointer">
            Cancel
          </button>
          <button type="button" @click="executeConfirmDialog"
            class="gc-btn-danger px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer">
            {{ confirmDialog.type === 'deactivate' ? 'Deactivate Account' : 'Delete User' }}
          </button>
        </footer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gc-metric-brand,
.gc-avatar-initials,
.gc-bulk-bar {
  background-color: var(--app-color-light);
  color: var(--color-success);
}

.gc-avatar-initials {
  border: 1px solid var(--app-color-border);
}

.gc-bulk-text {
  color: var(--color-success);
}

.gc-filter-active {
  background-color: var(--app-color-light);
  color: var(--color-success);
  border-color: var(--app-color-border);
}

.gc-table-row {
  border-bottom: 1px solid var(--color-app-line);
  transition: background-color 140ms ease;
}

.gc-table-row:hover {
  background-color: var(--color-surface-container-low);
}

.gc-table-row[aria-selected="true"] {
  background-color: var(--app-color-light);
}

.gc-btn-danger {
  background-color: var(--color-error);
  color: #ffffff;
  transition: opacity 160ms ease;
}

.gc-btn-danger:hover:not(:disabled) {
  opacity: 0.9;
}

.gc-danger-icon {
  color: var(--color-error);
}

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
