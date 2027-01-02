import {
  PushNotifications,
  type Token,
  type PushNotificationSchema,
  type ActionPerformed,
} from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";
import type { Router } from "vue-router";
import { soundService } from "../utils/soundService";

let listenersRegistered = false;
let tokenResolver: ((token: string | null) => void) | null = null;

export function getStoredFcmToken(): string | null {
  try {
    return localStorage.getItem("fcm_token");
  } catch {
    return null;
  }
}

async function ensureAndroidPushChannels() {
  if (Capacitor.getPlatform() !== "android") return;
  try {
    await PushNotifications.createChannel({
      id: "order_status_channel",
      name: "Order Updates",
      description: "High priority alerts for order status changes",
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: "#15803D",
    });
    await PushNotifications.createChannel({
      id: "chat_messages_channel",
      name: "Chat & Support",
      description:
        "High priority alerts for customer support and chat messages",
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: "#15803D",
    });
  } catch (err) {
    console.warn("[Push] Failed to create Android notification channels:", err);
  }
}

/**
 * Requests permission, creates Android high-priority channels, registers the device
 * with FCM/APNs, and wires up listeners. Call this once right after login.
 * Resolves with the device token so it can be sent to the backend.
 */
export async function registerPush(
  router?: Router,
  onToken?: (token: string) => void | Promise<void>,
): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return null;
  if (
    Capacitor.getPlatform() === "android" &&
    (import.meta.env as any).VITE_ANDROID_FCM_CONFIGURED !== true
  ) {
    console.info(
      "[Push] Skipping Android push setup: android/app/google-services.json is missing",
    );
    return null;
  }

  try {
    let permStatus = await PushNotifications.checkPermissions();

    if (permStatus.receive === "prompt") {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== "granted") {
      console.warn("[Push] Notification permission denied");
      return null;
    }

    await ensureAndroidPushChannels();

    if (!listenersRegistered) {
      listenersRegistered = true;

      PushNotifications.addListener("registration", async (token: Token) => {
        try {
          localStorage.setItem("fcm_token", token.value);
        } catch {}
        if (onToken) {
          try {
            await onToken(token.value);
          } catch (err) {
            console.warn("[Push] Failed to send FCM token to backend:", err);
          }
        }
        tokenResolver?.(token.value);
        tokenResolver = null;
      });

      PushNotifications.addListener("registrationError", (err) => {
        console.error(
          "[Push] Registration error (Note: Requires google-services.json on Android):",
          err,
        );
        tokenResolver?.(null);
        tokenResolver = null;
      });

      PushNotifications.addListener(
        "pushNotificationReceived",
        (_notification: PushNotificationSchema) => {
          soundService.playNotification();
        },
      );

      PushNotifications.addListener(
        "pushNotificationActionPerformed",
        (action: ActionPerformed) => {
          const data = action.notification.data || {};
          const route =
            data.route ||
            (data.type === "chat"
              ? "/chart"
              : data.type === "order"
                ? "/orders"
                : null);
          if (route) {
            if (router) {
              router.push(route).catch(() => {});
            } else {
              import("../router/app.route").then(({ default: r }) => {
                r.push(route).catch(() => {});
              });
            }
          }
        },
      );
    }

    return new Promise((resolve) => {
      tokenResolver = resolve;
      PushNotifications.register().catch((err) => {
        console.warn("[Push] PushNotifications.register() error:", err);
        tokenResolver = null;
        resolve(null);
      });
    });
  } catch (e) {
    console.warn("[Push] Error initializing push notifications:", e);
    return null;
  }
}
