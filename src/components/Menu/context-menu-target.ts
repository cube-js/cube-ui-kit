/**
 * Marks an element whose right-click, touch long press and menu keys open its
 * context menu. `useContextMenu` sets it on its target; a component may set it
 * on a link inside a target to say the link is the item itself, such as a
 * table row's link, so the link opens the menu too. `GlobalStyles` turns iOS's
 * own long-press callout off on it.
 */
export const TOUCH_CONTEXT_MENU_ATTRIBUTE = 'data-context-menu';

/** A text field keeps its own menu and long press: the caret, selecting, pasting. */
const TEXT_FIELD =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/**
 * Whether a context gesture on `origin` belongs to the browser rather than to
 * the menu of `target`, the menu target it happened in:
 *
 * - a text field, for its caret, selection and paste;
 * - a link inside the target, for "Open in new tab" and "Copy link", unless
 *   the link is marked as a menu target itself (the target, or a row's own
 *   link).
 *
 * Selected text is the third case, checked apart with `hasSelectedTextIn`:
 * it has to be read before a context click, which selects a word on macOS.
 */
export function isNativeMenuTarget(origin: Element, target: Element): boolean {
  if (origin.closest(TEXT_FIELD)) return true;

  const link = origin.closest('a[href]');

  return (
    !!link &&
    target.contains(link) &&
    !link.hasAttribute(TOUCH_CONTEXT_MENU_ATTRIBUTE)
  );
}

/**
 * Whether `element` holds text the user selected, which the browser copies on
 * its own. `intersectsNode` rather than `containsNode(element, true)`: a
 * selection that lies inside `element` makes it an ancestor of both ends,
 * which counts as neither contained nor partially contained.
 */
export function hasSelectedTextIn(element: Element): boolean {
  const selection = element.ownerDocument.getSelection();

  if (!selection || selection.isCollapsed) return false;

  for (let index = 0; index < selection.rangeCount; index++) {
    if (selection.getRangeAt(index).intersectsNode(element)) return true;
  }

  return false;
}
