import { api } from "./api"
import type { SendSupportMessageRequest, SupportConversationResponse, SupportMessageResponse } from "../types/chat"
import type { SingleResponse } from "../types/auth"

export async function sendUserMessage ( message: string ): Promise<SingleResponse<SupportMessageResponse>>
{
	return api<SingleResponse<SupportMessageResponse>>( "/chat/message", {
		method: "POST",
		body: JSON.stringify( { message } as SendSupportMessageRequest )
	} )
}

export async function sendAdminReply ( request: SendSupportMessageRequest ): Promise<SingleResponse<SupportMessageResponse>>
{
	return api<SingleResponse<SupportMessageResponse>>( "/chat/admin/reply", {
		method: "POST",
		body: JSON.stringify( request )
	} )
}

export async function getOpenQueue (): Promise<SingleResponse<SupportConversationResponse[]>>
{
	return api<SingleResponse<SupportConversationResponse[]>>( "/chat/admin/queue" )
}

export async function getMyTickets (): Promise<SingleResponse<SupportConversationResponse[]>>
{
	return api<SingleResponse<SupportConversationResponse[]>>( "/chat/admin/my-tickets" )
}

export async function getMyConversation (): Promise<SingleResponse<SupportConversationResponse | null>>
{
	return api<SingleResponse<SupportConversationResponse | null>>( "/chat/my-conversation" )
}

export async function getMessages ( conversationId: string ): Promise<SingleResponse<SupportMessageResponse[]>>
{
	return api<SingleResponse<SupportMessageResponse[]>>( `/chat/${ conversationId }/messages` )
}