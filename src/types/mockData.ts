import type { Conversation, Message, Seller, Listing } from './types'

export const conversations: Conversation[] = [
  {
    id: 'sarah',
    name: 'Sarah J. Jenkins',
    avatar: 'https://i.pravatar.cc/100?img=47',
    lastMessage: 'The MacBook Pro is still avail…',
    createdAt: '10:42 AM',
    unread: true,
    icon: 'user',
  },
  {
    id: 'david',
    name: 'David Miller',
    avatar: '',
    lastMessage: 'Thanks for the quick payment!',
    createdAt: 'Yesterday',
    unread: false,
    icon: 'user',
  },
  {
    id: 'carmart',
    name: 'Car Mart Official',
    avatar: '',
    lastMessage: 'Your appointment is confirmed.',
    createdAt: '2 days ago',
    unread: false,
    icon: 'car',
  },
]

export const messages: Message[] = [
  {
    id: 'm1',
    sender: 'them',
    text: "Hi! I'm interested in the MacBook Pro you listed. Is it still available for pickup today?",
    timestamp: '10:40 AM',
  },
  {
    id: 'm2',
    sender: 'me',
    text: 'Hello Sarah! Yes, it\u2019s still available. I have all the original packaging and the receipt as well.',
    timestamp: '10:41 AM',
    status: 'sent',
  },
  {
    id: 'm3',
    sender: 'them',
    text: 'Great! Would you be willing to meet at the public library? I can come by at 3:00 PM.',
    timestamp: '10:42 AM',
  },
  {
    id: 'm4',
    sender: 'me',
    text: 'That works perfectly for me. See you then!',
    timestamp: '10:43 AM',
    status: 'read',
  },
]

export const seller: Seller = {
  name: 'Sarah J. Jenkins',
  avatar: 'https://i.pravatar.cc/200?img=47',
  rating: 4.9,
  reviewCount: 124,
  verified: true,
  email: 'sarah.j@trustmail.com',
  phone: '+1 (555) 012-3456',
  location: 'Portland, OR',
  distance: '5.2 mi',
}

export const listing: Listing = {
  title: 'MacBook Pro 14" (2023) M2 Max',
  price: 2499,
  thumbnail:
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=200&q=80',
}


import type { Stat, AuditEntry, PaginationMeta } from '@/types/audit'

export const stats: Stat[] = [
  { icon: 'layers', label: 'Total Events', value: '1,240', iconBg: 'bg-blue-50', iconColor: 'text-blue-500' },
  { icon: 'calendar', label: 'Today', value: '42', iconBg: 'bg-emerald-50', iconColor: 'text-emerald-500' },
  { icon: 'box', label: 'Product Activities', value: '856', iconBg: 'bg-blue-50', iconColor: 'text-blue-500' },
  { icon: 'users', label: 'User Activities', value: '384', iconBg: 'bg-blue-50', iconColor: 'text-blue-500' },
]

export const entries: AuditEntry[] = [
  { id: 1, time: '2026-08-09 01:42', action: 'CREATE', event: 'Product Created', entity: 'Product', entityId: 'PRD-1001', actor: 'admin@example.com' },
  { id: 2, time: '2026-08-09 01:38', action: 'UPDATE', event: 'Price Changed', entity: 'Product', entityId: 'PRD-0982', actor: 'manager@example.com' },
  { id: 3, time: '2026-08-09 01:25', action: 'DELETE', event: 'Product Removed', entity: 'Product', entityId: 'PRD-0951', actor: 'admin@example.com' },
  { id: 4, time: '2026-08-09 01:10', action: 'LOGIN', event: 'User Login', entity: 'User', entityId: 'USR-0042', actor: 'john.doe@example.com' },
  { id: 5, time: '2026-08-09 00:55', action: 'UPDATE', event: 'Stock Updated', entity: 'Inventory', entityId: 'INV-2210', actor: 'system' },
  { id: 6, time: '2026-08-09 00:42', action: 'CREATE', event: 'Order Placed', entity: 'Order', entityId: 'ORD-5501', actor: 'jane.smith@example.com' },
  { id: 7, time: '2026-08-09 00:30', action: 'LOGOUT', event: 'User Logout', entity: 'User', entityId: 'USR-0039', actor: 'alice@example.com' },
  { id: 8, time: '2026-08-09 00:15', action: 'UPDATE', event: 'Profile Edited', entity: 'User', entityId: 'USR-0042', actor: 'john.doe@example.com' },
  { id: 9, time: '2026-08-08 23:58', action: 'CREATE', event: 'Category Added', entity: 'Category', entityId: 'CAT-015', actor: 'admin@example.com' },
  { id: 10, time: '2026-08-08 23:45', action: 'DELETE', event: 'Review Deleted', entity: 'Review', entityId: 'REV-3321', actor: 'moderator@example.com' },
]

import { ref, computed } from 'vue'

export function useAuditLogs(allEntries: AuditEntry[], pageSize: number = 10) {
  const search = ref('')
  const currentPage = ref(1)

  const filteredEntries = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return allEntries
    return allEntries.filter(
      (e) =>
        e.event.toLowerCase().includes(q) ||
        e.entityId.toLowerCase().includes(q) ||
        e.actor.toLowerCase().includes(q) ||
        e.action.toLowerCase().includes(q) ||
        e.entity.toLowerCase().includes(q)
    )
  })

  const totalPages = computed(() => Math.max(1, Math.ceil(filteredEntries.value.length / pageSize)))

  const paginatedEntries = computed(() => {
    const start = (currentPage.value - 1) * pageSize
    return filteredEntries.value.slice(start, start + pageSize)
  })

  const paginationMeta = computed<PaginationMeta>(() => ({
    currentPage: currentPage.value,
    pageSize,
    totalItems: filteredEntries.value.length,
    totalPages: totalPages.value,
  }))

  const showingFrom = computed(() => {
    if (filteredEntries.value.length === 0) return 0
    return (currentPage.value - 1) * pageSize + 1
  })

  const showingTo = computed(() =>
    Math.min(currentPage.value * pageSize, filteredEntries.value.length)
  )

  function goToPage(page: number) {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page
    }
  }

  function goToPrev() {
    goToPage(currentPage.value - 1)
  }

  function goToNext() {
    goToPage(currentPage.value + 1)
  }

  function resetPage() {
    currentPage.value = 1
  }

  return {
    search,
    currentPage,
    filteredEntries,
    paginatedEntries,
    totalPages,
    paginationMeta,
    showingFrom,
    showingTo,
    goToPage,
    goToPrev,
    goToNext,
    resetPage,
  }
}