import { sendMeesageToAiChat } from "../services/AiChat";
import { defineStore } from "pinia";
import type { IAiChatMessageRequest, IAiChatMessageResponse } from "../types/AiChat";

export const useAiChatStore = defineStore("aiCahtStore", {
    state: () => ({
        message: [] as IAiChatMessageResponse[],
        iAiChatMessageRequest: {} as IAiChatMessageRequest
    }),

    actions: {
        async handleSendMessageToAiChat(iAiMessageRequest: IAiChatMessageRequest) {

            try {
                const response = await sendMeesageToAiChat(iAiMessageRequest);
                this.message.push(response.data);
            } catch (error) {
                console.error("Error sending message to AI chat:", error);
            }

        }
    }
})