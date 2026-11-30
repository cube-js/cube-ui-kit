/**
 * The target of the last pointer press, per document.
 *
 * React Aria keeps a pressed trigger's tooltip closed until the pointer comes
 * back, and a tooltip that only appears once the press has changed the layout
 * (a button turning to its loading state, which can disable it and drop its
 * focus) needs the same answer: whether the pointer resting on it pressed it.
 * Focus can't tell: a press can move it elsewhere, and a menu item takes it on
 * hover alone.
 */
const lastPressTargets = new WeakMap<Document, Node | null>();

/** Starts recording presses on the document, once per document. */
export function trackPresses(doc: Document) {
  if (lastPressTargets.has(doc)) return;

  lastPressTargets.set(doc, null);
  doc.addEventListener(
    'pointerdown',
    (event) => lastPressTargets.set(doc, event.target as Node | null),
    { capture: true, passive: true },
  );
}

/**
 * Whether the last press landed in the element. It stays true until the next
 * press anywhere, so a pointer that pressed, left and came back still counts
 * as pressing; that only keeps a tooltip closed, as before this record.
 */
export function isLastPressIn(element: Element): boolean {
  const target = lastPressTargets.get(element.ownerDocument);

  return !!target && element.contains(target);
}
