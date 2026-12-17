import { PushNotifications, type Token, type PushNotificationSchema, type ActionPerformed } from '@capacitor/push-notifications'
import { Capacitor } from '@capacitor/core'
import type { Router } from 'vue-router'
import { soundService } from '../utils/soundService'

let listenersRegistered = false

/**
 * Requests permission, registers the device with FCM/APNs, and wires up
 * listeners. Call this once right after app launch or login.
 * Resolves with the device token so it can be sent to the backend.
 */
export async function registerPush ( router?: Router ): Promise<string | null>
{
	if ( !Capacitor.isNativePlatform() ) return null
	if ( Capacitor.getPlatform() === 'android' && ( import.meta.env as any ).VITE_ANDROID_FCM_CONFIGURED !== true )
	{
		console.info( '[Push] Skipping Android push setup: android/app/google-services.json is missing' )
		return null
	}

	try
	{
		let permStatus = await PushNotifications.checkPermissions()

		if ( permStatus.receive === 'prompt' )
		{
			permStatus = await PushNotifications.requestPermissions()
		}

		if ( permStatus.receive !== 'granted' )
		{
			console.warn( '[Push] Notification permission denied' )
			return null
		}

		if ( !listenersRegistered )
		{
			listenersRegistered = true

			PushNotifications.addListener( 'registrationError', ( err ) =>
			{
				console.error( '[Push] Registration error (Note: Requires google-services.json on Android):', err )
			} )

			PushNotifications.addListener( 'pushNotificationReceived', ( notification: PushNotificationSchema ) =>
			{
				// console.log( '[Push] Received in foreground:', notification )
				soundService.playNotification()
			} )

			PushNotifications.addListener( 'pushNotificationActionPerformed', ( action: ActionPerformed ) =>
			{
				// console.log( '[Push] Action performed:', action )
				const data = action.notification.data || {}
				const route = data.route || ( data.type === 'chat' ? '/chart' : data.type === 'order' ? '/orders' : null )
				if ( route )
				{
					if ( router )
					{
						router.push( route ).catch( () => {} )
					} else
					{
						import( '../router/app.route' ).then( ( { default: r } ) =>
						{
							r.push( route ).catch( () => {} )
						} )
					}
				}
			} )
		}

		return new Promise( ( resolve ) =>
		{
			PushNotifications.addListener( 'registration', ( token: Token ) =>
			{
				// console.log( '[Push] Registered successfully. FCM Token:', token.value )
				try
				{
					localStorage.setItem( 'fcm_token', token.value )
				} catch {}
				resolve( token.value )
			} )

			PushNotifications.register().catch( ( err ) =>
			{
				console.warn( '[Push] PushNotifications.register() error:', err )
				resolve( null )
			} )
		} )
	} catch ( e )
	{
		console.warn( '[Push] Error initializing push notifications:', e )
		return null
	}
}
