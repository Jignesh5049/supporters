import { BUSINESS_STEPS, stepForBusinessField } from './business-steps';

describe('business onboarding steps', () => {
  it('defines 4 steps with only Basics required', () => {
    expect(BUSINESS_STEPS.map((s) => ({ id: s.id, optional: s.optional }))).toEqual([
      { id: 1, optional: false },
      { id: 2, optional: true },
      { id: 3, optional: true },
      { id: 4, optional: true },
    ]);
  });

  it('maps fields and nested socials paths to the right step', () => {
    expect(stepForBusinessField('name')).toBe(1);
    expect(stepForBusinessField('subcategoryId')).toBe(1);
    expect(stepForBusinessField('establishedYear')).toBe(1);
    expect(stepForBusinessField('tags')).toBe(1);
    expect(stepForBusinessField('logoMediaId')).toBe(2);
    expect(stepForBusinessField('gstin')).toBe(3);
    expect(stepForBusinessField('contactPhone')).toBe(3);
    expect(stepForBusinessField('socials')).toBe(4);
    expect(stepForBusinessField('socials.linkedin')).toBe(4);
    expect(stepForBusinessField('x')).toBe(4);
    expect(stepForBusinessField('unknownField')).toBe(1);
  });
});
