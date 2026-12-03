import { httpsUrl } from './open-link';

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
