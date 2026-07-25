// services/AiChat.ts
import { api } from "./api"
import type { IAiChatMessageRequest, IAiChatMessageResponse, ChatMessageDto } from "../types/AiChat"

export async function sendMeesageToAiChat(
    iAiMessageRequest: IAiChatMessageRequest
): Promise<IAiChatMessageResponse> {
    return await api<IAiChatMessageResponse>("/chat/ai", {
        method: "POST",
        body: JSON.stringify(iAiMessageRequest)
    })
}

export async function getAiChatMessages(sessionId: string): Promise<ChatMessageDto[]> {
    return await api<ChatMessageDto[]>(`/chat/session/${sessionId}`, {
        method: "GET"
    })
}