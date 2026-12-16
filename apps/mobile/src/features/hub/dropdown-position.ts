export interface DropdownAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DropdownViewport {
  windowWidth: number;
  windowHeight: number;
  insetsTop: number;
  insetsBottom: number;
  keyboardHeight: number;
}

export interface DropdownPositionStyle {
  position: 'absolute';
  left: number;
  right?: number;
  top?: number;
  bottom?: number;
  width?: number;
  maxHeight: number;
}

const GAP = 6;
const MIN_MARGIN = 12;
const MAX_DROPDOWN_HEIGHT = 320;
const MIN_DROPDOWN_HEIGHT = 160;

/**
 * Computes floating dropdown coordinates anchored to the trigger button,
 * flipping above the trigger or lifting above the keyboard when space below is tight.
 */
export function computeDropdownPosition(
  anchor: DropdownAnchor | null,
  viewport: DropdownViewport,
): DropdownPositionStyle {
  const { windowWidth, windowHeight, insetsTop, insetsBottom, keyboardHeight } = viewport;
  const topLimit = Math.max(insetsTop, MIN_MARGIN);
  const bottomLimit = windowHeight - keyboardHeight - Math.max(insetsBottom, MIN_MARGIN);
  const availableHeight = Math.max(0, bottomLimit - topLimit);

  if (!anchor) {
    // Use the whole usable viewport when the decorative top offset would hide the picker.
    const offset = availableHeight >= MIN_DROPDOWN_HEIGHT + 40 ? 40 : 0;
    return {
      position: 'absolute',
      left: 16,
      right: 16,
      top: topLimit + offset,
      maxHeight: Math.min(MAX_DROPDOWN_HEIGHT, availableHeight - offset),
    };
  }

  const width = Math.min(Math.max(anchor.width, 200), windowWidth - MIN_MARGIN * 2);
  const left = Math.min(Math.max(anchor.x, MIN_MARGIN), windowWidth - MIN_MARGIN - width);
  const belowTop = Math.max(topLimit, anchor.y + anchor.height + GAP);
  const spaceBelow = bottomLimit - belowTop;
  const spaceAbove = Math.min(anchor.y - GAP, bottomLimit) - topLimit;

  // When neither side has room for the controls, float within the entire usable area.
  if (Math.max(spaceBelow, spaceAbove) < MIN_DROPDOWN_HEIGHT) {
    return {
      position: 'absolute',
      left,
      top: topLimit,
      width,
      maxHeight: Math.min(MAX_DROPDOWN_HEIGHT, availableHeight),
    };
  }

  if (spaceBelow >= 200 || spaceBelow >= spaceAbove) {
    return {
      position: 'absolute',
      left,
      top: belowTop,
      width,
      maxHeight: Math.min(MAX_DROPDOWN_HEIGHT, spaceBelow, availableHeight),
    };
  }

  const bottom = Math.max(windowHeight - bottomLimit, windowHeight - (anchor.y - GAP));
  return {
    position: 'absolute',
    left,
    bottom,
    width,
    maxHeight: Math.min(MAX_DROPDOWN_HEIGHT, spaceAbove),
  };
}
