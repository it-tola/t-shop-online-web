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
Edit,
Trash2,
X,
Eye,
RefreshCw,
Copy,
Check,
AlertCircle
} from 'lucide-vue-next'
import { normalizeRole, toAppRole, VALID_ROLES } from '../utils/security'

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
const formRole = ref<string>('ROLE_USER')
const formStatus = ref<string>('ACTIVE')

// Toast helper
function showToast(msg: string) {
  toastMessage.value = msg
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = null
  }, 2500)
}

// Copy helper
async function copyToClipboard(text: string, idKey?: string) {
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

    users.value = content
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
      return { label: 'Super Admin', class: 'bg-rose-50 text-rose-700 border-rose-200' }
    case 'ADMIN':
      return { label: 'Admin', class: 'bg-purple-50 text-purple-700 border-purple-200' }
    case 'SUPERVISOR':
      return { label: 'Supervisor', class: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
    case 'MANAGER':
      return { label: 'Manager', class: 'bg-blue-50 text-blue-700 border-blue-200' }
    case 'AUDIT':
      return { label: 'Audit', class: 'bg-amber-50 text-amber-700 border-amber-200' }
    case 'DBA':
      return { label: 'DBA', class: 'bg-teal-50 text-teal-700 border-teal-200' }
    case 'SALE':
      return { label: 'Sales', class: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    default:
      return { label: 'User', class: 'bg-slate-100 text-slate-700 border-slate-200' }
  }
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
      u.userId.toLowerCase().includes(q)

    const matchesRole =
      selectedRole.value === 'All' ||
      normalizeRole(u.role) === normalizeRole(selectedRole.value)

    const matchesStatus =
      selectedStatus.value === 'All' ||
      u.status === selectedStatus.value

    return matchesSearch && matchesRole && matchesStatus
  })
})

// Pagination matching other admin pages (ProductAdminPage)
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
  formRole.value = 'ROLE_USER'
  formStatus.value = 'ACTIVE'
  isModalOpen.value = true
}

function openEditModal(user: UserContent) {
  isEditMode.value = true
  editUserId.value = user.userId
  formFirstName.value = user.firstName
  formLastName.value = user.lastName || ''
  formEmail.value = user.email
  formPhone.value = user.phoneNumber || ''
  formRole.value = user.role
  formStatus.value = user.status
  isModalOpen.value = true
}

function saveUser() {
  if (!formFirstName.value || !formEmail.value) {
    showToast('Please fill out first name and email')
    return
  }

  if (isEditMode.value && editUserId.value) {
    const idx = users.value.findIndex(u => u.userId === editUserId.value)
    if (idx !== -1) {
      users.value[idx] = {
        ...users.value[idx],
        firstName: formFirstName.value,
        lastName: formLastName.value || null,
        email: formEmail.value,
        phoneNumber: formPhone.value || null,
        role: formRole.value,
        status: formStatus.value
      }
      showToast('User updated successfully')
    }
  } else {
    const newUser: UserContent = {
      userId: crypto.randomUUID ? crypto.randomUUID() : 'usr_' + Date.now(),
      firstName: formFirstName.value,
      lastName: formLastName.value || null,
      email: formEmail.value,
      phoneNumber: formPhone.value || null,
      avatar: null,
      provider: null,
      role: formRole.value,
      status: formStatus.value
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

function deleteUser(userId: string) {
  if (confirm('Are you sure you want to remove this user?')) {
    users.value = users.value.filter(u => u.userId !== userId)
    totalElements.value = Math.max(0, totalElements.value - 1)
    showToast('User removed')
  }
}

onMounted(() => {
  fetchUsers(0, pageSize.value)
})
</script>

<template>
  <div class="p-4 md:p-6 space-y-6">

    <!-- Toast Notification -->
    <div v-if="toastMessage" class="toast toast-top toast-end z-50">
      <div
        class="alert alert-info bg-slate-900 text-white shadow-xl text-sm py-2 px-4 rounded-xl flex items-center gap-2">
        <Check class="w-4 h-4 text-emerald-400" />
        <span>{{ toastMessage }}</span>
      </div>
    </div>

    <!-- Header Section -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-3">
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">User Management</h1>
          <span class="badge badge-sm bg-slate-100 text-slate-600 border-slate-200 font-mono text-[11px]">
            GET /auth/viewAll
          </span>
        </div>
        <p class="text-slate-500 text-sm mt-1">
          Manage system users, administrators, roles, permissions and account access.
        </p>
      </div>

      <div class="flex items-center gap-2.5">
        <button @click="fetchUsers(currentPage, pageSize)" :disabled="isLoading"
          class="btn btn-outline btn-sm sm:btn-md gap-2 border-slate-200 text-slate-700 hover:bg-slate-100"
          title="Refresh Data from API">
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
          <span class="hidden sm:inline">Refresh</span>
        </button>

        <button @click="openAddModal"
          class="btn bg-color btn-sm sm:btn-md gap-2 shadow-md hover:shadow-primary/20 transition-all">
          <Plus class="w-4 h-4" />
          <span class="text-white">Add User</span>
        </button>
      </div>
    </div>

    <!-- API Error Banner -->
    <div v-if="apiError"
      class="alert bg-red-50 border border-red-200 text-red-800 text-xs py-3 px-4 rounded-2xl flex items-center justify-between shadow-xs">
      <div class="flex items-center gap-2">
        <AlertCircle class="w-4 h-4 text-red-600 flex-shrink-0" />
        <div>
          <span class="font-bold">Failed to load /auth/viewAll: </span>
          <span>{{ apiError }}</span>
        </div>
      </div>
      <button @click="fetchUsers(currentPage, pageSize)"
        class="btn btn-xs bg-red-600 hover:bg-red-700 text-white border-none rounded-lg px-3">
        Retry
      </button>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <!-- Total Users -->
      <div
        class="card bg-white border border-slate-100 shadow-sm p-5 flex flex-row items-center gap-4 hover:border-slate-200 transition-all rounded-2xl">
        <div class="p-3.5 bg-primary/10 text-primary rounded-2xl">
          <Users class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Users</p>
          <h3 class="text-2xl font-bold text-slate-800 mt-0.5">{{ totalUsersCount }}</h3>
        </div>
      </div>

      <!-- Active Users -->
      <div
        class="card bg-white border border-slate-100 shadow-sm p-5 flex flex-row items-center gap-4 hover:border-slate-200 transition-all rounded-2xl">
        <div class="p-3.5 bg-emerald-50 text-emerald-600 rounded-2xl">
          <UserCheck class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Users</p>
          <h3 class="text-2xl font-bold text-slate-800 mt-0.5">{{ activeUsersCount }}</h3>
        </div>
      </div>

      <!-- Admins -->
      <div
        class="card bg-white border border-slate-100 shadow-sm p-5 flex flex-row items-center gap-4 hover:border-slate-200 transition-all rounded-2xl">
        <div class="p-3.5 bg-purple-50 text-purple-600 rounded-2xl">
          <ShieldCheck class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Administrators</p>
          <h3 class="text-2xl font-bold text-slate-800 mt-0.5">{{ adminUsersCount }}</h3>
        </div>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div
      class="card bg-white border border-slate-100 shadow-sm p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
      <!-- Search Input -->
      <div class="relative flex-1">
        <span class="absolute inset-y-0 left-0 pl-3 flex items-center
           text-slate-400 pointer-events-none">
          <Search class="w-4 h-4" />
        </span>

        <input v-model="searchQuery" type="text" placeholder="Search by name, email, phone, or ID..." class="input input-sm sm:input-md w-full pl-9 rounded-xl text-sm
           border border-slate-200
           focus:outline-none focus:border-success focus:ring-1 focus:ring-success
           active:outline-none" />
      </div>

      <!-- Role & Status Selects -->
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-2">
          <Filter class="w-4 h-4 text-slate-400" />
          <span class="text-xs font-medium text-slate-500">Role:</span>
          <select v-model="selectedRole" class="select select-bordered select-sm rounded-xl text-xs">
            <option value="All">All Roles</option>
            <option v-for="r in VALID_ROLES" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-xs font-medium text-slate-500">Status:</span>
          <select v-model="selectedStatus" class="select select-bordered select-sm rounded-xl text-xs">
            <option value="All">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Users Table Card -->
    <div class="card bg-white border border-slate-100 shadow-sm overflow-hidden rounded-2xl">
      <div class="overflow-x-auto">
        <table class="table table-zebra w-full text-left">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-100 text-xs text-slate-500 font-bold uppercase tracking-wider">
              <th class="py-3 px-4">User</th>
              <th class="py-3 px-4">Contact</th>
              <th class="py-3 px-4">Role</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4">User ID</th>
              <th class="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            <!-- Loading Skeletons -->
            <tr v-if="isLoading" v-for="n in 5" :key="'skeleton-' + n" class="animate-pulse">
              <td class="py-4 px-4">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 bg-slate-200 rounded-full"></div>
                  <div class="space-y-1.5">
                    <div class="w-28 h-3.5 bg-slate-200 rounded"></div>
                    <div class="w-36 h-2.5 bg-slate-100 rounded"></div>
                  </div>
                </div>
              </td>
              <td class="py-4 px-4">
                <div class="w-24 h-3 bg-slate-200 rounded"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-16 h-5 bg-slate-200 rounded-full"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-14 h-5 bg-slate-200 rounded-full"></div>
              </td>
              <td class="py-4 px-4">
                <div class="w-20 h-3 bg-slate-100 rounded"></div>
              </td>
              <td class="py-4 px-4 text-right">
                <div class="w-16 h-6 bg-slate-200 rounded ml-auto"></div>
              </td>
            </tr>

            <!-- User Rows -->
            <tr v-else v-for="user in filteredUsers" :key="user.userId"
              class="hover:bg-slate-50/70 transition-colors border-b border-slate-50">
              <!-- Avatar & Names -->
              <td class="py-3.5 px-4">
                <div class="flex items-center gap-3">
                  <div
                    class="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0 shadow-sm border border-slate-100">
                    <img v-if="user.avatar" :src="user.avatar" :alt="getFullName(user)"
                      class="w-full h-full object-cover" referrerpolicy="no-referrer" loading="lazy" />
                    <div v-else
                      class="w-full h-full flex items-center justify-center text-white text-xs font-bold bg-gradient-to-tr"
                      :class="getAvatarBg(user.email)">
                      {{ getInitials(user) }}
                    </div>
                  </div>

                  <div class="min-w-0">
                    <div class="font-bold text-slate-800 text-sm flex items-center gap-1.5 truncate">
                      <span>{{ getFullName(user) }}</span>
                      <span v-if="user.provider" class="badge badge-xs badge-ghost text-[10px] text-slate-400">
                        {{ user.provider }}
                      </span>
                    </div>
                    <div class="text-xs text-slate-400 truncate flex items-center gap-1">
                      <Mail class="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>{{ user.email }}</span>
                    </div>
                  </div>
                </div>
              </td>

              <!-- Contact / Phone -->
              <td class="py-3.5 px-4">
                <div class="flex items-center gap-1.5 text-xs text-slate-600">
                  <Phone class="w-3.5 h-3.5 text-slate-400" />
                  <span>{{ user.phoneNumber || 'Not provided' }}</span>
                </div>
              </td>

              <!-- Role -->
              <td class="py-3.5 px-4">
                <span class="badge border gap-1 text-xs font-semibold px-2.5 py-1"
                  :class="getRoleBadgeMeta(user.role).class">
                  <ShieldCheck v-if="toAppRole(user.role) === 'ADMIN' || toAppRole(user.role) === 'SUPER_ADMIN'" class="w-3.5 h-3.5 text-purple-600" />
                  <UserIcon v-else class="w-3.5 h-3.5 opacity-70" />
                  {{ getRoleBadgeMeta(user.role).label }}
                </span>
              </td>

              <!-- Status -->
              <td class="py-3.5 px-4">
                <span class="badge text-xs font-bold px-2.5 py-1"
                  :class="user.status === 'ACTIVE' ? 'badge-success text-white' : 'badge-ghost text-slate-400'">
                  {{ user.status }}
                </span>
              </td>

              <!-- User ID (truncated with copy) -->
              <td class="py-3.5 px-4">
                <button @click="copyToClipboard(user.userId, user.userId)"
                  class="group flex items-center gap-1 text-xs font-mono text-slate-500 hover:text-primary transition-colors bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-lg border border-slate-200/60"
                  title="Click to copy full User ID">
                  <span>{{ user.userId.slice(0, 8) }}...</span>
                  <Check v-if="copiedId === user.userId" class="w-3 h-3 text-emerald-500" />
                  <Copy v-else class="w-3 h-3 text-slate-400 group-hover:text-primary" />
                </button>
              </td>

              <!-- Actions -->
              <td class="py-3.5 px-4 text-right">
                <div class="flex items-center justify-end gap-1">
                  <!-- View Details -->
                  <button @click="openDetailModal(user)"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-primary hover:bg-slate-100"
                    title="View User Details">
                    <Eye class="w-4 h-4" />
                  </button>

                  <!-- Toggle Status -->
                  <button @click="toggleUserStatus(user)" class="btn btn-ghost btn-circle btn-sm hover:bg-slate-100"
                    :class="user.status === 'ACTIVE' ? 'text-emerald-600' : 'text-slate-400'"
                    :title="user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'">
                    <UserCheck v-if="user.status === 'ACTIVE'" class="w-4 h-4" />
                    <UserMinus v-else class="w-4 h-4" />
                  </button>

                  <!-- Edit User -->
                  <button @click="openEditModal(user)"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    title="Edit User">
                    <Edit class="w-4 h-4" />
                  </button>

                  <!-- Delete User -->
                  <button @click="deleteUser(user.userId)"
                    class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-error hover:bg-error/10"
                    title="Delete User">
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>

            <!-- Empty State -->
            <tr v-if="!isLoading && filteredUsers.length === 0">
              <td colspan="6" class="text-center py-12">
                <div class="flex flex-col items-center justify-center space-y-2">
                  <div class="p-3 bg-slate-50 rounded-full text-slate-400">
                    <Users class="w-8 h-8" />
                  </div>
                  <p class="font-bold text-slate-700 text-sm">No users found</p>
                  <p class="text-slate-400 text-xs">
                    {{ apiError ? 'Could not retrieve users from /auth/viewAll.' : 'No users match your criteria.' }}
                  </p>
                  <button v-if="apiError" @click="fetchUsers(currentPage, pageSize)"
                    class="btn btn-xs btn-primary mt-2">
                    Try Again
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100">
        <p class="text-xs text-slate-500">
          Showing {{ filteredUsers.length ? (currentPage - 1) * pageSize + 1 : 0 }} –
          {{ Math.min(currentPage * pageSize, totalElements) }} of {{ totalElements }} users
        </p>
        <div class="flex items-center gap-2">
          <select v-model="pageSize" @change="handlePageSizeChange" class="select select-bordered select-xs rounded-lg text-xs">
            <option :value="5">5 / page</option>
            <option :value="10">10 / page</option>
            <option :value="20">20 / page</option>
            <option :value="50">50 / page</option>
          </select>
          <div class="flex items-center gap-1">
            <button aria-label="previous page"
              class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              :disabled="currentPage === 1 || isLoading" @click="goToPage(currentPage - 1)">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button aria-label="page" v-for="page in displayedPages" :key="page"
              @click="typeof page === 'number' && goToPage(page)"
              :disabled="typeof page !== 'number' || isLoading"
              :class="[
                'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
                currentPage === page
                  ? 'bg-[#14A44D] text-white'
                  : typeof page === 'number'
                    ? 'text-slate-500 hover:bg-slate-100 cursor-pointer'
                    : 'text-slate-400 cursor-default'
              ]">{{ page }}</button>
            <button aria-label="next page"
              class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              :disabled="currentPage === totalPages || isLoading"
              @click="goToPage(currentPage + 1)">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- User Detail Modal -->
    <div v-if="isDetailModalOpen && selectedUser" class="modal modal-open">
      <div class="modal-box max-w-lg bg-white p-6 rounded-3xl relative shadow-2xl">
        <button @click="isDetailModalOpen = false"
          class="btn btn-sm btn-circle btn-ghost absolute right-4 top-4 text-slate-400 hover:text-slate-600">
          <X class="w-5 h-5" />
        </button>

        <!-- Profile Header -->
        <div class="flex items-center gap-4 mb-6 pb-4 border-b border-slate-100">
          <div class="w-16 h-16 rounded-full overflow-hidden shadow-md border-2 border-slate-100 flex-shrink-0">
            <img v-if="selectedUser.avatar" :src="selectedUser.avatar" :alt="getFullName(selectedUser)"
              class="w-full h-full object-cover" referrerpolicy="no-referrer" />
            <div v-else
              class="w-full h-full flex items-center justify-center text-white text-lg font-bold bg-gradient-to-tr"
              :class="getAvatarBg(selectedUser.email)">
              {{ getInitials(selectedUser) }}
            </div>
          </div>

          <div>
            <h3 class="font-extrabold text-xl text-slate-800">{{ getFullName(selectedUser) }}</h3>
            <p class="text-xs text-slate-400 mt-0.5">{{ selectedUser.email }}</p>
            <div class="flex items-center gap-2 mt-2">
              <span class="badge text-xs font-bold px-2 py-0.5 border"
                :class="getRoleBadgeMeta(selectedUser.role).class">
                {{ getRoleBadgeMeta(selectedUser.role).label }}
              </span>
              <span class="badge text-xs font-bold px-2 py-0.5"
                :class="selectedUser.status === 'ACTIVE' ? 'badge-success text-white' : 'badge-ghost text-slate-400'">
                {{ selectedUser.status }}
              </span>
            </div>
          </div>
        </div>

        <!-- Detail Information Rows -->
        <div class="space-y-3.5 text-xs text-slate-600">
          <div class="flex justify-between items-center py-1.5 border-b border-slate-50">
            <span class="text-slate-400">User ID</span>
            <div class="flex items-center gap-2">
              <span class="font-mono text-slate-800">{{ selectedUser.userId }}</span>
              <button @click="copyToClipboard(selectedUser.userId)"
                class="btn btn-ghost btn-xs text-slate-400 hover:text-primary p-1" title="Copy User ID">
                <Copy class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div class="flex justify-between items-center py-1.5 border-b border-slate-50">
            <span class="text-slate-400">First Name</span>
            <span class="font-semibold text-slate-800">{{ selectedUser.firstName }}</span>
          </div>

          <div class="flex justify-between items-center py-1.5 border-b border-slate-50">
            <span class="text-slate-400">Last Name</span>
            <span class="font-semibold text-slate-800">{{ selectedUser.lastName || '—' }}</span>
          </div>

          <div class="flex justify-between items-center py-1.5 border-b border-slate-50">
            <span class="text-slate-400">Phone Number</span>
            <span class="font-semibold text-slate-800">{{ selectedUser.phoneNumber || 'Not provided' }}</span>
          </div>

          <div class="flex justify-between items-center py-1.5 border-b border-slate-50">
            <span class="text-slate-400">Login Provider</span>
            <span class="font-semibold text-slate-800">{{ selectedUser.provider || 'Direct / Password' }}</span>
          </div>


        </div>

        <div class="mt-6 pt-4 border-t border-slate-100 flex justify-end">
          <button @click="isDetailModalOpen = false" class="btn btn-primary btn-sm rounded-xl px-5">
            Close
          </button>
        </div>
      </div>
    </div>

    <!-- Add / Edit Modal -->
    <div v-if="isModalOpen" class="modal modal-open">
      <div class="modal-box max-w-md bg-white p-6 rounded-3xl relative shadow-2xl">
        <button @click="isModalOpen = false"
          class="btn btn-sm btn-circle btn-ghost absolute right-4 top-4 text-slate-400 hover:text-slate-600">
          <X class="w-5 h-5" />
        </button>

        <h3 class="font-extrabold text-xl text-slate-800 mb-5">
          {{ isEditMode ? 'Edit User Profile' : 'Add New User' }}
        </h3>

        <form @submit.prevent="saveUser" class="space-y-4">
          <!-- First Name & Last Name -->
          <div class="grid grid-cols-2 gap-3">
            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-xs font-bold text-slate-600">First Name
                  *</span></label>
              <input v-model="formFirstName" type="text" placeholder="First name"
                class="input input-bordered input-sm w-full rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                required />
            </div>

            <div class="form-control">
              <label class="label pb-1"><span class="label-text text-xs font-bold text-slate-600">Last
                  Name</span></label>
              <input v-model="formLastName" type="text" placeholder="Last name"
                class="input input-bordered input-sm w-full rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent text-sm" />
            </div>
          </div>

          <!-- Email -->
          <div class="form-control">
            <label class="label pb-1"><span class="label-text text-xs font-bold text-slate-600">Email Address
                *</span></label>
            <input v-model="formEmail" type="email" placeholder="user@example.com"
              class="input input-bordered input-sm w-full rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
              required />
          </div>

          <!-- Phone Number -->
          <div class="form-control">
            <label class="label pb-1"><span class="label-text text-xs font-bold text-slate-600">Phone
                Number</span></label>
            <input v-model="formPhone" type="tel" placeholder="012 345 678"
              class="input input-bordered input-sm w-full rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent text-sm" />
          </div>

          <!-- Role -->
          <div class="form-control">
            <label class="label pb-1"><span class="label-text text-xs font-bold text-slate-600">Role</span></label>
            <select v-model="formRole" class="select select-bordered select-sm w-full rounded-xl text-sm">
              <option v-for="r in VALID_ROLES" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>

          <!-- Status -->
          <div class="form-control">
            <label class="label pb-1"><span class="label-text text-xs font-bold text-slate-600">Status</span></label>
            <select v-model="formStatus" class="select select-bordered select-sm w-full rounded-xl text-sm">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
            <button type="button" @click="isModalOpen = false" class="btn btn-ghost btn-sm rounded-xl">
              Cancel
            </button>
            <button type="submit" class="btn btn-primary btn-sm rounded-xl px-5 shadow-md">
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
