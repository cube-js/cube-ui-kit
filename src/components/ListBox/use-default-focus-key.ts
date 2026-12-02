import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { isItemDisabled } from '../../utils/disabled-behavior';

import type { Key } from '@react-types/shared';
import type { FocusEvent, MutableRefObject } from 'react';
import type { ListState } from 'react-stately';

interface DefaultFocusKeyOptions {
  /** The list's `autoFocus`. */
  autoFocus?: boolean;
  /** The option to focus first, instead of the first selected one. */
  defaultFocusedKey?: Key;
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
 * Returns the `autoFocus` to hand `useListBox` and the props to merge before
 * its list props, so this `onFocus` runs before React Aria's.
 */
export function useDefaultFocusKey<T>(
  state: ListState<T>,
  { autoFocus, defaultFocusedKey, lastFocusSourceRef }: DefaultFocusKeyOptions,
) {
  // React Aria's autofocus focuses the first selected option. When the named
  // option can be selected, the list takes the autofocus over. Decided at
  // mount, as React Aria reads `autoFocus` once.
  const [autoFocusKey] = useState(() =>
    autoFocus ? findDefaultFocusKey(state, defaultFocusedKey) : null,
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
    autoFocus: autoFocusKey == null ? autoFocus : false,
    focusProps: { onFocus },
  };
}
