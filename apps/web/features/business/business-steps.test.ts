import { describe, expect, it } from 'vitest';
import { BUSINESS_STEPS, stepForBusinessField } from './business-steps';

describe('business onboarding steps', () => {
  it('defines 4 steps matching the 4 form sections in order', () => {
    expect(BUSINESS_STEPS.map((s) => [s.id, s.title, s.optional])).toEqual([
      [1, 'Basics', false],
      [2, 'Logo & cover', true],
      [3, 'Contact & address', true],
      [4, 'Social links', true],
    ]);
  });

  it('maps fields from every section and nested socials to the right step', () => {
    expect(stepForBusinessField('name')).toBe(1);
    expect(stepForBusinessField('cityId')).toBe(1);
    expect(stepForBusinessField('tags')).toBe(1);
    expect(stepForBusinessField('logoMediaId')).toBe(2);
    expect(stepForBusinessField('coverMediaId')).toBe(2);
    expect(stepForBusinessField('contactPhone')).toBe(3);
    expect(stepForBusinessField('gstin')).toBe(3);
    expect(stepForBusinessField('socials')).toBe(4);
    expect(stepForBusinessField('socials.instagram')).toBe(4);
    expect(stepForBusinessField('unknownField')).toBe(1);
  });
});
