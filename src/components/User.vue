<script setup lang="ts">
import { ref, computed } from 'vue'
import
{
  Users,
  UserCheck,
  UserMinus,
  Plus,
  Search,
  Filter,
  Mail,
  Shield,
  ToggleLeft,
  ToggleRight,
  Edit,
  Trash2,
  X
} from 'lucide-vue-next'

interface UserItem
{
  id: number
  name: string
  username: string
  email: string
  role: 'Admin' | 'Supplier' | 'Customer'
  status: 'Active' | 'Inactive'
  avatar: string
  createdAt: string
}

// Sample users list
const users = ref<UserItem[]>( [
  { id: 1, name: 'Ayman Echakar', username: '@aymanch-03', email: 'ayman@lumiere.com', role: 'Admin', status: 'Active', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&h=256&fit=crop', createdAt: '2025-01-15' },
  { id: 2, name: 'Sophea Kim', username: '@sophea_k', email: 'sophea.kim@supplier.com', role: 'Supplier', status: 'Active', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=256&h=256&fit=crop', createdAt: '2025-02-10' },
  { id: 3, name: 'Bona Ouk', username: '@bona_ouk', email: 'bona.ouk@gmail.com', role: 'Customer', status: 'Active', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=256&h=256&fit=crop', createdAt: '2026-03-01' },
  { id: 4, name: 'Linda Watson', username: '@linda_w', email: 'linda.w@lumiere.com', role: 'Admin', status: 'Inactive', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=256&h=256&fit=crop', createdAt: '2025-05-20' },
  { id: 5, name: 'Devid Chan', username: '@devid_c', email: 'devid.chan@supplier.com', role: 'Supplier', status: 'Active', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?q=80&w=256&h=256&fit=crop', createdAt: '2025-11-12' },
  { id: 6, name: 'Srey Leak', username: '@sreyleak_skin', email: 'sreyleak@gmail.com', role: 'Customer', status: 'Active', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=256&h=256&fit=crop', createdAt: '2026-05-18' }
] )

const searchQuery = ref( '' )
const selectedRole = ref<string>( 'All' )
const selectedStatus = ref<string>( 'All' )

// Modal states
const isModalOpen = ref( false )
const isEditMode = ref( false )
const currentUserId = ref<number | null>( null )

// Form states
const formName = ref( '' )
const formUsername = ref( '' )
const formEmail = ref( '' )
const formRole = ref<'Admin' | 'Supplier' | 'Customer'>( 'Customer' )
const formStatus = ref<'Active' | 'Inactive'>( 'Active' )

// Stats computed properties
const totalUsersCount = computed( () => users.value.length )
const activeUsersCount = computed( () => users.value.filter( u => u.status === 'Active' ).length )
const inactiveUsersCount = computed( () => users.value.filter( u => u.status === 'Inactive' ).length )

// Filtered users
const filteredUsers = computed( () =>
{
  return users.value.filter( user =>
  {
    const matchesSearch =
      user.name.toLowerCase().includes( searchQuery.value.toLowerCase() ) ||
      user.username.toLowerCase().includes( searchQuery.value.toLowerCase() ) ||
      user.email.toLowerCase().includes( searchQuery.value.toLowerCase() )

    const matchesRole = selectedRole.value === 'All' || user.role === selectedRole.value
    const matchesStatus = selectedStatus.value === 'All' || user.status === selectedStatus.value

    return matchesSearch && matchesRole && matchesStatus
  } )
} )

const openAddModal = () =>
{
  isEditMode.value = false
  currentUserId.value = null
  formName.value = ''
  formUsername.value = ''
  formEmail.value = ''
  formRole.value = 'Customer'
  formStatus.value = 'Active'
  isModalOpen.value = true
}

const openEditModal = ( user: UserItem ) =>
{
  isEditMode.value = true
  currentUserId.value = user.id
  formName.value = user.name
  formUsername.value = user.username
  formEmail.value = user.email
  formRole.value = user.role
  formStatus.value = user.status
  isModalOpen.value = true
}

const saveUser = () =>
{
  if ( !formName.value || !formUsername.value || !formEmail.value )
  {
    alert( 'Please fill out all required fields' )
    return
  }

  if ( isEditMode.value && currentUserId.value !== null )
  {
    // Update existing user
    const index = users.value.findIndex( u => u.id === currentUserId.value )
    if ( index !== -1 )
    {
      users.value[ index ] = {
        ...users.value[ index ],
        name: formName.value,
        username: formUsername.value.startsWith( '@' ) ? formUsername.value : '@' + formUsername.value,
        email: formEmail.value,
        role: formRole.value,
        status: formStatus.value
      }
    }
  } else
  {
    // Add new user
    const newId = users.value.length > 0 ? Math.max( ...users.value.map( u => u.id ) ) + 1 : 1
    const randomAvatar = `https://images.unsplash.com/photo-${ 1500000000000 + Math.floor( Math.random() * 1000000 ) }?q=80&w=256&h=256&fit=crop`

    users.value.push( {
      id: newId,
      name: formName.value,
      username: formUsername.value.startsWith( '@' ) ? formUsername.value : '@' + formUsername.value,
      email: formEmail.value,
      role: formRole.value,
      status: formStatus.value,
      avatar: randomAvatar,
      createdAt: new Date().toISOString().split( 'T' )[ 0 ]
    } )
  }

  isModalOpen.value = false
}

const toggleUserStatus = ( user: UserItem ) =>
{
  user.status = user.status === 'Active' ? 'Inactive' : 'Active'
}

const deleteUser = ( id: number ) =>
{
  if ( confirm( 'Are you sure you want to delete this user?' ) )
  {
    users.value = users.value.filter( u => u.id !== id )
  }
}
</script>

<template>
  <!-- <div class="p-6 max-w-7xl mx-auto space-y-6 animate-fade-in"> -->
  <!-- Header -->
  <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6">
    <div>
      <h1 class="text-3xl font-extrabold text-slate-800 tracking-tight">User Management</h1>
      <p class="text-slate-500 mt-1">Manage administrators, supplier accounts, and customers in one unified console.
      </p>
    </div>
    <button @click=" openAddModal "
      class="btn btn-primary gap-2 shadow-lg hover:shadow-primary/20 transition-all duration-200">
      <Plus class="w-5 h-5" />
      Add New User
    </button>
  </div>

  <!-- Stats Grid -->
  <div class="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">
    <!-- Total Users -->
    <div
      class="card bg-white border border-slate-100 shadow-sm p-6 flex flex-row items-center gap-5 hover:border-slate-200 transition-all">
      <div class="p-4 bg-primary/10 text-primary rounded-2xl">
        <Users class="w-8 h-8" />
      </div>
      <div>
        <p class="text-sm font-semibold text-slate-400 uppercase tracking-wider">Total Users</p>
        <h3 class="text-3xl font-bold text-slate-800 mt-1">{{ totalUsersCount }}</h3>
      </div>
    </div>

    <!-- Active Users -->
    <div
      class="card bg-white border border-slate-100 shadow-sm p-6 flex flex-row items-center gap-5 hover:border-slate-200 transition-all">
      <div class="p-4 bg-emerald-50 text-emerald-600 rounded-2xl">
        <UserCheck class="w-8 h-8" />
      </div>
      <div>
        <p class="text-sm font-semibold text-slate-400 uppercase tracking-wider">Active Accounts</p>
        <h3 class="text-3xl font-bold text-slate-800 mt-1">{{ activeUsersCount }}</h3>
      </div>
    </div>

    <!-- Inactive Users -->
    <div
      class="card bg-white border border-slate-100 shadow-sm p-6 flex flex-row items-center gap-5 hover:border-slate-200 transition-all">
      <div class="p-4 bg-amber-50 text-amber-600 rounded-2xl">
        <UserMinus class="w-8 h-8" />
      </div>
      <div>
        <p class="text-sm font-semibold text-slate-400 uppercase tracking-wider">Suspended/Inactive</p>
        <h3 class="text-3xl font-bold text-slate-800 mt-1">{{ inactiveUsersCount }}</h3>
      </div>
    </div>
  </div>

  <!-- Filter Bar -->
  <div class="card bg-white border border-slate-100 shadow-sm p-6 flex flex-col md:flex-row md:items-center gap-4">
    <!-- Search Input -->
    <div class="relative flex-1">
      <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
        <Search class="w-5 h-5" />
      </span>
      <input aria-label="Search Users" v-model=" searchQuery " type="text" placeholder="Search by name, username, or email..."
        class="input input-bordered w-full pl-10 focus:ring-2 focus:ring-primary focus:border-transparent" />
    </div>

    <!-- Filter options -->
    <div class="flex flex-wrap items-center gap-3">
      <!-- Role Filter -->
      <div class="flex items-center gap-2">
        <Filter class="w-4 h-4 text-slate-400" />
        <span class="text-sm font-medium text-slate-500">Role:</span>
        <select v-model=" selectedRole " class="select select-bordered select-sm">
          <option value="All">All Roles</option>
          <option value="Admin">Admin</option>
          <option value="Supplier">Supplier</option>
          <option value="Customer">Customer</option>
        </select>
      </div>

      <!-- Status Filter -->
      <div class="flex items-center gap-2">
        <span class="text-sm font-medium text-slate-500">Status:</span>
        <select v-model=" selectedStatus " class="select select-bordered select-sm">
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>
    </div>
  </div>

  <!-- Users Table Card -->
  <div class="card bg-white border border-slate-100 shadow-sm overflow-hidden p-6">
    <div class="overflow-x-auto">
      <table class="table table-zebra w-full">
        <thead>
          <tr class="bg-slate-50/75 border-b border-slate-100">
            <th class="font-bold text-slate-600">User</th>
            <th class="font-bold text-slate-600">Role</th>
            <th class="font-bold text-slate-600">Status</th>
            <th class="font-bold text-slate-600">Joined Date</th>
            <th class="font-bold text-slate-600 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for=" user in filteredUsers " :key=" user.id " class="hover:bg-slate-50/50 transition-colors">
            <td>
              <div class="flex items-center gap-3">
                <div class="avatar">
                  <div class="mask mask-squircle w-11 h-11 bg-slate-100">
                    <img fetchpriority="high" :src=" user.avatar " :alt=" user.name " />
                  </div>
                </div>
                <div>
                  <div class="font-bold text-slate-800">{{ user.name }}</div>
                  <div class="text-xs text-slate-400">{{ user.username }}</div>
                </div>
              </div>
            </td>
            <td>
              <div class="flex items-center gap-1.5">
                <Shield v-if=" user.role === 'Admin' " class="w-4 h-4 text-primary" />
                <Mail v-else-if=" user.role === 'Supplier' " class="w-4 h-4 text-info" />
                <Users v-else class="w-4 h-4 text-slate-400" />
                <span class="font-semibold text-slate-700 text-sm">{{ user.role }}</span>
              </div>
            </td>
            <td>
              <span class="badge font-bold px-2.5 py-1 text-xs"
                :class=" user.status === 'Active' ? 'badge-success text-white' : 'badge-ghost text-slate-400' ">
                {{ user.status }}
              </span>
            </td>
            <td class="text-slate-500 text-sm">{{ user.createdAt }}</td>
            <td>
              <div class="flex items-center justify-end gap-2">
                <!-- Toggle Status Button -->
                <button @click="toggleUserStatus( user )"
                  class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-slate-600"
                  :title=" user.status === 'Active' ? 'Deactivate' : 'Activate' ">
                  <ToggleRight v-if=" user.status === 'Active' " class="w-5 h-5 text-emerald-500" />
                  <ToggleLeft v-else class="w-5 h-5" />
                </button>

                <!-- Edit Button -->
                <button @click="openEditModal( user )"
                  class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-slate-600" title="Edit User">
                  <Edit class="w-4 h-4" />
                </button>

                <!-- Delete Button -->
                <button @click="deleteUser( user.id )"
                  class="btn btn-ghost btn-circle btn-sm text-slate-400 hover:text-error" title="Delete User">
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>

          <!-- Empty State -->
          <tr v-if=" filteredUsers.length === 0 ">
            <td colspan="5" class="text-center py-10">
              <div class="flex flex-col items-center justify-center space-y-2">
                <div class="p-3 bg-slate-50 rounded-full text-slate-400">
                  <Users class="w-8 h-8" />
                </div>
                <p class="font-bold text-slate-600">No users found</p>
                <p class="text-slate-400 text-sm">Try clearing your search query or filters.</p>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <!-- Modal Form (Create / Edit) -->
  <div v-if=" isModalOpen " class="modal modal-open">
    <div class="modal-box max-w-md bg-white p-6 rounded-2xl relative shadow-2xl">
      <button @click="isModalOpen = false"
        class="btn btn-sm btn-circle btn-ghost absolute right-4 top-4 text-slate-400 hover:text-slate-600">
        <X class="w-5 h-5" />
      </button>

      <h3 class="font-extrabold text-xl text-slate-800 mb-5">
        {{ isEditMode ? 'Edit User Profile' : 'Add New User' }}
      </h3>

      <form @submit.prevent=" saveUser " class="space-y-4">
        <!-- Full Name -->
        <div class="form-control">
          <label class="label"><span class="label-text font-bold text-slate-600">Full Name</span></label>
          <input v-model=" formName " type="text" placeholder="e.g. John Doe"
            class="input input-bordered w-full focus:ring-2 focus:ring-primary focus:border-transparent" required />
        </div>

        <!-- Username -->
        <div class="form-control">
          <label class="label"><span class="label-text font-bold text-slate-600">Username</span></label>
          <input aria-label="Username" v-model=" formUsername " type="text" placeholder="e.g. @johndoe"
            class="input input-bordered w-full focus:ring-2 focus:ring-primary focus:border-transparent" required />
        </div>

        <!-- Email -->
        <div class="form-control">
          <label class="label"><span class="label-text font-bold text-slate-600">Email Address</span></label>
          <input aria-label="Email Address" v-model=" formEmail " type="email" placeholder="e.g. john@example.com"
            class="input input-bordered w-full focus:ring-2 focus:ring-primary focus:border-transparent" required />
        </div>

        <!-- Role -->
        <div class="form-control">
          <label class="label"><span class="label-text font-bold text-slate-600">Assign Role</span></label>
          <select v-model=" formRole " class="select select-bordered w-full">
            <option value="Admin">Admin</option>
            <option value="Supplier">Supplier</option>
            <option value="Customer">Customer</option>
          </select>
        </div>

        <!-- Status -->
        <div class="form-control">
          <label class="label"><span class="label-text font-bold text-slate-600">Status</span></label>
          <select v-model=" formStatus " class="select select-bordered w-full">
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <!-- Actions -->
        <div class="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
          <button aria-label="Cancel" type="button" @click="isModalOpen = false" class="btn btn-ghost">
            Cancel
          </button>
          <button aria-label="Save User" type="submit" class="btn btn-primary shadow-lg hover:shadow-primary/20">
            {{ isEditMode ? 'Update Profile' : 'Create Account' }}
          </button>
        </div>
      </form>
    </div>
  </div>
  <!-- </div> -->
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}
</style>
