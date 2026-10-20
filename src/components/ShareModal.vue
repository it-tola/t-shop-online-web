<script setup lang="ts">
import { ref, computed } from 'vue'
import { IonModal, IonIcon, IonToast } from '@ionic/vue'
import {
  searchOutline, closeOutline, repeatOutline, linkOutline, chatbubbleEllipses,
  paperPlane, logoFacebook, logoWhatsapp, chatbubble, mail, ellipsisHorizontal,
  flagOutline, heartDislikeOutline, addCircleOutline, albumsOutline,
  logoTwitter, logoLinkedin, logoReddit, logoPinterest, logoSnapchat,
  qrCodeOutline, downloadOutline, checkmarkCircle,
} from 'ionicons/icons'
import { Share } from '@capacitor/share'

const props = defineProps<{
  open: boolean
  title: string
  url: string
  description?: string
}>()

const emit = defineEmits<{ (e: 'close'): void }>()

const toast = ref(false)
const toastMessage = ref('Link copied')
const searchQuery = ref('')
const isSearching = ref(false)
const showQrModal = ref(false)
const sentPeople = ref<Set<string>>(new Set())

const enc = encodeURIComponent

function showToast(msg: string) {
  toastMessage.value = msg
  toast.value = true
}

// Row 1: Direct contacts
const people = [
  { name: 'C_Dare', handle: '@cdare', color: '#16a34a' },
  { name: 'Roburs Pit', handle: '@roburs', color: '#d97706' },
  { name: 'Narith', handle: '@narith_k', color: '#2563eb' },
  { name: 'Saing', handle: '@saing_dev', color: '#0891b2' },
  { name: 'Seyha', handle: '@seyha_official', color: '#db2777' },
  { name: 'Li Net', handle: '@linet_22', color: '#7c3aed' },
  { name: 'Sophea', handle: '@sophea_99', color: '#ea580c' },
  { name: 'Vannak', handle: '@vannak_v', color: '#059669' },
]

const filteredPeople = computed(() => {
  if (!searchQuery.value.trim()) return people
  const q = searchQuery.value.toLowerCase()
  return people.filter(p => p.name.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q))
})

function toggleSendPerson(person: { name: string }) {
  if (sentPeople.value.has(person.name)) {
    sentPeople.value.delete(person.name)
    showToast(`Unsent to ${person.name}`)
  } else {
    sentPeople.value.add(person.name)
    showToast(`Sent to ${person.name}!`)
  }
}

function openUrl(link: string) {
  window.open(link, '_blank', 'noopener,noreferrer')
}

// Universal share helper for Messenger
function openMessenger() {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  if (isMobile) {
    window.location.href = `fb-messenger://share/?link=${enc(props.url)}`
    setTimeout(() => {
      openUrl(`https://www.facebook.com/dialog/send?link=${enc(props.url)}&app_id=291494419107518&redirect_uri=${enc(props.url)}`)
    }, 1000)
  } else {
    openUrl(`https://www.facebook.com/dialog/send?link=${enc(props.url)}&app_id=291494419107518&redirect_uri=${enc(props.url)}`)
  }
}

// Row 2: Comprehensive list of share targets
const apps = [
  {
    name: 'Copy link',
    icon: linkOutline,
    bg: '#3b82f6',
    color: '#fff',
    action: copyLink,
  },
  {
    name: 'Telegram',
    icon: paperPlane,
    bg: '#229ed9',
    color: '#fff',
    action: () => openUrl(`https://t.me/share/url?url=${enc(props.url)}&text=${enc(props.title)}`),
  },
  {
    name: 'Facebook',
    icon: logoFacebook,
    bg: '#1877f2',
    color: '#fff',
    action: () => openUrl(`https://www.facebook.com/sharer/sharer.php?u=${enc(props.url)}&quote=${enc(props.title)}`),
  },
  {
    name: 'WhatsApp',
    icon: logoWhatsapp,
    bg: '#25d366',
    color: '#fff',
    action: () => openUrl(`https://api.whatsapp.com/send?text=${enc(`${props.title} ${props.url}`)}`),
  },
  {
    name: 'Messenger',
    icon: chatbubbleEllipses,
    bg: '#fff',
    color: '#0084ff',
    border: true,
    action: openMessenger,
  },
  {
    name: 'X (Twitter)',
    icon: logoTwitter,
    bg: '#000000',
    color: '#fff',
    action: () => openUrl(`https://twitter.com/intent/tweet?url=${enc(props.url)}&text=${enc(props.title)}`),
  },
  {
    name: 'LinkedIn',
    icon: logoLinkedin,
    bg: '#0a66c2',
    color: '#fff',
    action: () => openUrl(`https://www.linkedin.com/sharing/share-offsite/?url=${enc(props.url)}`),
  },
  {
    name: 'Reddit',
    icon: logoReddit,
    bg: '#ff4500',
    color: '#fff',
    action: () => openUrl(`https://reddit.com/submit?url=${enc(props.url)}&title=${enc(props.title)}`),
  },
  {
    name: 'Pinterest',
    icon: logoPinterest,
    bg: '#bd081c',
    color: '#fff',
    action: () => openUrl(`https://pinterest.com/pin/create/button/?url=${enc(props.url)}&description=${enc(props.title)}`),
  },
  {
    name: 'Snapchat',
    icon: logoSnapchat,
    bg: '#fffc00',
    color: '#000',
    action: () => openUrl(`https://www.snapchat.com/scan?attachmentUrl=${enc(props.url)}`),
  },
  {
    name: 'SMS',
    icon: chatbubble,
    bg: '#34c759',
    color: '#fff',
    action: () => openUrl(`sms:?body=${enc(`${props.title} ${props.url}`)}`),
  },
  {
    name: 'Email',
    icon: mail,
    bg: '#ea4335',
    color: '#fff',
    action: () => openUrl(`mailto:?subject=${enc(props.title)}&body=${enc(`${props.title}\n\n${props.url}`)}`),
  },
  {
    name: 'More',
    icon: ellipsisHorizontal,
    bg: '#e5e7eb',
    color: '#111',
    action: nativeShare,
  },
]

// Row 3: Standard TikTok Action items
const actions = [
  {
    name: 'Repost',
    icon: repeatOutline,
    bg: '#facc15',
    color: '#fff',
    action: () => showToast('Reposted product!'),
  },
  {
    name: 'Save',
    icon: downloadOutline,
    action: () => showToast('Product saved to your wishlist!'),
  },
  {
    name: 'QR code',
    icon: qrCodeOutline,
    action: () => { showQrModal.value = true },
  },
  {
    name: 'Add to Story',
    icon: addCircleOutline,
    action: () => showToast('Added to your story!'),
  },
  {
    name: 'Catalog',
    icon: albumsOutline,
    action: () => showToast('Saved to catalog collection!'),
  },
  {
    name: 'Not interested',
    icon: heartDislikeOutline,
    action: () => {
      showToast("We'll show fewer products like this")
      emit('close')
    },
  },
  {
    name: 'Report',
    icon: flagOutline,
    action: () => {
      showToast('Thank you for reporting.')
      emit('close')
    },
  },
]

async function copyLink() {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(props.url)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = props.url
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    showToast('Link copied to clipboard')
  } catch (err) {
    showToast('Failed to copy link')
  }
}

async function nativeShare() {
  const shareData = {
    title: props.title,
    text: props.description || props.title,
    url: props.url,
  }

  // Capacitor native app share (on Android/iOS device)
  try {
    await Share.share({
      title: props.title,
      text: props.description || props.title,
      url: props.url,
      dialogTitle: 'Share to...',
    })
    return
  } catch (err: any) {
    if (err.name === 'AbortError') return
  }

  // Web Share API fallback (shows native OS share menu on mobile browsers & Safari)
  if (navigator.share) {
    try {
      await navigator.share(shareData)
      return
    } catch (err: any) {
      if (err.name === 'AbortError') return
    }
  }
}

function handleSearchToggle() {
  isSearching.value = !isSearching.value
  if (!isSearching.value) {
    searchQuery.value = ''
  }
}
</script>

<template>
  <ion-modal
    :is-open="open"
    :initial-breakpoint="0.65"
    :breakpoints="[0, 0.65, 0.95]"
    handle-behavior="cycle"
    class="share-modal"
    @did-dismiss="emit('close')"
  >
    <div class="sheet">
      <!-- Sheet Header -->
      <div class="head">
        <button class="header-btn" type="button" @click="handleSearchToggle">
          <ion-icon :icon="searchOutline" class="h-icon" />
        </button>

        <div v-if="!isSearching" class="head-title">
          <strong>Send to</strong>
        </div>
        <div v-else class="search-box">
          <input
            v-model="searchQuery"
            placeholder="Search friends..."
            autofocus
            class="search-input"
          />
        </div>

        <button class="header-btn" type="button" @click="emit('close')">
          <ion-icon :icon="closeOutline" class="h-icon" />
        </button>
      </div>

      <!-- Row 1: Direct Contacts (Send to friends) -->
      <div class="row people">
        <button
          v-for="p in filteredPeople"
          :key="p.name"
          type="button"
          class="item contact-item"
          @click="toggleSendPerson(p)"
        >
          <div class="avatar-wrapper">
            <div class="avatar" :style="{ background: p.color }">
              {{ p.name[0] }}
            </div>
            <div v-if="sentPeople.has(p.name)" class="sent-badge">
              <ion-icon :icon="checkmarkCircle" />
            </div>
          </div>
          <span class="item-name">{{ p.name }}</span>
          <span class="item-status" :class="{ sent: sentPeople.has(p.name) }">
            {{ sentPeople.has(p.name) ? 'Sent' : 'Send' }}
          </span>
        </button>
        <div v-if="filteredPeople.length === 0" class="no-results">
          No friends found
        </div>
      </div>

      <!-- Row 2: Social Media & Messaging Share Platforms -->
      <div class="row-label">Share to</div>
      <div class="row apps">
        <button
          v-for="a in apps"
          :key="a.name"
          type="button"
          class="item app-item"
          @click="a.action()"
        >
          <div
            class="circle"
            :style="{
              background: a.bg,
              color: a.color,
              border: a.border ? '1px solid #e2e8f0' : 'none'
            }"
          >
            <ion-icon :icon="a.icon" />
          </div>
          <span class="item-name">{{ a.name }}</span>
        </button>
      </div>

      <!-- Row 3: Action Items -->
      <div class="row-label">Actions</div>
      <div class="row actions">
        <button
          v-for="a in actions"
          :key="a.name"
          type="button"
          class="item action-item"
          @click="a.action()"
        >
          <div class="circle gray" :style="a.bg ? { background: a.bg, color: a.color } : {}">
            <ion-icon :icon="a.icon" />
          </div>
          <span class="item-name">{{ a.name }}</span>
        </button>
      </div>
    </div>
  </ion-modal>

  <!-- QR Code Modal Dialog -->
  <ion-modal :is-open="showQrModal" class="qr-modal" @did-dismiss="showQrModal = false">
    <div class="qr-content">
      <div class="qr-header">
        <h3>Share via QR Code</h3>
        <ion-icon :icon="closeOutline" class="close-icon" @click="showQrModal = false" />
      </div>
      <p class="qr-subtitle">Scan this QR code with a camera to view this product</p>
      <div class="qr-image-wrapper">
        <img
          :src="`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${enc(props.url)}`"
          alt="QR Code"
          class="qr-image"
        />
      </div>
      <p class="qr-url-text">{{ props.url }}</p>
      <button type="button" class="qr-copy-btn" @click="copyLink(); showQrModal = false">
        Copy Link
      </button>
    </div>
  </ion-modal>

  <!-- Dynamic Notification Toast -->
  <ion-toast
    :is-open="toast"
    :message="toastMessage"
    :duration="1800"
    position="top"
    @did-dismiss="toast = false"
  />
</template>

<style scoped>
.share-modal {
  --border-radius: 20px 20px 0 0;
  --max-height: 85vh;
}

.sheet {
  padding: 8px 0 28px;
  background: #ffffff;
  color: #111827;
  height: 100%;
  overflow-y: auto;
  user-select: none;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px 12px;
  border-bottom: 1px solid #f1f5f9;
}

.header-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #334155;
}

.header-btn:active {
  background: #f1f5f9;
}

.head-title {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}

.search-box {
  flex: 1;
  margin: 0 12px;
}

.search-input {
  width: 100%;
  padding: 6px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 18px;
  background: #f8fafc;
  font-size: 14px;
  outline: none;
}

.search-input:focus {
  border-color: #3b82f6;
  background: #fff;
}

.h-icon {
  font-size: 22px;
}

.row-label {
  padding: 10px 16px 2px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #94a3b8;
}

.row {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding: 10px 16px 14px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.row::-webkit-scrollbar {
  display: none;
}

.people {
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 14px;
}

.item {
  flex: 0 0 auto;
  width: 66px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  background: transparent;
  border: 0;
  color: inherit;
  font-size: 11px;
  text-align: center;
  cursor: pointer;
  padding: 0;
  transition: transform 0.15s ease;
}

.item:active {
  transform: scale(0.94);
}

.avatar-wrapper {
  position: relative;
  width: 52px;
  height: 52px;
}

.avatar {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 600;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.sent-badge {
  position: absolute;
  bottom: -2px;
  right: -2px;
  color: #2563eb;
  background: #fff;
  border-radius: 50%;
  font-size: 18px;
  display: flex;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

.item-name {
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 66px;
  line-height: 1.2;
}

.item-status {
  font-size: 10px;
  padding: 2px 8px;
  background: #f1f5f9;
  color: #64748b;
  border-radius: 10px;
  font-weight: 600;
}

.item-status.sent {
  background: #dbeafe;
  color: #1d4ed8;
}

.no-results {
  font-size: 13px;
  color: #94a3b8;
  padding: 16px 8px;
}

.circle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}

.circle.gray {
  background: #f1f5f9;
  color: #334155;
}

/* QR Code Dialog styles */
.qr-modal {
  --width: 90%;
  --max-width: 340px;
  --height: auto;
  --border-radius: 16px;
  align-items: center;
  justify-content: center;
}

.qr-content {
  padding: 20px;
  background: #fff;
  text-align: center;
  color: #0f172a;
  border-radius: 16px;
}

.qr-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.qr-header h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.close-icon {
  font-size: 24px;
  cursor: pointer;
  color: #64748b;
}

.qr-subtitle {
  font-size: 12px;
  color: #64748b;
  margin-top: 0;
  margin-bottom: 16px;
}

.qr-image-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 12px;
}

.qr-image {
  width: 200px;
  height: 200px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.qr-url-text {
  font-size: 12px;
  color: #3b82f6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin: 8px 0 16px;
  background: #f8fafc;
  padding: 6px 10px;
  border-radius: 6px;
}

.qr-copy-btn {
  width: 100%;
  padding: 10px;
  background: #fe2c55;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
}

.qr-copy-btn:active {
  opacity: 0.9;
}
</style>

