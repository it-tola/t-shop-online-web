export interface SendSupportMessageRequest {
  conversationId?: string;
  message: string;
}

export interface SupportMessageResponse {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderIsAdmin: boolean;
  message: string;
  createdAt: string;
  isRead: boolean;
}

export interface SupportConversationResponse {
  conversationId: string;
  requesterId: string;
  requesterName: string;
  assignedAdminId: string | null;
  assignedAdminName: string | null;
  status: "OPEN" | "CLAIMED" | "CLOSED";
  lastMessage: string | null;
  lastMessageAt: string | null;
}
