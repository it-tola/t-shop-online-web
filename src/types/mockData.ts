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
