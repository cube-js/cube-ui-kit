import { focusSafely } from '@react-aria/interactions';
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { isItemDisabled } from '../../utils/disabled-behavior';

import type { Key } from '@react-types/shared';
import type { FocusEvent, MutableRefObject, RefObject } from 'react';
import type { ListState } from 'react-stately';

interface DefaultFocusKeyOptions {
  /** The list's `autoFocus`. */
  autoFocus?: boolean;
  /** The option to focus first, instead of the first selected one. */
  defaultFocusedKey?: Key;
  /** Whether the row with the empty label shows. */
  hasEmptyRow: boolean;
  /** The list element. */
  listRef: RefObject<HTMLElement | null>;
  /** Whether DOM focus stays outside the list, which then never takes it. */
  shouldUseVirtualFocus?: boolean;
  /** Marked as keyboard navigation, so the list scrolls to an option it autofocuses. */
  lastFocusSourceRef: MutableRefObject<'keyboard' | 'mouse' | 'other'>;
}

/**
 * The collection's own key for the option `key` names, while the user can
 * select it. Keys are compared as strings, as for the selection.
 */
function findDefaultFocusKey<T>(
  state: ListState<T>,
  key: Key | undefined,
): Key | null {
  if (key == null) return null;

  for (const candidate of state.collection.getKeys()) {
    if (
      String(candidate) === String(key) &&
      state.collection.getItem(candidate)?.type === 'item' &&
      !isItemDisabled(state, candidate)
    ) {
      return candidate;
    }
  }

  return null;
}

/**
 * Focuses the option `defaultFocusedKey` names, instead of the first selected
 * one, wherever the list picks its first focus: when it autofocuses, and when
 * focus enters it with no option focused (Tab or Shift+Tab lands on the list
 * itself). While that option is disabled or missing, React Aria's own pick
 * stands.
 *
 * Also autofocuses a list that is empty when it mounts, once. React Aria
 * focuses it again after every render until it has an option, so Tab could not
 * leave it (https://github.com/adobe/react-spectrum/issues/9803). Drop that
 * part once React Aria fixes it.
 *
 * Returns the `autoFocus` to hand `useListBox` and the props to merge before
 * its list props, so this `onFocus` runs before React Aria's, and the props of the
 * empty row.
 */
export function useDefaultFocusKey<T>(
  state: ListState<T>,
  {
    autoFocus,
    defaultFocusedKey,
    hasEmptyRow,
    listRef,
    shouldUseVirtualFocus,
    lastFocusSourceRef,
  }: DefaultFocusKeyOptions,
) {
  // React Aria's autofocus focuses the first selected option. When the named
  // option can be selected, the list takes the autofocus over. Decided at
  // mount, as React Aria reads `autoFocus` once.
  const [autoFocusKey] = useState(() =>
    autoFocus ? findDefaultFocusKey(state, defaultFocusedKey) : null,
  );
  const hasOptions = state.collection.size > 0;
  const [isEmptyAtMount] = useState(
    () => !!autoFocus && !shouldUseVirtualFocus && !hasOptions,
  );

  // What React Aria's autofocus does, for the named option. Marked as keyboard
  // navigation so the list scrolls to it however it opened, as React Aria
  // scrolls to its own.
  const isScrollMarkedRef = useRef(false);

  const focusAutoFocusKey = useEffectEvent((key: Key) => {
    isScrollMarkedRef.current = true;
    lastFocusSourceRef.current = 'keyboard';
    state.selectionManager.setFocused(true);
    state.selectionManager.setFocusedKey(key);
  });

  useEffect(() => {
    if (autoFocusKey != null) focusAutoFocusKey(autoFocusKey);
  }, [autoFocusKey]);

  const focusList = useEffectEvent(() => {
    state.selectionManager.setFocused(true);
    if (listRef.current) focusSafely(listRef.current);
  });

  useEffect(() => {
    if (isEmptyAtMount) focusList();
  }, [isEmptyAtMount]);

  // The first options to arrive get the focus React Aria's autofocus would
  // give them, unless the user has moved it out of the list since. A control
  // in the empty row that had focus as the row went, such as a button that
  // loads the options, hands its focus to the list too. Focus on the page then
  // means that nothing took it since. Read in a layout effect: a `FocusScope`
  // around the list moves lost focus to its first control a frame later.
  const isAwaitingOptionsRef = useRef(isEmptyAtMount);
  const isEmptyRowFocusedRef = useRef(false);

  const keepFocusInList = useEffectEvent(() => {
    const { selectionManager } = state;
    const isFocusRemoved =
      isEmptyRowFocusedRef.current &&
      !hasEmptyRow &&
      document.activeElement === document.body;

    if (isFocusRemoved) isEmptyRowFocusedRef.current = false;
    else if (!hasOptions || !selectionManager.isFocused) return;

    const selectedKey = [...selectionManager.selectedKeys].find((key) =>
      selectionManager.canSelectItem(key),
    );

    if (selectedKey != null) focusAutoFocusKey(selectedKey);
    else focusList();
  });

  useLayoutEffect(() => {
    if (!isAwaitingOptionsRef.current) return;

    if (hasOptions) isAwaitingOptionsRef.current = false;
    keepFocusInList();
  }, [hasOptions, hasEmptyRow]);

  // The render that focuses the option runs ListBox's scroll effect, a layout
  // effect, before this one. The mark comes down then, so a later pointer move
  // with `focusOnHover` isn't scrolled to as keyboard navigation.
  const { focusedKey } = state.selectionManager;

  useEffect(() => {
    if (!isScrollMarkedRef.current || focusedKey == null) return;

    isScrollMarkedRef.current = false;
    lastFocusSourceRef.current = 'other';
  }, [focusedKey, lastFocusSourceRef]);

  // React Aria picks the first selected option for focus that enters the list
  // with none focused. With the named one already focused, it focuses that one
  // instead, as the option to return to.
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    const { selectionManager } = state;

    if (
      e.target !== e.currentTarget ||
      selectionManager.isFocused ||
      selectionManager.focusedKey != null
    ) {
      return;
    }

    const key = findDefaultFocusKey(state, defaultFocusedKey);

    if (key != null) selectionManager.setFocusedKey(key);
  };

  return {
    autoFocus: autoFocusKey == null && !isEmptyAtMount ? autoFocus : false,
    focusProps: { onFocus },
    // React sends no blur when it removes a focused element, so the ref still
    // says so once the row is gone.
    emptyRowProps: {
      onFocus: () => {
        isEmptyRowFocusedRef.current = true;
      },
      onBlur: () => {
        isEmptyRowFocusedRef.current = false;
      },
    },
  };
}
