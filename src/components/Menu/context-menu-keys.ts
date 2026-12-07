type MenuKeyHandler = (event: KeyboardEvent) => void;

type ModifierKey = 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey';

/** The platform's context-menu keys: the Menu key, or Shift+F10. */
export function isMenuKey(
  event: Pick<KeyboardEvent, 'key' | ModifierKey>,
): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;

  return event.key === 'ContextMenu'
    ? !event.shiftKey
    : event.key === 'F10' && event.shiftKey;
}

/** Each menu target's key handler, the latest one bound last. */
const handlers = new Map<Element, MenuKeyHandler[]>();
/** How many targets each document holds, to drop its listener with the last. */
const documents = new Map<Document, number>();

/**
 * One listener per document for every target, in the bubble phase on the
 * document: it runs after the page's own handlers, so a component that took
 * the key itself (`preventDefault`, as `Tree` and `Tabs` do to open their ⋮
 * menu, or `stopPropagation`) wins. The nearest target to the focused element
 * gets the key.
 */
function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || !isMenuKey(event)) return;

  for (
    let node = event.target instanceof Element ? event.target : null;
    node;
    node = node.parentElement
  ) {
    const bound = handlers.get(node);

    if (bound) {
      bound[bound.length - 1](event);

      return;
    }
  }
}

/**
 * Calls `handler` for Shift+F10 and the Menu key while focus is inside
 * `element`, unless something else handled the key. Returns the cleanup.
 */
export function bindMenuKeys(
  element: Element,
  handler: MenuKeyHandler,
): () => void {
  const doc = element.ownerDocument;
  const count = documents.get(doc) ?? 0;

  if (!count) doc.addEventListener('keydown', onKeyDown);
  documents.set(doc, count + 1);
  handlers.set(element, [...(handlers.get(element) ?? []), handler]);

  return () => {
    const left = (handlers.get(element) ?? []).filter((h) => h !== handler);

    if (left.length) handlers.set(element, left);
    else handlers.delete(element);

    const remaining = (documents.get(doc) ?? 1) - 1;

    if (remaining) {
      documents.set(doc, remaining);
    } else {
      documents.delete(doc);
      doc.removeEventListener('keydown', onKeyDown);
    }
  };
}

/**
 * Swallows the `contextmenu` a browser may also send for the menu key that
 * just opened a menu, on key down or up, at whatever element has focus by
 * then. Without it, the browser's own menu, or a target's, would open over
 * the one the key opened. A real secondary click (the right button, or
 * Ctrl+click on a Mac) is no echo, and the next pointer press ends the guard.
 * Returns the cleanup.
 */
export function swallowMenuKeyEcho(view: Window): () => void {
  const onContextMenu = (event: MouseEvent) => {
    if (event.button === 2 || event.ctrlKey) return;

    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const stop = () => {
    view.removeEventListener('contextmenu', onContextMenu, true);
    view.removeEventListener('pointerdown', stop, true);
  };

  view.addEventListener('contextmenu', onContextMenu, true);
  view.addEventListener('pointerdown', stop, true);

  return stop;
}
