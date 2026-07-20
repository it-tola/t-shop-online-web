import { PushNotifications, type Token, type PushNotificationSchema, type ActionPerformed } from '@capacitor/push-notifications'
import { Capacitor } from '@capacitor/core'
import type { Router } from 'vue-router'

let listenersRegistered = false

/**
	* Requests permission, registers the device with FCM/APNs, and wires up
	* listeners. Call this once, right after a successful login, so the
	* resulting token can be associated with the logged-in user.
	*
	* Resolves with the device token so the caller can send it to the backend.
	*/
export async function registerPush ( router: Router ): Promise<string | null>
{
	if ( !Capacitor.isNativePlatform() ) return null

	let permStatus = await PushNotifications.checkPermissions()

	if ( permStatus.receive === 'prompt' )
	{
		permStatus = await PushNotifications.requestPermissions()
	}

	if ( permStatus.receive !== 'granted' )
	{
		console.warn( 'Push notification permission denied' )
		return null
	}

	if ( !listenersRegistered )
	{
		listenersRegistered = true

		PushNotifications.addListener( 'registrationError', ( err ) =>
		{
			console.error( 'Push registration error:', err )
		} )

		PushNotifications.addListener( 'pushNotificationReceived', ( notification: PushNotificationSchema ) =>
		{
			console.log( 'Push received in foreground:', notification )
		} )

		PushNotifications.addListener( 'pushNotificationActionPerformed', ( action: ActionPerformed ) =>
		{
			const route = action.notification.data?.route
			if ( route ) router.push( route )
		} )
	}

	return new Promise( ( resolve ) =>
	{
		PushNotifications.addListener( 'registration', ( token: Token ) =>
		{
			resolve( token.value )
		} )
		PushNotifications.register()
	} )
}