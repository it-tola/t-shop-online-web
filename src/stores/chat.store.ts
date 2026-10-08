import { defineStore } from "pinia"
import type { SendSupportMessageRequest, SupportConversationResponse, SupportMessageResponse } from "../types/chat"
import { sendUserMessage, sendAdminReply, getMyConversation, getMessages, getOpenQueue, getMyTickets } from "../services/ChatService"

import { soundService } from "../utils/soundService"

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
				const convo = await getMyConversation()
				this.conversation = convo

				if ( this.conversation?.conversationId )
				{
					const msgs = await getMessages( this.conversation.conversationId )
					this.messages = msgs || []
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
				const [ queue, tickets ] = await Promise.all( [
					getOpenQueue(),
					getMyTickets()
				] )
				this.adminConversations = [ ...( tickets || [] ), ...( queue || [] ) ]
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

				const msgs = await getMessages( conversationId )
				this.messages = msgs || []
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
				const newMsg = await sendUserMessage( message )
				if ( newMsg )
				{
					this.messages.push( newMsg )
					if ( !this.conversation )
					{
						this.conversation = await getMyConversation()
					}
				}
				return newMsg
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
				const newReply = await sendAdminReply( request )
				if ( newReply )
				{
					this.messages.push( newReply )
				}
				return newReply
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

		receiveMessage ( message: SupportMessageResponse, currentUserId?: string )
		{
			// Check if message is already in list (avoid duplicate)
			const exists = this.messages.some( m => m.messageId === message.messageId )
			if ( !exists && this.conversation && this.conversation.conversationId === message.conversationId )
			{
				this.messages.push( message )
				this.conversation.lastMessage = message.message
				this.conversation.lastMessageAt = message.createdAt
			}

			// If incoming message is from the other party, play notification sound
			if ( !currentUserId || message.senderId !== currentUserId )
			{
				soundService.playNotification()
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