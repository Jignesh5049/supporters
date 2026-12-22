import * as Notifications from 'expo-notifications';
import {
  askForPushPermissionOnce,
  resetPushPromptForTests,
  syncPushTokenIfGranted,
} from './notifications';
import { pushApi } from '../api';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[abcdefghij]' })),
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../api', () => ({ pushApi: { registerToken: jest.fn(async () => undefined) } }));

const perms = Notifications.getPermissionsAsync as jest.Mock;
const request = Notifications.requestPermissionsAsync as jest.Mock;
const register = pushApi.registerToken as jest.Mock;

describe('push permission timing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetPushPromptForTests();
  });

  it('never prompts on launch: without permission it does nothing', async () => {
    perms.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    expect(await syncPushTokenIfGranted()).toBeNull();
    expect(request).not.toHaveBeenCalled();
    expect(register).not.toHaveBeenCalled();
  });

  it('on launch with permission already granted, registers the token', async () => {
    perms.mockResolvedValue({ status: 'granted', canAskAgain: true });
    expect(await syncPushTokenIfGranted()).toBe('ExponentPushToken[abcdefghij]');
    expect(register).toHaveBeenCalledWith({
      token: 'ExponentPushToken[abcdefghij]',
      platform: expect.stringMatching(/ios|android/),
    });
  });

  it('after the first message or enquiry, asks once and registers on a yes', async () => {
    perms.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    request.mockResolvedValue({ status: 'granted' });
    expect(await askForPushPermissionOnce()).toBe('ExponentPushToken[abcdefghij]');
    expect(await askForPushPermissionOnce()).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledTimes(1);
  });

  it('does not ask again when the user already said no', async () => {
    perms.mockResolvedValue({ status: 'denied', canAskAgain: false });
    expect(await askForPushPermissionOnce()).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });

  it('registers nothing when the user declines', async () => {
    perms.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    request.mockResolvedValue({ status: 'denied' });
    expect(await askForPushPermissionOnce()).toBeNull();
    expect(register).not.toHaveBeenCalled();
  });
});
