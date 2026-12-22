import { describe, expect, it } from 'vitest';
import { CREATE_OPTIONS, legacyTabHref } from './create-options';

describe('create options', () => {
  it('sends old ?tab= links to the real forms', () => {
    expect(legacyTabHref('product')).toBe('/business/products/new');
    expect(legacyTabHref('service')).toBe('/business/services/new');
    expect(legacyTabHref('post')).toBe('/business/posts/new?type=update');
    expect(legacyTabHref('offer')).toBe('/business/posts/new?type=offer');
    expect(legacyTabHref('requirement')).toBe('/requirements/new');
  });

  it('ignores anything else', () => {
    expect(legacyTabHref(undefined)).toBeNull();
    expect(legacyTabHref('https://evil.example')).toBeNull();
    expect(legacyTabHref('__proto__')).toBeNull();
  });

  it('only links to in-app paths', () => {
    for (const option of CREATE_OPTIONS) expect(option.href).toMatch(/^\/[a-z]/);
  });
});
