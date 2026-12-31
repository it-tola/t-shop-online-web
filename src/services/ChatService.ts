import { api } from "./api";
import type {
  SendSupportMessageRequest,
  SupportConversationResponse,
  SupportMessageResponse,
} from "../types/chat";
import type { SingleResponse } from "../types/auth";

function unwrap<T>(res: any): T {
  if (
    res &&
    typeof res === "object" &&
    "data" in res &&
    res.data !== undefined
  ) {
    return res.data as T;
  }
  return res as T;
}

export async function sendUserMessage(
  message: string,
): Promise<SupportMessageResponse> {
  const res = await api<any>("/chat/messages", {
    method: "POST",
    body: JSON.stringify({ message } as SendSupportMessageRequest),
  });
  return unwrap<SupportMessageResponse>(res);
}

export async function sendAdminReply(
  request: SendSupportMessageRequest,
): Promise<SupportMessageResponse> {
  const res = await api<any>("/chat/admin/reply", {
    method: "POST",
    body: JSON.stringify(request),
  });
  return unwrap<SupportMessageResponse>(res);
}

export async function getOpenQueue(): Promise<SupportConversationResponse[]> {
  const res = await api<any>("/chat/admin/queue");
  return unwrap<SupportConversationResponse[]>(res) || [];
}

export async function getMyTickets(): Promise<SupportConversationResponse[]> {
  const res = await api<any>("/chat/admin/my-tickets");
  return unwrap<SupportConversationResponse[]>(res) || [];
}

export async function getMyConversation(): Promise<SupportConversationResponse | null> {
  const res = await api<any>("/chat/my-conversation");
  if (!res) return null;
  return unwrap<SupportConversationResponse | null>(res);
}

export async function getMessages(
  conversationId: string,
): Promise<SupportMessageResponse[]> {
  const res = await api<any>(`/chat/conversations/${conversationId}/messages`);
  return unwrap<SupportMessageResponse[]>(res) || [];
}
