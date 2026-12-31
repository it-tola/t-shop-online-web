import { defineStore } from "pinia";
import {
  createChatSession,
  getAiChatMessages,
  getChatHistory,
  sendMeesageToAiChat,
} from "../services/AiChat";
import type {
  ChatHistoryPage,
  ChatMessageDto,
  ChatSession,
  IAiChatMessageRequest,
  IAiChatMessageResponse,
} from "../types/AiChat";

export const useAiChatStore = defineStore("aiChatStore", {
  state: () => ({
    messages: [] as ChatMessageDto[],
    sessions: [] as ChatSession[],
    selectedSessionId: null as string | null,
    historyPage: 0,
    historySize: 20,
    historyTotalPages: 0,
    historyLoaded: false,
    historyLoading: false,
    stateGeneration: 0,
  }),

  actions: {
    async loadHistory(page?: number): Promise<ChatHistoryPage> {
      const targetPage = page ?? this.historyPage;
      const generation = this.stateGeneration;
      this.historyLoading = true;
      try {
        const result = await getChatHistory(targetPage, this.historySize);
        if (generation !== this.stateGeneration) return result;
        const sessions = Array.isArray(result)
          ? result
          : result.content || (result as any).sessions || [];
        this.sessions = sessions;
        this.historyPage = targetPage;
        this.historyTotalPages = Number((result as any).totalPages || 0);
        this.historyLoaded = true;
        return result;
      } finally {
        if (generation === this.stateGeneration) this.historyLoading = false;
      }
    },

    async createSession(): Promise<ChatSession> {
      const session = await createChatSession();
      this.selectedSessionId = session.id;
      this.messages = [];
      return session;
    },

    async handleSendMessageToAiChat(
      request: IAiChatMessageRequest,
    ): Promise<IAiChatMessageResponse> {
      const response = await sendMeesageToAiChat(request);
      this.selectedSessionId = response.sessionId;
      return response;
    },

    async handleGetAiChatMessages(
      sessionId: string,
    ): Promise<ChatMessageDto[]> {
      const generation = this.stateGeneration;
      const response = await getAiChatMessages(sessionId);
      if (generation !== this.stateGeneration) return [];
      this.selectedSessionId = sessionId;
      this.messages = response;
      return response;
    },

    clear() {
      this.stateGeneration++;
      this.messages = [];
      this.sessions = [];
      this.selectedSessionId = null;
      this.historyPage = 0;
      this.historyTotalPages = 0;
      this.historyLoaded = false;
      this.historyLoading = false;
    },
  },
});
