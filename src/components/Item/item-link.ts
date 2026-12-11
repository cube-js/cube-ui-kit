import {
  isMac,
  openLink,
  shouldClientNavigate,
  useGlobalListeners,
} from '@react-aria/utils';
import { HTMLAttributeReferrerPolicy, PointerEvent, useRef } from 'react';

import { parseTo } from '../../hooks/use-action';
import {
  isExternalUrl,
  normalizeNavigationUrl,
} from '../../providers/navigation-url';
import { useNavigation } from '../../providers/use-navigation';

import type {
  NavigateLike,
  NavigateOptions,
  To,
} from '../../providers/navigation.types';

/**
 * Native link rows shared by `Menu.Item`, `CommandMenu.Item` and
 * `SearchComboBox.Item`: how an item's `to` or `href` is read, the `href` its
 * row anchor renders, and how an activation follows it.
 */

/** The keys that give a link gesture of the browser's own: tab, window, download. */
export interface LinkModifiers {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/**
 * The keys a browser reads on a link: Cmd or Ctrl for a new tab, Shift for a
 * new window and Alt for a download. Ctrl on macOS isn't one: with a click it
 * opens the context menu, and with Enter the link would load in this tab.
 */
export function getLinkModifiers(event: LinkModifiers): LinkModifiers {
  return {
    ctrlKey: event.ctrlKey && !isMac(),
    metaKey: event.metaKey,
    altKey: event.altKey,
    shiftKey: event.shiftKey,
  };
}

/** An activation the browser would follow natively rather than in place. */
export function hasLinkModifier(event: LinkModifiers): boolean {
  const { ctrlKey, metaKey, altKey, shiftKey } = getLinkModifiers(event);

  return ctrlKey || metaKey || altKey || shiftKey;
}

const SAME_CONTEXT_TARGETS = new Set(['', '_self', '_parent', '_top']);

/**
 * Whether following a link with `event`'s modifiers leaves the user on this
 * page: a modifier key, or the link's own `target` or `download`, has the
 * browser open it in another tab or window, or download it.
 */
export function opensElsewhere(
  link: { target?: string; download?: boolean | string },
  event: LinkModifiers,
): boolean {
  return (
    hasLinkModifier(event) ||
    (link.target != null && !SAME_CONTEXT_TARGETS.has(link.target)) ||
    (link.download != null && link.download !== false)
  );
}

/**
 * A `SearchComboBox.Item`'s destination, kept under a private key on its
 * collection node. React Aria treats an item with `href` as a link that can't
 * be selected, and the search field still selects it, so the destination stays
 * out of the props React Aria and the value-holding lists read.
 */
export const ITEM_LINK = Symbol('Item link');

/** What a `SearchComboBox.Item` keeps under `ITEM_LINK` for its row. */
export interface ItemLinkData extends ResolvedItemLink {
  navigationOptions?: NavigateOptions;
  target?: string;
  rel?: string;
  download?: boolean | string;
  ping?: string;
  referrerPolicy?: HTMLAttributeReferrerPolicy;
  hrefLang?: string;
}

export interface ItemLinkProps {
  to?: To;
  href?: string;
  target?: string;
  rel?: string;
}

/**
 * An item's destination as the URL parser reads it: a blank `to` or `href`
 * counts as an empty one, an empty `to` as none, an empty `href` as the current
 * document, and a `!` prefix on `to` as a new tab.
 */
export function normalizeItemLink(props: ItemLinkProps) {
  const { newTab } = parseTo(props.to);
  const to =
    typeof props.to === 'string' ? normalizeNavigationUrl(props.to) : props.to;
  const href =
    typeof props.href === 'string'
      ? normalizeNavigationUrl(props.href)
      : props.href;

  return {
    to,
    href,
    isCurrentDocument: to == null && href === '',
    isLink: to !== '' && (to != null || href != null),
    target: newTab ? '_blank' : props.target,
    rel: newTab ? (props.rel ?? 'noopener noreferrer') : props.rel,
  };
}

export type ResolvedItemLink = ReturnType<typeof resolveItemLink>;

/** Where an item's link leads, read without the navigation adapter. */
export function resolveItemLink(
  to: To | undefined,
  href: string | undefined,
  isCurrentDocument = false,
) {
  const { cleanTo: parsedTo, nativeRoute } = parseTo(to);
  const cleanTo =
    to != null
      ? parsedTo
      : isCurrentDocument
        ? ''
        : typeof href === 'string'
          ? normalizeNavigationUrl(href)
          : href;

  return {
    cleanTo,
    nativeRoute,
    isCurrentDocument,
    isExternal: typeof cleanTo === 'string' && isExternalUrl(cleanTo),
  };
}

export interface ItemLinkNavigation {
  navigate: NavigateLike;
  isDefault: boolean;
}

/**
 * The `href` a link row's anchor renders, and the adapter that routes it.
 */
export function useItemLink(
  link: ResolvedItemLink,
  navigationOptions?: NavigateOptions,
) {
  const { navigate, resolvedHref, isDefault } = useNavigation(
    link.isExternal ? '.' : link.cleanTo || '.',
    { relative: navigationOptions?.relative },
  );
  const href =
    link.isCurrentDocument || (link.nativeRoute && link.cleanTo === '')
      ? ''
      : link.isExternal
        ? String(link.cleanTo)
        : resolvedHref;

  return { href, navigation: { navigate, isDefault } };
}

/**
 * Follows the link `anchor` renders as a click with `event`'s modifiers would.
 * A same-tab route in the app goes through the navigation adapter; anything
 * else (a new tab, another site, a download, an `@` route, no adapter) opens
 * natively. A click the anchor itself received keeps the browser's own default
 * for that, so it opens once.
 */
export function followItemLink(
  anchor: HTMLAnchorElement,
  event: LinkModifiers & {
    target?: EventTarget | null;
    preventDefault?: () => void;
  },
  link: ResolvedItemLink,
  navigation: ItemLinkNavigation,
  navigationOptions?: NavigateOptions,
) {
  const modifiers = getLinkModifiers(event);

  if (
    shouldClientNavigate(anchor, modifiers) &&
    !navigation.isDefault &&
    !link.isCurrentDocument &&
    !link.nativeRoute &&
    !link.isExternal
  ) {
    event.preventDefault?.();
    if (link.cleanTo !== undefined)
      navigation.navigate(link.cleanTo, navigationOptions);
  } else if (
    !(event.target instanceof Element) ||
    !anchor.contains(event.target)
  ) {
    // A clone, so the opening click reaches neither the row's handlers nor
    // React Aria's. `openLink` gives WebKit and Firefox the modifiers they
    // read from a script's click.
    openLink(anchor.cloneNode(false) as HTMLAnchorElement, modifiers, false);
  }
}

/** Any modifier key: a pointer gesture the browser handles on a link. */
function hasPointerModifier(event: LinkModifiers) {
  return event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
}

/**
 * Keeps a modified pointer press on a link row from starting the row's own
 * press: the browser opens the link natively, and the row neither activates
 * nor selects. React Aria acts on any release over the row, so the release of
 * a skipped press is skipped too.
 */
export function useModifiedLinkPress<T extends Element>(
  isLink: boolean,
  onPointerDown?: (event: PointerEvent<T>) => void,
  onPointerUp?: (event: PointerEvent<T>) => void,
) {
  const skippedPointerUp = useRef<globalThis.PointerEvent | null>(null);
  const { addGlobalListener, removeAllGlobalListeners } = useGlobalListeners();

  return {
    onPointerDown(event: PointerEvent<T>) {
      skippedPointerUp.current = null;
      removeAllGlobalListeners();
      // A modified native gesture must not start Aria's delayed-click fallback.
      // Ctrl counts on macOS too: there it opens the link's context menu.
      if (isLink && hasPointerModifier(event)) {
        const pointerId = event.pointerId;
        const ownerDocument = event.currentTarget.ownerDocument;
        const recordSkippedUp = (up: globalThis.PointerEvent) => {
          if (up.pointerId !== pointerId) return;
          skippedPointerUp.current = up;
          removeAllGlobalListeners();
        };
        const clearSkippedUp = (cancel: globalThis.PointerEvent) => {
          if (cancel.pointerId !== pointerId) return;
          skippedPointerUp.current = null;
          removeAllGlobalListeners();
        };
        addGlobalListener(ownerDocument, 'pointerup', recordSkippedUp, true);
        addGlobalListener(ownerDocument, 'pointercancel', clearSkippedUp, true);
        return;
      }
      onPointerDown?.(event);
    },
    onPointerUp(event: PointerEvent<T>) {
      if (skippedPointerUp.current === event.nativeEvent) {
        skippedPointerUp.current = null;
        return;
      }
      if (isLink && hasPointerModifier(event)) return;
      onPointerUp?.(event);
    },
  };
}
