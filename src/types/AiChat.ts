export interface IAiChatMessageRequest {
  message: string;
  sessionId?: string;
}

export interface IAiChatMessageResponse {
  reply: string;
  sessionId: string;
  title?: string;
}

export interface ChatMessageDto {
  id: string;
  role: "USER" | "AI" | "ASSISTANT";
  message: string;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt?: string;
  lastActivityAt?: string;
  lastMessageAt?: string;
  [key: string]: unknown;
}

export interface ChatHistoryPage {
  content: ChatSession[];
  totalPages?: number;
  totalElements?: number;
  number?: number;
  size?: number;
  [key: string]: unknown;
}

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export interface AiChatAttachedFile {
  name: string;
  size: number;
}

export interface AiChatNavItem {
  id: string;
  label: string;
  icon: () => import("vue").VNode;
}
