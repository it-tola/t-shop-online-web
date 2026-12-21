import { ref } from 'vue'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { soundService } from '../utils/soundService'

const ORDER_CHANNEL_ID = 'order_status_channel'
const CHAT_CHANNEL_ID = 'chat_messages_channel'
const isNative = Capacitor.isNativePlatform()

const permission = ref<'prompt' | 'prompt-with-rationale' | 'granted' | 'denied'>('prompt')
let initialised = false
let nextId = Math.floor(Date.now() / 1000) % 1000000

export interface NotifyOrderOptions {
  title: string
  body: string
  orderId?: string
  seconds?: number
}

export interface NotifyChatOptions {
  title: string
  body: string
  conversationId?: string
  senderId?: string
  messageId?: string
  seconds?: number
}

export function useNotifications() {
  async function init() {
    if (initialised) return
    initialised = true

    if (isNative) {
      try {
        await LocalNotifications.createChannel({
          id: ORDER_CHANNEL_ID,
          name: 'Order Updates',
          description: 'High priority alerts for order status changes',
          importance: 5,
          visibility: 1,
          vibration: true,
          lights: true,
          lightColor: '#0F7B5F',
        })

        await LocalNotifications.createChannel({
          id: CHAT_CHANNEL_ID,
          name: 'Chat & Support',
          description: 'High priority alerts for customer support and chat messages',
          importance: 5,
          visibility: 1,
          vibration: true,
          lights: true,
          lightColor: '#0F7B5F',
        })

        const perm = await LocalNotifications.checkPermissions()
        permission.value = perm.display

        if (perm.display !== 'granted') {
          const req = await LocalNotifications.requestPermissions()
          permission.value = req.display
        }

        // Navigate when user taps the notification banner
        LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
          const extra = action.notification.extra
          if (extra?.type === 'chat') {
            import('../router/app.route').then(({ default: router }) => {
              router.push('/chart').catch(() => {})
            })
          } else if (extra?.type === 'order' || extra?.orderId) {
            import('../router/app.route').then(({ default: router }) => {
              router.push('/orders').catch(() => {})
            })
          }
        }).catch(() => {})
      } catch (err) {
        console.warn('LocalNotifications init error:', err)
      }
    } else if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {})
      }
    }
  }

  async function notifyOrderStatus({ title, body, orderId, seconds = 0 }: NotifyOrderOptions) {
    // 1. Always play the sound alert
    soundService.playNotification()

    // 2. Native mobile notification (banner / lock screen)
    if (isNative) {
      try {
        const id = nextId++
        const notification: any = {
          id,
          title,
          body,
          channelId: ORDER_CHANNEL_ID,
          extra: { orderId, type: 'order' }
        }

        if (seconds > 0) {
          notification.schedule = {
            at: new Date(Date.now() + seconds * 1000),
            allowWhileIdle: true
          }
        }

        await LocalNotifications.schedule({ notifications: [notification] })
      } catch (e) {
        console.warn('Failed to schedule local order notification:', e)
      }
      return
    }

    // 3. Web browser notification fallback (if permitted)
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/tola-store.webp'
        })
      } catch (e) {
        console.debug('Web notification error:', e)
      }
    }
  }

  async function notifyChatMessage({ title, body, conversationId, senderId, messageId, seconds = 0 }: NotifyChatOptions) {
    // 1. Always play the sound alert
    soundService.playNotification()

    // 2. Native mobile notification (banner / lock screen)
    if (isNative) {
      try {
        const id = nextId++
        const notification: any = {
          id,
          title,
          body,
          channelId: CHAT_CHANNEL_ID,
          extra: { conversationId, senderId, messageId, type: 'chat' }
        }

        if (seconds > 0) {
          notification.schedule = {
            at: new Date(Date.now() + seconds * 1000),
            allowWhileIdle: true
          }
        }

        await LocalNotifications.schedule({ notifications: [notification] })
      } catch (e) {
        console.warn('Failed to schedule local chat notification:', e)
      }
      return
    }

    // 3. Web browser notification fallback (if permitted)
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/tola-store.webp'
        })
      } catch (e) {
        console.debug('Web notification error:', e)
      }
    }
  }

  return {
    isNative,
    permission,
    init,
    notifyOrderStatus,
    notifyChatMessage,
  }
}

