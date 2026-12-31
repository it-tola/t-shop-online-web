import { api, fetchServerCsrf, getCsrfHeaderName, getCsrfToken } from "./api";
import { env } from "../environments/environment";
import { useAuthStore } from "../stores/auth.store";
import type {
  ChatHistoryPage,
  ChatMessageDto,
  ChatSession,
  IAiChatMessageRequest,
  IAiChatMessageResponse,
} from "../types/AiChat";

function unwrap<T>(response: any): T {
  return (response?.data ?? response) as T;
}

export async function createChatSession(): Promise<ChatSession> {
  return unwrap<ChatSession>(
    await api<any>("/chat/sessions", { method: "POST" }),
  );
}

export async function getChatHistory(
  page = 0,
  size = 20,
): Promise<ChatHistoryPage> {
  const safePage = Math.max(0, Math.floor(page));
  const safeSize = Math.min(100, Math.max(1, Math.floor(size)));
  return unwrap<ChatHistoryPage>(
    await api<any>(`/chat/history?page=${safePage}&size=${safeSize}`),
  );
}

export async function getAiChatMessages(
  sessionId: string,
): Promise<ChatMessageDto[]> {
  return unwrap<ChatMessageDto[]>(
    await api<any>(`/chat/history/${encodeURIComponent(sessionId)}`),
  );
}

export async function sendMeesageToAiChat(
  request: IAiChatMessageRequest,
): Promise<IAiChatMessageResponse> {
  return unwrap<IAiChatMessageResponse>(
    await api<any>("/chat/ai", {
      method: "POST",
      body: JSON.stringify({
        message: request.message,
        ...(request.sessionId ? { sessionId: request.sessionId } : {}),
      }),
    }),
  );
}

/** POST-based SSE reader: unlike EventSource this can send the message body and auth headers. */
export async function streamAiChatMessage(
  request: IAiChatMessageRequest,
  onChunk: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  // Read the server response so a configured headerName is honored even when the token cookie exists.
  const serverCsrf = await fetchServerCsrf();
  const csrf = getCsrfToken() || serverCsrf;
  if (!csrf)
    throw new Error("Could not get a CSRF token. Please reload and try again.");
  const headerName = getCsrfHeaderName();
  const auth = useAuthStore();
  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };
  if (auth.accessToken) headers.Authorization = `Bearer ${auth.accessToken}`;
  if (csrf) headers[headerName] = csrf;

  const response = await fetch(`${env.apiBaseUrl}/chat/stream`, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify({
      message: request.message,
      sessionId: request.sessionId,
    }),
    signal,
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(body || `Chat stream failed (${response.status})`);
  }
  if (!response.body)
    throw new Error("This browser cannot read the chat stream.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const emit = (event: string) => {
    const data = event
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      // SSE removes at most one optional separator space. Preserve any further
      // leading spaces because they may belong to the streamed text itself.
      .map((line) => line.slice(5).replace(/^ /, ""))
      .join("\n");
    if (data) onChunk(data);
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done }).replace(/\r\n/g, "\n");
      let boundary: number;
      while ((boundary = buffer.indexOf("\n\n")) !== -1) {
        emit(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
      }
      if (done) break;
    }
    if (buffer) emit(buffer);
  } finally {
    reader.releaseLock();
  }
}
