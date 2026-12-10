import { resolveWebOrigin } from './web-origin';

describe('resolveWebOrigin', () => {
  it('defaults to production', () => {
    expect(resolveWebOrigin(undefined)).toBe('https://supporters.in');
    expect(resolveWebOrigin('  ')).toBe('https://supporters.in');
  });
  it('accepts an https origin and strips trailing slashes', () => {
    expect(resolveWebOrigin('https://staging.example.com/')).toBe('https://staging.example.com');
  });
  it('rejects anything else', () => {
    for (const bad of ['http://x.in', 'https://x.in/path', 'javascript:alert(1)', 'x.in']) {
      expect(() => resolveWebOrigin(bad)).toThrow();
    }
  });
});
