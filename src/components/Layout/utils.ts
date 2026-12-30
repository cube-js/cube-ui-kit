import type { Side } from './LayoutContext';

/**
 * Clamps a size value within min/max constraints.
 * Handles both number and string constraint values (only numbers are applied).
 */
export function clampSize(
  value: number,
  minSize?: number | string,
  maxSize?: number | string,
  naturalMax?: number,
): number {
  let result = value;

  let effectiveMax: number | undefined;

  if (typeof maxSize === 'number') {
    effectiveMax = maxSize;
  }

  if (naturalMax != null && naturalMax >= 0) {
    effectiveMax =
      effectiveMax != null ? Math.min(effectiveMax, naturalMax) : naturalMax;
  }

  if (effectiveMax != null) {
    result = Math.min(effectiveMax, result);
  }

  if (typeof minSize === 'number') {
    result = Math.max(minSize, result);
  }

  return Math.max(result, 0);
}

/** What a panel takes from its Layout. One that takes no space claims nothing. */
export interface PanelClaim {
  /**
   * What a fixed panel asks for, whatever it got, or the current size of one
   * the user can resize.
   */
  size: number;
  /** The size it never goes below. */
  min: number;
  /** The user can't resize it, so only the lack of room makes it smaller. */
  isFixed: boolean;
}

/**
 * The largest size a panel can have in `space`, the room its Layout has for
 * both panels. `fixedSize` is what the panel itself asks for when it is a fixed
 * one that pushes the content, or else 0.
 *
 * The result depends on what a fixed panel asks for, never on what it got, so
 * two panels can't keep changing each other's limit. Two fixed panels that
 * don't fit share the space in proportion to what they ask for. A resizable
 * panel gives way to a fixed one, down to its minimum.
 */
export function getPanelRoom(
  space: number,
  fixedSize: number,
  opposite: PanelClaim | undefined,
): number {
  if (!opposite) return Math.max(0, space);

  const oppositeRoom = opposite.isFixed
    ? Math.round((space * opposite.size) / (fixedSize + opposite.size))
    : space - fixedSize;
  const oppositeSize = clampSize(
    opposite.size,
    opposite.min,
    undefined,
    Math.max(0, oppositeRoom),
  );

  return Math.max(0, space - oppositeSize);
}

const OPPOSITE_SIDES: Record<Side, Side> = {
  left: 'right',
  right: 'left',
  top: 'bottom',
  bottom: 'top',
};

export function getOppositeSide(side: Side): Side {
  return OPPOSITE_SIDES[side];
}

/**
 * Resolves a CSS size value (string or number) to pixels.
 * Supports `px` values and percentages (resolved against containerSize).
 * Returns undefined for values that can't be resolved in JS (e.g. `50vw`, `min(...)`, etc.).
 */
export function resolveCssSize(
  value: string | number | undefined,
  containerSize: number,
): number | undefined {
  if (value == null) return undefined;

  if (typeof value === 'number') return value;

  const trimmed = value.trim();

  if (trimmed.endsWith('px')) {
    const num = parseFloat(trimmed);
    return Number.isFinite(num) ? num : undefined;
  }

  if (trimmed.endsWith('%')) {
    const percent = parseFloat(trimmed);
    return Number.isFinite(percent)
      ? (percent / 100) * containerSize
      : undefined;
  }

  const num = parseFloat(trimmed);
  if (String(num) === trimmed && Number.isFinite(num)) return num;

  return undefined;
}
