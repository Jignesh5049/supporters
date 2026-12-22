import { openEmailLink, openPhoneLink, httpsUrl } from './open-link';
import { Linking } from 'react-native';

describe('httpsUrl', () => {
  it('accepts https only', () => {
    expect(httpsUrl('https://supporters.in/terms')).toBe('https://supporters.in/terms');
    for (const bad of [
      'http://x.in',
      'javascript:alert(1)',
      'file:///etc/passwd',
      'nope',
      '',
      null,
    ]) {
      expect(httpsUrl(bad)).toBeNull();
    }
  });
});

describe('contact links', () => {
  beforeEach(() => jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined));
  afterEach(() => jest.restoreAllMocks());

  it('opens validated email and phone contacts only', async () => {
    await expect(openEmailLink('support@supporters.in')).resolves.toBe(true);
    await expect(openPhoneLink('+91 98250 14890')).resolves.toBe(true);
    await expect(openEmailLink('javascript:alert(1)')).resolves.toBe(false);
    await expect(openPhoneLink('123')).resolves.toBe(false);
    expect(Linking.openURL).toHaveBeenNthCalledWith(1, 'mailto:support@supporters.in');
    expect(Linking.openURL).toHaveBeenNthCalledWith(2, 'tel:+919825014890');
  });
});
