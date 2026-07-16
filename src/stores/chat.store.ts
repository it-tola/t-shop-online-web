import { defineStore } from "pinia"
import type { SendSupportMessageRequest, SupportConversationResponse, SupportMessageResponse } from "../types/chat"
import { sendUserMessage, sendAdminReply, getMyConversation, getMessages } from "../services/ChatService"

export const useChatStore = defineStore( "chat", {
	state: () => ( {
		conversation: null as SupportConversationResponse | null,
		messages: [] as SupportMessageResponse[],
		loading: false,
		error: null as string | null,
	} ),
	actions: {
		async loadMyConversation ()
		{
			try
			{
				this.loading = true
				this.error = null
				const response = await getMyConversation()
				this.conversation = response.data

				if ( this.conversation )
				{
					const msgResponse = await getMessages( this.conversation.conversationId )
					this.messages = msgResponse.data
				} else
				{
					this.messages = []
				}
			} catch ( err )
			{
				console.error( "loadMyConversation failed", err )
				this.error = "Failed to load conversation"
			} finally
			{
				this.loading = false
			}
		},

		async sendUserMessage ( message: string )
		{
			try
			{
				this.loading = true
				this.error = null
				const response = await sendUserMessage( message )
				if ( response.data )
				{
					this.messages.push( response.data )
					// first message of a new conversation — refresh conversation metadata
					if ( !this.conversation )
					{
						const convoResponse = await getMyConversation()
						this.conversation = convoResponse.data
					}
				}
				return response.data
			} catch ( err )
			{
				console.error( "sendUserMessage failed", err )
				this.error = "Failed to send message"
				return null
			} finally
			{
				this.loading = false
			}
		},

		async sendAdminReply ( request: SendSupportMessageRequest )
		{
			try
			{
				this.loading = true
				this.error = null
				const response = await sendAdminReply( request )
				return response.data
			} catch ( err )
			{
				console.error( "sendAdminReply failed", err )
				this.error = "Failed to send reply"
				return null
			} finally
			{
				this.loading = false
			}
		},

		receiveMessage ( message: SupportMessageResponse )
		{
			// called from the STOMP subscription in ChatPanel
			this.messages.push( message )
		}
	}
} )