// stores/aiChat.store.ts
import { getAiChatMessages, sendMeesageToAiChat } from "../services/AiChat"
import { defineStore } from "pinia"
import type { IAiChatMessageRequest, IAiChatMessageResponse, ChatMessageDto } from "../types/AiChat"

export const useAiChatStore = defineStore("aiChatStore", {
    state: () => ({
        message: [] as IAiChatMessageResponse[],
        sessionMessages: [] as ChatMessageDto[],
        iAiChatMessageRequest: {} as IAiChatMessageRequest
    }),

    actions: {
        async handleSendMessageToAiChat(
            iAiMessageRequest: IAiChatMessageRequest
        ): Promise<IAiChatMessageResponse> {
            try {
                const response = await sendMeesageToAiChat(iAiMessageRequest)
                this.message.push(response)     // ✅ no .data
                return response                 // ✅ no .data
            } catch (error) {
                console.error("Error sending message to AI chat:", error)
                throw error
            }
        },

        async handleGetAiChatMessages(sessionId: string): Promise<ChatMessageDto[]> {
            try {
                const response = await getAiChatMessages(sessionId)
                this.sessionMessages = response  // ✅ no .data
                return response                  // ✅ no .data
            } catch (error) {
                console.error("Error getting messages from AI chat:", error)
                throw error
            }
        }
    }
})