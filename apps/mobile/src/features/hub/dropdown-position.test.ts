import { computeDropdownPosition } from './dropdown-position';

const VIEWPORT = {
  windowWidth: 400,
  windowHeight: 800,
  insetsTop: 24,
  insetsBottom: 16,
  keyboardHeight: 0,
};

describe('computeDropdownPosition', () => {
  it('opens below the trigger when there is ample space below', () => {
    const style = computeDropdownPosition({ x: 16, y: 180, width: 368, height: 44 }, VIEWPORT);
    expect(style).toEqual({
      position: 'absolute',
      left: 16,
      top: 230,
      width: 368,
      maxHeight: 320,
    });
  });

  it('flips above the trigger when it is near the bottom of the screen', () => {
    const style = computeDropdownPosition({ x: 16, y: 680, width: 368, height: 44 }, VIEWPORT);
    expect(style.position).toBe('absolute');
    expect(style.top).toBeUndefined();
    expect(style.bottom).toBe(800 - 674);
    expect(style.maxHeight).toBe(320);
  });

  it('lifts above the keyboard when the keyboard covers the area below', () => {
    const style = computeDropdownPosition(
      { x: 16, y: 520, width: 368, height: 44 },
      { ...VIEWPORT, keyboardHeight: 300 },
    );
    expect(style.top).toBeUndefined();
    // bottomLimit = 800 - 300 - 16 = 484 -> bottom >= 800 - 484 = 316
    expect(style.bottom).toBe(316);
    expect(style.maxHeight).toBe(320);
  });

  it('clamps horizontal position and width within screen margins', () => {
    const narrow = computeDropdownPosition({ x: 2, y: 100, width: 120, height: 44 }, VIEWPORT);
    expect(narrow.left).toBe(12);
    expect(narrow.width).toBe(200);

    const overflowRight = computeDropdownPosition(
      { x: 300, y: 100, width: 220, height: 44 },
      VIEWPORT,
    );
    expect(overflowRight.width).toBe(220);
    expect(overflowRight.left).toBe(400 - 12 - 220);
  });

  it('falls back to a floating card when anchor is null', () => {
    const style = computeDropdownPosition(null, VIEWPORT);
    expect(style).toEqual({
      position: 'absolute',
      left: 16,
      right: 16,
      top: 64,
      maxHeight: 320,
    });
  });

  it('keeps the picker inside a short viewport with the keyboard open', () => {
    const viewport = { ...VIEWPORT, windowHeight: 360, keyboardHeight: 220 };
    const anchor = { x: 16, y: 48, width: 368, height: 44 };
    const bottomLimit = 360 - 220 - 16;

    for (const target of [anchor, null]) {
      const style = computeDropdownPosition(target, viewport);
      expect(style.top).toBe(24);
      expect(style.maxHeight).toBe(100);
      expect((style.top ?? 0) + style.maxHeight).toBe(bottomLimit);
    }
  });
});
