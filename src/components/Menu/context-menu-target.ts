/**
 * Marks a context-menu target: `useContextMenu` sets it on its target, and
 * `TableView` on a row with a menu. A touch long press on a marked element
 * opens its menu, and `GlobalStyles` turns iOS's own long-press callout off on
 * it. A component may also set it on a link inside a target to say the link
 * is the item itself, such as a table row's link, so the link opens the menu
 * rather than keeping the browser's (`isNativeMenuTarget`).
 */
export const CONTEXT_MENU_TARGET_ATTRIBUTE = 'data-context-menu';

/**
 * The marker's value on a target whose touch long press is the browser's
 * (`useContextMenu`'s `longPress: false`). `GlobalStyles` gives iOS's callout
 * back to it.
 */
export const NO_LONG_PRESS = 'no-long-press';

/**
 * Whether a touch long press on `origin` belongs to the browser: the nearest
 * menu target around it opted out of the long press. A target nested inside
 * that one keeps its own.
 */
export function declinesLongPress(origin: Element): boolean {
  return (
    origin
      .closest(`[${CONTEXT_MENU_TARGET_ATTRIBUTE}]`)
      ?.getAttribute(CONTEXT_MENU_TARGET_ATTRIBUTE) === NO_LONG_PRESS
  );
}

/**
 * A field you type into keeps its own menu and long press: the caret,
 * selecting, pasting. Checkboxes, radios, sliders and button inputs don't.
 */
const TEXT_FIELD = [
  'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="reset"], [type="image"], [type="file"], [type="color"], [type="hidden"])',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
].join(', ');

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
    !link.hasAttribute(CONTEXT_MENU_TARGET_ATTRIBUTE)
  );
}

/**
 * What a press that may end in a `contextmenu` found where it landed: a
 * right-button press, Ctrl+click or a touch.
 */
export interface ContextPress {
  origin: Element;
  /** Whether `origin` held selected text when the press began. */
  hadSelection: boolean;
  isTouch: boolean;
}

/**
 * Notes a press on `pointerdown`, or `null` for a press no `contextmenu`
 * follows. Read then, because a context click on macOS selects the word under
 * the pointer before its `contextmenu` fires.
 */
export function noteContextPress(event: PointerEvent): ContextPress | null {
  const isTouch = event.pointerType === 'touch';

  if (event.button !== 2 && !event.ctrlKey && !isTouch) return null;
  if (!(event.target instanceof Element)) return null;

  return {
    origin: event.target,
    hadSelection: hasSelectedTextIn(event.target),
    isTouch,
  };
}

/**
 * Whether a context gesture on `origin`, inside the menu target `target`,
 * belongs to the browser: `isNativeMenuTarget`, or text the user selected,
 * as `press` found it when the press began.
 */
export function keepsBrowserMenu(
  origin: Element,
  target: Element,
  press: ContextPress | null,
): boolean {
  const hadSelection =
    press?.origin === origin ? press.hadSelection : hasSelectedTextIn(origin);

  return hadSelection || isNativeMenuTarget(origin, target);
}

/**
 * Clears the word a macOS context click selected, once a menu opens in place
 * of the browser's: it is not the user's selection, and left in place it
 * would hand the next right-click to the browser.
 */
export function clearContextClickWord(
  origin: Element,
  press: ContextPress | null,
): void {
  if (press && !press.hadSelection && hasSelectedTextIn(origin)) {
    origin.ownerDocument.getSelection()?.removeAllRanges();
  }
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
