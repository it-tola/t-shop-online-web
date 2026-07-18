import { defineStore } from "pinia"
import type { SendSupportMessageRequest, SupportConversationResponse, SupportMessageResponse } from "../types/chat"
import { sendUserMessage, sendAdminReply, getMyConversation, getMessages, getOpenQueue, getMyTickets } from "../services/ChatService"

export const useChatStore = defineStore( "chat", {
	state: () => ( {
		conversation: null as SupportConversationResponse | null,
		messages: [] as SupportMessageResponse[],
		adminConversations: [] as SupportConversationResponse[],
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

		async loadAdminConversations ()
		{
			try
			{
				this.loading = true
				this.error = null
				const [ queueRes, ticketsRes ] = await Promise.all( [
					getOpenQueue(),
					getMyTickets()
				] )
				const queue = queueRes.data || []
				const tickets = ticketsRes.data || []
				this.adminConversations = [ ...tickets, ...queue ]
			} catch ( err )
			{
				console.error( "loadAdminConversations failed", err )
				this.error = "Failed to load admin support tickets"
			} finally
			{
				this.loading = false
			}
		},

		async selectConversation ( conversationId: string, conversation?: SupportConversationResponse )
		{
			try
			{
				this.loading = true
				this.error = null
				if ( conversation )
				{
					this.conversation = conversation
				} else
				{
					const found = this.adminConversations.find( c => c.conversationId === conversationId )
					if ( found )
					{
						this.conversation = found
					} else
					{
						this.conversation = {
							conversationId,
							requesterId: '',
							requesterName: 'Customer',
							assignedAdminId: null,
							assignedAdminName: null,
							status: 'OPEN',
							lastMessage: null,
							lastMessageAt: null
						}
					}
				}

				const msgResponse = await getMessages( conversationId )
				this.messages = msgResponse.data
			} catch ( err )
			{
				console.error( "selectConversation failed", err )
				this.error = "Failed to load conversation messages"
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
				if ( response.data )
				{
					this.messages.push( response.data )
				}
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
			if ( this.conversation && this.conversation.conversationId === message.conversationId )
			{
				this.messages.push( message )
				this.conversation.lastMessage = message.message
				this.conversation.lastMessageAt = message.createdAt
			}

			// Also update in the admin list of conversations for real-time sidebar updates
			const found = this.adminConversations.find( c => c.conversationId === message.conversationId )
			if ( found )
			{
				found.lastMessage = message.message
				found.lastMessageAt = message.createdAt
			}
		}
	}
} )