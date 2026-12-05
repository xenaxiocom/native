// xenaxio (step 151 C): taps on the platform's Rooms notifications. iPhone: expo-notifications
// (the APNs payload's `body` is the data). Android: the system shows the FCM notification and
// starts the app with its data, which MainActivity hands over (XenaxioChatTapStore.kt).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { type ChatTap, chatTapOf } from './core';

const HANDLED_KEY = 'xenaxio:lastChatResponse:v1';

type ChatTapModule = { getInitialChatTap?: () => Promise<unknown> };

/** The tap that started the app, once. */
export async function getInitialChatTap(): Promise<ChatTap | null> {
  if (Platform.OS === 'ios') {
    const response = await Notifications.getLastNotificationResponseAsync().catch(() => null);
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return null;
    const tap = chatTapOf(response.notification.request.content.data);
    if (!tap) return null;
    const id = response.notification.request.identifier;
    // The last response survives restarts: open it once.
    if ((await AsyncStorage.getItem(HANDLED_KEY)) === id) return null;
    await AsyncStorage.setItem(HANDLED_KEY, id);
    return tap;
  }
  if (Platform.OS !== 'android') return null;
  const native = (NativeModules as Record<string, unknown>).BulwarkFcm as ChatTapModule | undefined;
  if (!native?.getInitialChatTap) return null;
  return chatTapOf(await native.getInitialChatTap().catch(() => null));
}

/** Taps while the app runs. */
export function addChatTapListener(listener: (tap: ChatTap) => void): () => void {
  if (Platform.OS === 'ios') {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const tap = chatTapOf(response.notification.request.content.data);
      if (!tap) return;
      void AsyncStorage.setItem(HANDLED_KEY, response.notification.request.identifier);
      listener(tap);
    });
    return () => sub.remove();
  }
  if (Platform.OS !== 'android' || !(NativeModules as Record<string, unknown>).BulwarkFcm) return () => undefined;
  const emitter = new NativeEventEmitter(NativeModules.BulwarkFcm);
  const sub = emitter.addListener('xenaxio:chatTap', (data: unknown) => {
    const tap = chatTapOf(data);
    if (tap) listener(tap);
  });
  return () => sub.remove();
}
