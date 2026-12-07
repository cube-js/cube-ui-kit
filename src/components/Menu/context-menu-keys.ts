/**
 * What a target does with a menu key: the function that opens its menu, or
 * `null` when the key is not its to take (the browser's own menu belongs
 * there, or the target has no menu for the focused element).
 */
type MenuKeyHandler = (event: KeyboardEvent) => (() => void) | null;

type ModifierKey = 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey';

/** How long after the key's release its `contextmenu` may still arrive. */
const ECHO_WINDOW = 100;

/** The platform's context-menu keys: the Menu key, or Shift+F10. */
export function isMenuKey(
  event: Pick<KeyboardEvent, 'key' | ModifierKey>,
): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;

  return event.key === 'ContextMenu'
    ? !event.shiftKey
    : event.key === 'F10' && event.shiftKey;
}

/** Each menu target's key handler. */
const handlers = new Map<Element, MenuKeyHandler>();
/** How many targets each document holds, to drop its listener with the last. */
const documents = new Map<Document, number>();

/**
 * One capture listener per document for every target. The nearest target to
 * the focused element that has a menu for it gets the key; one that declines
 * passes it to the target around it, as a right-click's `contextmenu` bubbles
 * on. It decides only once the page's own handlers have run, so a component
 * that took the key (`takeMenuKey`, as `Tree`, `Tabs` and `ItemButton` do to
 * open their ⋮ menu) wins. A handler that only stopped propagation, as React
 * Aria's `onKeyDown` does by default, has not.
 */
function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || !isMenuKey(event)) return;

  let openMenu: (() => void) | null = null;

  for (
    let node = event.target instanceof Element ? event.target : null;
    node && !openMenu;
    node = node.parentElement
  ) {
    openMenu = handlers.get(node)?.(event) ?? null;
  }

  if (!openMenu) return;

  const view = (event.target as Element).ownerDocument.defaultView;

  // From now on: the browser may send its own `contextmenu` for the key while
  // the page's handlers still run. The guard stays when a handler takes the
  // key, as it then opens a menu of its own.
  if (view) swallowMenuKeyEcho(view);

  const open = openMenu;

  setTimeout(() => {
    if (!event.defaultPrevented) open();
  });
}

/**
 * Asks `handler` about Shift+F10 and the Menu key while focus is inside
 * `element`. Returns the cleanup.
 */
export function bindMenuKeys(
  element: Element,
  handler: MenuKeyHandler,
): () => void {
  const doc = element.ownerDocument;
  const count = documents.get(doc) ?? 0;

  if (!count) doc.addEventListener('keydown', onKeyDown, true);
  documents.set(doc, count + 1);
  handlers.set(element, handler);

  return () => {
    if (handlers.get(element) === handler) handlers.delete(element);

    const remaining = (documents.get(doc) ?? 1) - 1;

    if (remaining) {
      documents.set(doc, remaining);
    } else {
      documents.delete(doc);
      doc.removeEventListener('keydown', onKeyDown, true);
    }
  };
}

/**
 * Takes a menu key for a component's own menu, from the handler that opens
 * it: the hook's targets leave the key alone, and the `contextmenu` a browser
 * may also send for it opens nothing over the menu.
 */
export function takeMenuKey(
  event: Pick<KeyboardEvent, 'preventDefault' | 'target'>,
): void {
  event.preventDefault();

  const view = (event.target as Node | null)?.ownerDocument?.defaultView;

  if (view) swallowMenuKeyEcho(view);
}

/**
 * Swallows the `contextmenu` a browser may also send for a menu key that
 * opens a menu, on the key's press or its release, at whatever element has
 * focus by then. Without it, the browser's own menu, or a target's, would open
 * over the one the key opened. A real secondary click (the right button, or
 * Ctrl+click on a Mac) is no echo.
 *
 * It ends after the first echo, at the next pointer press, or shortly after
 * the key's release, so it never outlives the key. Returns the cleanup.
 */
function swallowMenuKeyEcho(view: Window): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const stop = () => {
    clearTimeout(timer);
    view.removeEventListener('contextmenu', onContextMenu, true);
    view.removeEventListener('pointerdown', stop, true);
    view.removeEventListener('keyup', onKeyUp, true);
  };

  function onContextMenu(event: MouseEvent) {
    if (event.button === 2 || event.ctrlKey) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    stop();
  }

  function onKeyUp(event: KeyboardEvent) {
    if (event.key !== 'ContextMenu' && event.key !== 'F10') return;

    clearTimeout(timer);
    timer = setTimeout(stop, ECHO_WINDOW);
  }

  view.addEventListener('contextmenu', onContextMenu, true);
  view.addEventListener('pointerdown', stop, true);
  view.addEventListener('keyup', onKeyUp, true);

  return stop;
}
