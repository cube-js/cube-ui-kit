/**
 * What the pointer that last pressed is still on, per document.
 *
 * React Aria keeps a pressed trigger's tooltip closed until the pointer leaves
 * it, and a tooltip that only appears once the press has changed the layout (a
 * button turning to its loading state, which can disable it and drop its
 * focus) needs the same answer: whether the pointer resting on it pressed it.
 * Focus can't tell: a press can move it elsewhere, and a menu item takes it on
 * hover alone.
 *
 * A press records its event path, and every element the pointer moves over
 * trims it to the nodes the two paths share, so an element counts as pressed
 * until the pointer leaves it. The path also survives the pressed node being
 * replaced, such as an icon swapped for a spinner, and a press in a shadow
 * root.
 */
const pressedPaths = new WeakMap<Document, EventTarget[]>();

/** Starts recording presses on the document, once per document. */
export function trackPresses(doc: Document) {
  if (pressedPaths.has(doc)) return;

  const options = { capture: true, passive: true };

  pressedPaths.set(doc, []);
  doc.addEventListener(
    'pointerdown',
    (event) => pressedPaths.set(doc, event.composedPath()),
    options,
  );
  doc.addEventListener(
    'pointerover',
    (event) => {
      const pressed = pressedPaths.get(doc);

      if (!pressed?.length) return;

      const over = event.composedPath();

      pressedPaths.set(
        doc,
        pressed.filter((node) => over.includes(node)),
      );
    },
    options,
  );
}

/** Whether the pointer pressed the element and has not left it since. */
export function isLastPressIn(element: Element): boolean {
  return pressedPaths.get(element.ownerDocument)?.includes(element) ?? false;
}
