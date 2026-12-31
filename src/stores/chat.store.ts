import { defineStore } from "pinia";
import type {
  SendSupportMessageRequest,
  SupportConversationResponse,
  SupportMessageResponse,
} from "../types/chat";
import {
  sendUserMessage,
  sendAdminReply,
  getMyConversation,
  getMessages,
  getOpenQueue,
  getMyTickets,
} from "../services/ChatService";

import { soundService } from "../utils/soundService";
import { useAuthStore } from "./auth.store";

export const useChatStore = defineStore("chat", {
  state: () => ({
    conversation: null as SupportConversationResponse | null,
    messages: [] as SupportMessageResponse[],
    adminConversations: [] as SupportConversationResponse[],
    loading: false,
    error: null as string | null,
  }),
  actions: {
    async loadMyConversation() {
      try {
        this.loading = true;
        this.error = null;
        const convo = await getMyConversation();
        this.conversation = convo;

        if (this.conversation?.conversationId) {
          const msgs = await getMessages(this.conversation.conversationId);
          this.messages = msgs || [];
        } else {
          this.messages = [];
        }
      } catch (err) {
        console.error("loadMyConversation failed", err);
        this.error = "Failed to load conversation";
      } finally {
        this.loading = false;
      }
    },

    async loadAdminConversations() {
      if (!useAuthStore().canUseSupportChat) return;
      try {
        this.loading = true;
        this.error = null;
        const [queue, tickets] = await Promise.all([
          getOpenQueue(),
          getMyTickets(),
        ]);
        this.adminConversations = [...(tickets || []), ...(queue || [])];
      } catch (err: any) {
        console.error("loadAdminConversations failed", err);
        if (err?.status === 403 || !useAuthStore().canUseSupportChat) {
          this.clearAdminChat();
        }
        this.error = "Failed to load admin support tickets";
      } finally {
        this.loading = false;
      }
    },

    clearAdminChat() {
      this.adminConversations = [];
      this.conversation = null;
      this.messages = [];
      this.error = null;
    },

    async selectConversation(
      conversationId: string,
      conversation?: SupportConversationResponse,
    ) {
      if (!useAuthStore().canUseSupportChat) return;
      try {
        this.loading = true;
        this.error = null;
        if (conversation) {
          this.conversation = conversation;
        } else {
          const found = this.adminConversations.find(
            (c) => c.conversationId === conversationId,
          );
          if (found) {
            this.conversation = found;
          } else {
            this.conversation = {
              conversationId,
              requesterId: "",
              requesterName: "Customer",
              assignedAdminId: null,
              assignedAdminName: null,
              status: "OPEN",
              lastMessage: null,
              lastMessageAt: null,
            };
          }
        }

        const msgs = await getMessages(conversationId);
        this.messages = msgs || [];
      } catch (err: any) {
        console.error("selectConversation failed", err);
        if (err?.status === 403 || !useAuthStore().canUseSupportChat) {
          this.clearAdminChat();
        }
        this.error = "Failed to load conversation messages";
      } finally {
        this.loading = false;
      }
    },

    async sendUserMessage(message: string) {
      try {
        this.loading = true;
        this.error = null;
        const newMsg = await sendUserMessage(message);
        if (newMsg) {
          const id = newMsg.messageId || (newMsg as any).id;
          const exists = this.messages.some(
            (m) => (m.messageId || (m as any).id) === id,
          );
          if (!exists) {
            this.messages.push(newMsg);
          }
          if (!this.conversation) {
            this.conversation = await getMyConversation();
          }
        }
        return newMsg;
      } catch (err) {
        console.error("sendUserMessage failed", err);
        this.error = "Failed to send message";
        return null;
      } finally {
        this.loading = false;
      }
    },

    async sendAdminReply(request: SendSupportMessageRequest) {
      if (!useAuthStore().canUseSupportChat) return null;
      try {
        this.loading = true;
        this.error = null;
        const newReply = await sendAdminReply(request);
        if (newReply) {
          const id = newReply.messageId || (newReply as any).id;
          const exists = this.messages.some(
            (m) => (m.messageId || (m as any).id) === id,
          );
          if (!exists) {
            this.messages.push(newReply);
          }
        }
        return newReply;
      } catch (err: any) {
        console.error("sendAdminReply failed", err);
        if (err?.status === 403 || !useAuthStore().canUseSupportChat) {
          this.clearAdminChat();
        }
        this.error = "Failed to send reply";
        return null;
      } finally {
        this.loading = false;
      }
    },

    receiveMessage(message: SupportMessageResponse, currentUserId?: string) {
      const msgId = message.messageId || (message as any).id;
      // Check if message is already in list (avoid duplicate from REST + WebSocket)
      const exists = this.messages.some((m) => {
        const existingId = m.messageId || (m as any).id;
        if (msgId && existingId) return existingId === msgId;
        // Fallback duplicate check: same conversation, sender, and content within 5 seconds
        return (
          m.conversationId === message.conversationId &&
          m.senderId === message.senderId &&
          m.message === message.message
        );
      });

      if (!exists) {
        // If current active conversation matches or if no conversation is set yet
        if (
          !this.conversation ||
          this.conversation.conversationId === message.conversationId
        ) {
          this.messages.push(message);
        }

        if (
          this.conversation &&
          this.conversation.conversationId === message.conversationId
        ) {
          this.conversation.lastMessage = message.message;
          this.conversation.lastMessageAt = message.createdAt;
        }
      }

      // If incoming message is from the other party, play notification sound
      if (!currentUserId || message.senderId !== currentUserId) {
        soundService.playNotification();
      }

      // Also update in the admin list of conversations for real-time sidebar updates
      const found = this.adminConversations.find(
        (c) => c.conversationId === message.conversationId,
      );
      if (found) {
        found.lastMessage = message.message;
        found.lastMessageAt = message.createdAt;
      }
    },
  },
});
