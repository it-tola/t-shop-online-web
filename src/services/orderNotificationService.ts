import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { env } from "../environments/environment";
import { useAuthStore } from "../stores/auth.store";
import { useNotifications } from "../composables/useNotifications";
import { useChatStore } from "../stores/chat.store";
import type { SupportMessageResponse } from "../types/chat";
import {
  getMyConversation,
  getMessages,
  getOpenQueue,
  getMyTickets,
} from "./ChatService";
import type { OrderStatusNotificationPayload } from "../types/notification";

class OrderNotificationService {
  private client: Client | null = null;
  private connected = false;
  private currentUserId: string | null = null;
  private supportSubscriptions: Array<{ unsubscribe: () => void }> = [];
  private supportFrameHandler: ((frame: any) => void) | null = null;
  private supportSubscriptionKey: string | null = null;
  private onOrderUpdatedCallbacks: ((
    data: OrderStatusNotificationPayload,
  ) => void)[] = [];
  private onChatMessageCallbacks: ((data: SupportMessageResponse) => void)[] =
    [];

  public onOrderUpdated(cb: (data: OrderStatusNotificationPayload) => void) {
    this.onOrderUpdatedCallbacks.push(cb);
    return () => {
      this.onOrderUpdatedCallbacks = this.onOrderUpdatedCallbacks.filter(
        (c) => c !== cb,
      );
    };
  }

  public onChatMessage(cb: (data: SupportMessageResponse) => void) {
    this.onChatMessageCallbacks.push(cb);
    return () => {
      this.onChatMessageCallbacks = this.onChatMessageCallbacks.filter(
        (c) => c !== cb,
      );
    };
  }

  public init() {
    const authStore = useAuthStore();
    const { init: initNotifications } = useNotifications();
    initNotifications();

    if (!authStore.authReady) {
      authStore.initAuth();
    }

    if (authStore.user?.id && authStore.isAuthenticated) {
      this.connect(authStore.user.id);
    }

    // Subscribe to Pinia auth state changes so connection is established as soon as user logs in
    authStore.$subscribe((_mutation, state) => {
      if (state.user?.id && state.isAuthenticated) {
        if (this.currentUserId !== state.user.id) this.connect(state.user.id);
        else this.syncSupportChatSubscriptions();
      } else if (!state.isAuthenticated) {
        this.disconnect();
      }
    });

    // Listen for phone wake-up, app resume, or regaining internet
    if (typeof window !== "undefined") {
      window.addEventListener("online", () => {
        if (this.currentUserId) {
          // console.log('[NotificationService] Network back online, checking status & messages...')
          this.checkOrderStatuses(this.currentUserId);
          this.checkChatMessages(this.currentUserId);
        }
      });

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && this.currentUserId) {
          // console.log('[NotificationService] App brought to foreground, checking status & messages...')
          this.checkOrderStatuses(this.currentUserId);
          this.checkChatMessages(this.currentUserId);
        }
      });
    }

    // Capacitor App resume listener for Android / iOS
    import("@capacitor/app")
      .then(({ App }) => {
        App.addListener("appStateChange", (state) => {
          if (state.isActive && this.currentUserId) {
            // console.log('[NotificationService] Capacitor app resumed, checking status & messages...')
            this.checkOrderStatuses(this.currentUserId);
            this.checkChatMessages(this.currentUserId);
          }
        }).catch(() => {});
      })
      .catch(() => {});
  }

  public connect(userId: string, token?: string | null) {
    if (!userId) return;
    if (this.currentUserId === userId && (this.connected || this.client))
      return;

    this.disconnect();
    this.currentUserId = userId;

    // Start background status and message polling
    this.startPolling(userId);

    const { notifyOrderStatus, notifyChatMessage } = useNotifications();
    const authStore = useAuthStore();
    const isAdmin = authStore.isAdmin;

    this.client = new Client({
      webSocketFactory: () => {
        // SockJS strictly requires 'http:' or 'https:', never 'ws:' or 'wss:'
        const targetUrl = env.wsUrl
          .replace(/^ws:\/\//i, "http://")
          .replace(/^wss:\/\//i, "https://");
        return new SockJS(targetUrl);
      },
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 5000,
      debug: (str) => {
        console.log("[Notification STOMP]", str);
      },
    });

    this.client.onStompError = async (frame) => {
      console.error(
        "[Notification STOMP Error]",
        frame.headers["message"],
        frame.body,
      );
      if (authStore.user?.role === "ROLE_ADMIN") {
        await authStore.fetchCurrentUser();
        this.syncSupportChatSubscriptions();
      }
    };

    this.client.onWebSocketError = (event) => {
      console.error("[Notification WebSocket Error]", event);
    };

    this.client.onConnect = () => {
      this.connected = true;
      console.log(
        `[NotificationService] Connected! User: ${userId}, IsAdmin: ${isAdmin}`,
      );

      const handleIncomingFrame = (frame: any) => {
        try {
          // console.log('[NotificationService] Received frame body:', frame.body)
          const payload =
            typeof frame.body === "string"
              ? JSON.parse(frame.body)
              : frame.body;
          if (!payload) return;

          // 1. Check if payload is a Chat Message
          const isChatMessage = Boolean(
            payload.messageId ||
            (payload.message && (payload.senderId || payload.conversationId)),
          );

          if (isChatMessage) {
            const chatMsg: SupportMessageResponse = {
              messageId: payload.messageId || String(Date.now()),
              conversationId: payload.conversationId || "",
              senderId: payload.senderId || "",
              senderName:
                payload.senderName ||
                (payload.senderIsAdmin ? "Support" : "Customer"),
              senderIsAdmin: Boolean(payload.senderIsAdmin),
              message: payload.message || "",
              createdAt: payload.createdAt || new Date().toISOString(),
              isRead: Boolean(payload.isRead),
            };

            // Only notify if recipient (never alert the sender themselves)
            if (chatMsg.senderId !== userId) {
              const senderDisplayName =
                chatMsg.senderName ||
                (chatMsg.senderIsAdmin ? "Support" : "Customer");
              const title = `Message from ${senderDisplayName}`;
              const body = chatMsg.message;

              notifyChatMessage({
                title,
                body,
                conversationId: chatMsg.conversationId,
                senderId: chatMsg.senderId,
                messageId: chatMsg.messageId,
              });
            }

            // Update Pinia chat store in real time
            const chatStore = useChatStore();
            chatStore.receiveMessage(chatMsg, userId);

            // Mark as known to prevent duplicate offline polling alert
            if (chatMsg.messageId) {
              this.knownChatMessageIds.add(chatMsg.messageId);
              this.saveKnownChatMessages(userId);
            }

            // Dispatch to registered UI listeners
            this.onChatMessageCallbacks.forEach((cb) => cb(chatMsg));
            return;
          }

          // 2. Check if payload is an order status update or OrderResponse
          const status =
            payload.status ||
            payload.orderStatus ||
            (payload.data && (payload.data.status || payload.data.orderStatus));
          const orderId =
            payload.orderId ||
            payload.id ||
            (payload.data && (payload.data.orderId || payload.data.id));
          const orderNumber =
            payload.orderNumber || (payload.data && payload.data.orderNumber);
          const productName =
            payload.productName || (payload.data && payload.data.productName);

          if (status) {
            const title = `Order Status: ${status}`;
            const body = productName
              ? `Your order for "${productName}" is now ${status}.`
              : `Your order #${orderNumber || (orderId ? String(orderId).slice(0, 8) : "")} is now ${status}.`;

            // Fire sound and native notification alert
            notifyOrderStatus({
              title,
              body,
              orderId,
            });

            // Dispatch to registered UI listeners
            this.onOrderUpdatedCallbacks.forEach((cb) =>
              cb({
                orderId: orderId || "",
                orderNumber,
                productName,
                status,
                orderStatus: status,
                userId: payload.userId || userId,
              }),
            );
          }
        } catch (err) {
          console.error("[NotificationService] Error processing frame:", err);
        }
      };

      this.supportFrameHandler = handleIncomingFrame;
      this.syncSupportChatSubscriptions();
    };

    this.client.onDisconnect = () => {
      this.connected = false;
      console.log("[NotificationService] Disconnected");
    };

    this.client.activate();
  }

  public notifyUserOrderStatusLocally(payload: OrderStatusNotificationPayload) {
    const { notifyOrderStatus } = useNotifications();
    const title = `Order Status: ${payload.status}`;
    const body = payload.productName
      ? `Your order for "${payload.productName}" is now ${payload.status}.`
      : `Your order #${payload.orderNumber || payload.orderId?.slice(0, 8)} is now ${payload.status}.`;

    notifyOrderStatus({
      title,
      body,
      orderId: payload.orderId,
    });

    this.onOrderUpdatedCallbacks.forEach((cb) => cb(payload));
  }

  private pollingInterval: ReturnType<typeof setInterval> | null = null;
  private knownOrderStatuses: Map<string, string> = new Map();
  private knownChatMessageIds: Set<string> = new Set();

  private loadKnownStatuses(userId: string) {
    try {
      const saved = localStorage.getItem(`order_statuses_${userId}`);
      if (saved) {
        const obj = JSON.parse(saved);
        this.knownOrderStatuses = new Map(Object.entries(obj));
      }
    } catch {}
  }

  private saveKnownStatuses(userId: string) {
    try {
      const obj = Object.fromEntries(this.knownOrderStatuses.entries());
      localStorage.setItem(`order_statuses_${userId}`, JSON.stringify(obj));
    } catch {}
  }

  private loadKnownChatMessages(userId: string) {
    try {
      const saved = localStorage.getItem(`chat_known_msgs_${userId}`);
      if (saved) {
        const arr = JSON.parse(saved);
        if (Array.isArray(arr)) {
          this.knownChatMessageIds = new Set(arr);
        }
      }
    } catch {}
  }

  private saveKnownChatMessages(userId: string) {
    try {
      const arr = Array.from(this.knownChatMessageIds);
      // Keep set bounded to last 200 message IDs
      if (arr.length > 200) {
        this.knownChatMessageIds = new Set(arr.slice(-100));
      }
      localStorage.setItem(
        `chat_known_msgs_${userId}`,
        JSON.stringify(Array.from(this.knownChatMessageIds)),
      );
    } catch {}
  }

  public startPolling(userId: string) {
    this.stopPolling();
    this.loadKnownStatuses(userId);
    this.loadKnownChatMessages(userId);

    // Check immediately (will trigger notification if status/messages changed while app was closed)
    this.checkOrderStatuses(userId, this.knownOrderStatuses.size === 0);
    this.checkChatMessages(userId, this.knownChatMessageIds.size === 0);

    // Poll continuously every 5 seconds for status updates & new chat messages while online
    this.pollingInterval = setInterval(() => {
      this.checkOrderStatuses(userId, false);
      this.checkChatMessages(userId, false);
    }, 5000);
  }

  public stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  private async checkOrderStatuses(userId: string, isInitial: boolean = false) {
    try {
      const { getReportOrderByUserId } = await import("./orderItemService");
      const res = await getReportOrderByUserId(userId);
      const list = res?.data;
      if (!Array.isArray(list)) return;

      const { notifyOrderStatus } = useNotifications();

      list.forEach((order: any) => {
        const id = order.orderId;
        const currentStatus = order.orderStatus;
        if (!id || !currentStatus) return;

        if (this.knownOrderStatuses.has(id)) {
          const prevStatus = this.knownOrderStatuses.get(id);
          // If status changed in database while user was away/offline
          if (prevStatus && prevStatus !== currentStatus && !isInitial) {
            console.log(
              `[NotificationService] Order #${order.orderNumber || id} status changed from ${prevStatus} -> ${currentStatus}`,
            );

            const title = `Order Status: ${currentStatus}`;
            const body = order.productName
              ? `Your order for "${order.productName}" is now ${currentStatus}.`
              : `Your order #${order.orderNumber || String(id).slice(0, 8)} is now ${currentStatus}.`;

            // Trigger sound & notification on user device
            notifyOrderStatus({
              title,
              body,
              orderId: id,
            });

            // Dispatch to registered UI listeners
            this.onOrderUpdatedCallbacks.forEach((cb) =>
              cb({
                orderId: id,
                orderNumber: order.orderNumber,
                productName: order.productName,
                status: currentStatus,
                orderStatus: currentStatus,
                userId,
              }),
            );
          }
        }

        this.knownOrderStatuses.set(id, currentStatus);
      });

      // Persist latest state
      this.saveKnownStatuses(userId);
    } catch (err) {
      // Ignore background poll errors silently
    }
  }

  private async checkChatMessages(userId: string, isInitial: boolean = false) {
    try {
      const authStore = useAuthStore();
      const { notifyChatMessage } = useNotifications();
      const chatStore = useChatStore();

      if (authStore.isAdmin && !authStore.canUseSupportChat) return;

      if (!authStore.isAdmin) {
        // Customer: check personal support conversation
        const convo = await getMyConversation();
        if (convo?.conversationId) {
          const msgs = await getMessages(convo.conversationId);
          if (Array.isArray(msgs) && msgs.length > 0) {
            const lastMsg = msgs[msgs.length - 1];
            const id = lastMsg.messageId || (lastMsg as any).id;
            if (id && lastMsg.senderId !== userId) {
              if (!this.knownChatMessageIds.has(id)) {
                if (!isInitial) {
                  console.log(
                    "[NotificationService] New chat message received while away:",
                    lastMsg,
                  );
                  const title = `Message from ${lastMsg.senderName || "Support"}`;
                  notifyChatMessage({
                    title,
                    body: lastMsg.message,
                    conversationId: convo.conversationId,
                    senderId: lastMsg.senderId,
                    messageId: id,
                  });
                  chatStore.receiveMessage(lastMsg, userId);
                }
                this.knownChatMessageIds.add(id);
                this.saveKnownChatMessages(userId);
              }
            }
          }
        }
      } else {
        // Admin: check open queue & assigned tickets
        const [queue, tickets] = await Promise.all([
          getOpenQueue().catch(() => []),
          getMyTickets().catch(() => []),
        ]);
        const allConvos = [...(tickets || []), ...(queue || [])];

        for (const convo of allConvos) {
          if (convo?.conversationId && convo.lastMessage) {
            const trackingKey = `convo_${convo.conversationId}_${convo.lastMessageAt || convo.lastMessage}`;
            if (!this.knownChatMessageIds.has(trackingKey)) {
              if (!isInitial) {
                const msgs = await getMessages(convo.conversationId).catch(
                  () => [],
                );
                if (Array.isArray(msgs) && msgs.length > 0) {
                  const lastMsg = msgs[msgs.length - 1];
                  const id = lastMsg.messageId || (lastMsg as any).id;
                  if (lastMsg.senderId !== userId) {
                    const title = `Message from ${lastMsg.senderName || convo.requesterName || "Customer"}`;
                    notifyChatMessage({
                      title,
                      body: lastMsg.message,
                      conversationId: convo.conversationId,
                      senderId: lastMsg.senderId,
                      messageId: id,
                    });
                    chatStore.receiveMessage(lastMsg, userId);
                  }
                }
              }
              this.knownChatMessageIds.add(trackingKey);
              this.saveKnownChatMessages(userId);
            }
          }
        }
      }
    } catch (err) {
      // Ignore background poll errors silently
    }
  }

  public disconnect() {
    this.stopPolling();
    this.unsubscribeSupportChat();
    if (this.client) {
      try {
        this.client.deactivate();
      } catch {}
      this.client = null;
    }
    this.connected = false;
    this.currentUserId = null;
    this.supportFrameHandler = null;
    this.supportSubscriptionKey = null;
  }

  private unsubscribeSupportChat() {
    this.supportSubscriptions.forEach((subscription) => {
      try {
        subscription.unsubscribe();
      } catch {}
    });
    this.supportSubscriptions = [];
  }

  public syncSupportChatSubscriptions() {
    if (!this.connected || !this.client || !this.currentUserId) return;

    const authStore = useAuthStore();
    const handler = this.supportFrameHandler;
    if (!handler) return;
    const accessKey = `${this.currentUserId}:${authStore.user?.role || ""}:${authStore.canUseSupportChat}`;
    if (this.supportSubscriptionKey === accessKey) return;
    this.supportSubscriptionKey = accessKey;
    this.unsubscribeSupportChat();
    if (authStore.user?.role === "ROLE_USER") {
      this.supportSubscriptions.push(
        this.client.subscribe(
          `/topic/support/user/${this.currentUserId}`,
          handler,
        ),
      );
      return;
    }

    if (!authStore.canUseSupportChat) {
      useChatStore().clearAdminChat();
      return;
    }

    this.supportSubscriptions.push(
      this.client.subscribe(
        `/topic/support/admin/${this.currentUserId}`,
        handler,
      ),
    );
    this.supportSubscriptions.push(
      this.client.subscribe(`/topic/support/queue`, (frame) => {
        // Queue events can carry the new message itself; process it immediately
        // for the open chat and notification sound before refreshing queue state.
        handler(frame);
        void useChatStore().loadAdminConversations();
      }),
    );
  }
}

export const orderNotificationService = new OrderNotificationService();
