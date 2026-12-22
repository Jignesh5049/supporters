import { pathSegment, safeInternalPath } from './safe-route';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { pushApi } from '../api';

// Configure foreground notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function setUpAndroidChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Default',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#2E3192',
  });

  // Android channels per docs/specs/mobile-spec.md line 131
  await Notifications.setNotificationChannelAsync('messages', {
    name: 'Messages',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
  });

  await Notifications.setNotificationChannelAsync('enquiries', {
    name: 'Enquiries',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
  });

  await Notifications.setNotificationChannelAsync('activity', {
    name: 'Activity',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync('account', {
    name: 'Account',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
  });
}

/** Reads the Expo push token and registers it with the API for the signed-in session. */
async function registerToken(): Promise<string | null> {
  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
    const { data: token } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    await pushApi.registerToken({ token, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
    return token;
  } catch (error) {
    // Simulators, offline or a refused token: push is optional, try again next launch.
    console.warn('Failed to obtain push token:', error);
    return null;
  }
}

/**
 * On launch while signed in: when notifications are already allowed, refresh the token with the
 * API. It never shows the permission prompt (mobile spec, Push: ask after the first DM or enquiry,
 * not on first launch).
 */
export async function syncPushTokenIfGranted(): Promise<string | null> {
  await setUpAndroidChannels();
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted' ? registerToken() : null;
}

let askedThisLaunch = false;

/**
 * Asks for notification permission at a moment that makes sense: right after the user's first
 * message or enquiry. The OS prompt appears once; this also skips it when the user already
 * answered, and asks at most once per launch.
 */
export async function askForPushPermissionOnce(): Promise<string | null> {
  if (askedThisLaunch) return null;
  askedThisLaunch = true;
  await setUpAndroidChannels();
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return registerToken();
  if (!current.canAskAgain) return null;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted' ? registerToken() : null;
}

/** Test helper: a new launch may ask again. */
export function resetPushPromptForTests() {
  askedThisLaunch = false;
}

/**
 * Handles incoming push notification taps and routes the user to the target screen.
 */
export function handleNotificationResponse(response: Notifications.NotificationResponse) {
  const data = response.notification.request.content.data as {
    url?: string;
    type?: string;
    id?: string;
    conversationId?: string;
    requirementId?: string;
    /** What the API's push payload points at (requirement.matched, requirement.quoted). */
    targetType?: string;
    targetId?: string | null;
    businessSlug?: string;
  };

  if (!data) return;

  const direct = safeInternalPath(data.url);
  if (direct) {
    router.push(direct as never);
    return;
  }

  if (data.targetType === 'requirement' && data.targetId) {
    router.push(`/requirements/${pathSegment(data.targetId)}` as never);
  } else if (data.type === 'message' && (data.conversationId || data.id)) {
    router.push(`/messages/${pathSegment(data.conversationId || data.id || '')}` as never);
  } else if (data.type === 'enquiry') {
    router.push('/hub/enquiries' as never);
  } else if (data.type === 'requirement' && (data.requirementId || data.id)) {
    router.push(`/requirements/${pathSegment(data.requirementId || data.id || '')}` as never);
  } else if (data.type === 'business' && data.businessSlug) {
    router.push(`/business/${pathSegment(data.businessSlug)}` as never);
  } else if (data.type === 'wallet' || data.type === 'withdrawal') {
    router.push('/wallet/history' as never);
  } else {
    router.push('/notifications' as never);
  }
}
