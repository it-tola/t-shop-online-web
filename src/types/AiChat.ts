export interface IAiChatMessageRequest {
  message: string
}

export interface IAiChatMessageResponse {
  reply: string
  // add sessionId here too, once you confirm the backend sends one
}
export interface ChatMessageDto {
  id: string
  role: 'USER' | 'AI'
  message: string
  createdAt: string
}