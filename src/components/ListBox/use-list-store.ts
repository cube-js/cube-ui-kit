import { SelectionManager } from '@react-stately/selection';
import {
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { UNSTABLE_useFilteredListState, useListState } from 'react-stately';

import type { MultipleSelectionState } from '@react-stately/selection';
import type {
  Collection,
  FocusStrategy,
  Key,
  Node,
  SelectionBehavior,
} from '@react-types/shared';
import type { ListProps, ListState } from 'react-stately';

type Selection = 'all' | Set<Key>;

/** What the selection manager reads that changes only with the list's props. */
type SelectionConfig = Pick<
  MultipleSelectionState,
  | 'selectionMode'
  | 'disallowEmptySelection'
  | 'disabledBehavior'
  | 'disabledKeys'
>;

type StoreOptions = Pick<
  ListProps<any>,
  | 'selectedKeys'
  | 'defaultSelectedKeys'
  | 'onSelectionChange'
  | 'allowDuplicateSelectionEvents'
  | 'selectionBehavior'
>;

/** A list state that keeps its identity while focus and selection change. */
export interface ListStoreState<T> extends ListState<T> {
  subscribe: (listener: () => void) => () => void;
  /** Changes with every change of focus or selection. */
  getVersion: () => number;
}

function isSameSelection(a: Selection, b: Selection): boolean {
  if (a === 'all' || b === 'all') return a === b;
  if (a.size !== b.size) return false;

  for (const key of a) if (!b.has(key)) return false;

  return true;
}

function toSelection(keys: 'all' | Iterable<Key> | undefined): Selection {
  return keys === 'all' ? 'all' : new Set(keys);
}

/**
 * The focus and selection of one list, outside React. It answers as React
 * Stately's `useMultipleSelectionState` does, and must be kept in step with it.
 */
function createSelectionStore(initial: StoreOptions) {
  const listeners = new Set<() => void>();
  let options = initial;
  let version = 0;
  let isFocused = false;
  let focusedKey: Key | null = null;
  let childFocusStrategy: FocusStrategy | null = null;
  let selectedKeys = toSelection(
    initial.selectedKeys ?? initial.defaultSelectedKeys,
  );
  let behavior: SelectionBehavior = initial.selectionBehavior ?? 'toggle';

  const emit = () => {
    version += 1;
    for (const listener of [...listeners]) listener();
  };

  const select = (keys: Selection) => {
    selectedKeys = keys;

    // A long press switches a `replace` list to toggling until its selection
    // is empty again.
    if (
      options.selectionBehavior === 'replace' &&
      keys !== 'all' &&
      keys.size === 0
    ) {
      behavior = 'replace';
    }
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getVersion: () => version,

    /**
     * Takes the props of a committed render. Render can't write them, so a
     * controlled selection reaches the options in a second pass before paint.
     */
    commit(next: StoreOptions) {
      const previous = options;

      options = next;

      const nextBehavior = next.selectionBehavior ?? 'toggle';
      let hasChanged = false;

      if (nextBehavior !== (previous.selectionBehavior ?? 'toggle')) {
        behavior = nextBehavior;
        hasChanged = true;
      }

      if (next.selectedKeys !== undefined) {
        const keys = toSelection(next.selectedKeys);

        if (!isSameSelection(keys, selectedKeys)) {
          select(keys);
          hasChanged = true;
        }
      }

      if (hasChanged) emit();
    },

    /** The state React Aria's selection manager reads and writes. */
    createState(config: SelectionConfig): MultipleSelectionState {
      return {
        ...config,
        get selectionBehavior() {
          return behavior;
        },
        setSelectionBehavior(value) {
          if (value === behavior) return;
          behavior = value;
          emit();
        },
        get isFocused() {
          return isFocused;
        },
        setFocused(value) {
          if (value === isFocused) return;
          isFocused = value;
          emit();
        },
        get focusedKey() {
          return focusedKey;
        },
        get childFocusStrategy() {
          return childFocusStrategy;
        },
        setFocusedKey(key, strategy = 'first') {
          childFocusStrategy = strategy;
          if (key === focusedKey) return;
          focusedKey = key;
          emit();
        },
        get selectedKeys() {
          return selectedKeys;
        },
        setSelectedKeys(keys) {
          const next = keys as Selection;

          if (
            !options.allowDuplicateSelectionEvents &&
            isSameSelection(next, selectedKeys)
          ) {
            return;
          }

          if (options.selectedKeys === undefined) {
            select(next);
            emit();
          }

          options.onSelectionChange?.(next);
        },
      };
    },
  };
}

/**
 * React Aria makes a new manager for each change, so it caches `isSelectAll`
 * for the manager's life. This one outlives changes, so it must not cache, and
 * neither may the managers made from it.
 */
class LiveSelectionManager extends SelectionManager {
  constructor(
    collection: Collection<Node<unknown>>,
    state: MultipleSelectionState,
  ) {
    super(collection, state);
    Object.defineProperty(this, '_isSelectAll', {
      get: () => null,
      set: () => {},
    });
  }

  withCollection(collection: Collection<Node<unknown>>): SelectionManager {
    return new LiveSelectionManager(collection, this['state']);
  }
}

/**
 * `useListState` with focus and selection in a store. The state it returns
 * changes identity only with the collection or the list's configuration, so a
 * memoized option that subscribes to its own part (`useOptionState`) renders
 * only when that part changes.
 *
 * `derive` makes the state the list works with from the base one. It must be a
 * stable function.
 */
export function useListStore<T extends object>(
  props: ListProps<T>,
  derive: (state: ListStoreState<T>) => ListStoreState<T>,
): ListStoreState<T> {
  const {
    selectionMode = 'none',
    disallowEmptySelection = false,
    disabledBehavior = 'all',
  } = props;
  const { collection, disabledKeys } = useListState<T>({
    ...props,
    selectionMode: 'none',
    selectedKeys: undefined,
    defaultSelectedKeys: undefined,
    onSelectionChange: undefined,
  });
  const [store] = useState(() => createSelectionStore(props));

  useLayoutEffect(() => {
    store.commit(props);
  });

  const state = useMemo(() => {
    const selectionState = store.createState({
      selectionMode,
      disallowEmptySelection,
      disabledBehavior,
      disabledKeys,
    });

    return derive({
      collection,
      disabledKeys,
      selectionManager: new LiveSelectionManager(collection, selectionState),
      subscribe: store.subscribe,
      getVersion: store.getVersion,
    });
  }, [
    store,
    collection,
    disabledKeys,
    selectionMode,
    disallowEmptySelection,
    disabledBehavior,
    derive,
  ]);

  // Called for its effect: it moves focus off an option the collection drops,
  // which `useListState` does only for the focus it holds itself.
  UNSTABLE_useFilteredListState(state, null);

  // The list renders on every change: React Aria's `useSelectableCollection`
  // scrolls and restores focus in effects that expect it.
  useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);

  return state;
}

const FOCUSED = 1;
const LIST_FOCUSED = 2;
const SELECTED = 4;

/** Renders the calling option when its own focus or selection changes. */
export function useOptionState(state: ListStoreState<any>, key: Key) {
  const { selectionManager: manager } = state;
  const getSnapshot = () => {
    const isFocused = manager.focusedKey === key;

    return (
      (isFocused ? FOCUSED : 0) |
      (isFocused && manager.isFocused ? LIST_FOCUSED : 0) |
      (manager.isSelected(key) ? SELECTED : 0)
    );
  };
  const snapshot = useSyncExternalStore(
    state.subscribe,
    getSnapshot,
    getSnapshot,
  );

  return {
    isFocusedKey: (snapshot & FOCUSED) !== 0,
    isSelected: (snapshot & SELECTED) !== 0,
  };
}
