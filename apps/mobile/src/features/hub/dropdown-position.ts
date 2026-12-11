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

  if (!anchor) {
    return {
      position: 'absolute',
      left: 16,
      right: 16,
      top: topLimit + 40,
      maxHeight: Math.max(
        MIN_DROPDOWN_HEIGHT,
        Math.min(MAX_DROPDOWN_HEIGHT, bottomLimit - topLimit - 40),
      ),
    };
  }

  const width = Math.min(Math.max(anchor.width, 200), windowWidth - MIN_MARGIN * 2);
  const left = Math.min(Math.max(anchor.x, MIN_MARGIN), windowWidth - MIN_MARGIN - width);
  const spaceBelow = bottomLimit - (anchor.y + anchor.height + GAP);
  const spaceAbove = Math.min(anchor.y - GAP, bottomLimit) - topLimit;

  if (spaceBelow >= 200 || spaceBelow >= spaceAbove) {
    const maxHeight = Math.max(
      MIN_DROPDOWN_HEIGHT,
      Math.min(MAX_DROPDOWN_HEIGHT, Math.max(0, spaceBelow)),
    );
    const top = Math.max(
      topLimit,
      Math.min(anchor.y + anchor.height + GAP, bottomLimit - maxHeight),
    );
    return { position: 'absolute', left, top, width, maxHeight };
  }

  const maxHeight = Math.max(
    MIN_DROPDOWN_HEIGHT,
    Math.min(MAX_DROPDOWN_HEIGHT, Math.max(0, spaceAbove)),
  );
  const bottom = Math.max(windowHeight - bottomLimit, windowHeight - (anchor.y - GAP));
  return { position: 'absolute', left, bottom, width, maxHeight };
}
