import { ItemElement, Key } from '@react-types/shared';
import { modAttrs, Styles } from '@tenphi/tasty';
import {
  cloneElement,
  ForwardedRef,
  forwardRef,
  isValidElement,
  ReactElement,
  ReactNode,
  RefObject,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFilter, useFocusWithin, useId, useKeyboard } from 'react-aria';
import { Section as BaseSection, useListState } from 'react-stately';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useI18n } from '../../i18n/use-i18n';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { isItemDisabled } from '../../utils/disabled-behavior';
import { hasFieldContent } from '../../utils/field-chrome';
import { splitFieldLayout } from '../../utils/field-layout';
import { useFocus } from '../../utils/interactions';
import { mergeProps } from '../../utils/merge-props';
import { isComposingKey } from '../../utils/overlay-key-propagation';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { getValidationMods } from '../../utils/resolve-validation-props';
import {
  CubeSearchInputAttributes,
  SEARCH_TEXT_SERVICES,
} from '../../utils/search-text-services';
import { wrapWithField } from '../../utils/wrap-with-field';
import {
  CubeCollectionItemProps,
  CollectionItem as Item,
} from '../CollectionItem/CollectionItem';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { CubeListBoxProps, ListBox } from '../ListBox/ListBox';
import {
  getEdgeVisibleKey,
  getNextVisibleKey,
  markKeyboardFocus,
} from '../ListBoxPopover/list-navigation';
import { searchRowStyles } from '../Menu/styled';

import { FilterListBoxInput } from './FilterListBoxInput';
import {
  FilterListBoxWrapperElement,
  SearchWrapperElement,
  StyledHeaderWithoutBorder,
} from './styled';

import type { Collection, Node } from '@react-types/shared';
import type { FieldBaseProps } from '../../types';

type FilterFn = (textValue: string, inputValue: string) => boolean;

export interface CubeFilterListBoxProps<T>
  // It sets `isFocusWithin` and `onFocusedKeyChange` on its list itself.
  extends
    Omit<
      CubeListBoxProps<T>,
      'filter' | 'isFocusWithin' | 'onFocusedKeyChange'
    >,
    FieldBaseProps<
      string | number | readonly (string | number)[] | null | undefined
    > {
  /** Placeholder text for the search input */
  searchPlaceholder?: string;
  /** Whether the search input should have autofocus */
  autoFocus?: boolean;
  /**
   * The option highlighted when the list opens, instead of the first selected
   * option: for example an action row at the top of the list, so that Enter
   * runs it rather than unchecking a selected option. The list also returns to
   * it whenever the highlighted option leaves the list (a search hides it, or
   * it is removed). While it is hidden, disabled or missing, the
   * list highlights the first selected option, else the first option.
   * Highlighting never selects or runs it.
   */
  defaultFocusedKey?: Key;
  /**
   * Custom filter function for determining if an option should be included in search results.
   * Pass `false` to disable internal filtering completely (useful for external filtering).
   */
  filter?: FilterFn | false;
  /** Label shown when the list is empty. When provided, overrides both the "No results found" and "No items" defaults. It wraps to the list's width, so a long message, or an action in it, stays in view. */
  emptyLabel?: ReactNode;
  /** Custom styles for the search input */
  searchInputStyles?: Styles;
  /**
   * Attributes for the search input, such as `enterKeyHint`, `autoCorrect` or `inputMode`.
   * They win over the search defaults: `enterKeyHint="search"`, `autoCapitalize="none"`,
   * `autoCorrect="off"` and `spellCheck={false}`.
   */
  searchInputProps?: CubeSearchInputAttributes;
  /** Whether the FilterListBox is in loading state (shows loading icon in search input) */
  isLoading?: boolean;
  /** Whether items are currently loading. Shows a loading icon in the search input suffix. */
  isLoadingItems?: boolean;
  /** Ref for accessing the search input element */
  searchInputRef?: RefObject<HTMLInputElement | null>;
  /** Whether to allow entering custom values that are not present in the predefined options */
  allowsCustomValue?: boolean;
  /** Additional modifiers for styling the FilterListBox */
  mods?: Record<string, boolean>;
  /** Custom styles for the list box */
  listBoxStyles?: Styles;

  /**
   * Callback fired when the user presses Escape key while the search input is empty.
   * Can be used by parent components (e.g. FilterPicker) to close an enclosing Dialog.
   */
  onEscape?: () => void;

  /**
   * Whether to show checkboxes for multiple selection mode.
   * This adds a checkbox icon to the left of each option.
   */
  isCheckable?: boolean;

  /**
   * Callback fired when an option is clicked but not on the checkbox area.
   * Used by FilterPicker to close the popover on non-checkbox clicks.
   */
  onOptionClick?: (key: Key) => void;

  /**
   * Props to apply to existing custom values (values that are already selected but not in the predefined options).
   */
  customValueProps?: Partial<CubeCollectionItemProps<T>>;

  /**
   * Props to apply to new custom values (values typed in the search input that are about to be added).
   * These are merged with customValueProps for new custom values.
   */
  newCustomValueProps?: Partial<CubeCollectionItemProps<T>>;

  /**
   * Controlled search value. When provided, the search input becomes controlled.
   * Use with `onSearchChange` to manage the search state externally.
   */
  searchValue?: string;

  /**
   * Callback fired when the search input value changes.
   * Use with `searchValue` for controlled search input.
   */
  onSearchChange?: (value: string) => void;

  /**
   * Pre-built collection to use instead of creating a new one.
   * Used internally by FilterPicker to avoid duplicate collection creation.
   * @internal
   */
  _internalCollection?: Collection<Node<any>>;
}

/** One array for a form field with no value: a new one is a new selection. */
const NO_KEYS: Key[] = [];

/**
 * The options as elements: a render function is called for each of `items`. An
 * element it returns without a key takes the item's, or its index.
 */
function renderItems(
  items: Iterable<any> | undefined,
  children: unknown,
): ReactNode {
  if (!items || typeof children !== 'function') return children as ReactNode;

  try {
    return Array.from(items, (item, index) => {
      const rendered: ReactNode = children(item);

      return isValidElement(rendered) && rendered.key == null
        ? cloneElement(rendered, { key: item?.key ?? index })
        : rendered;
    });
  } catch {
    // The list calls the function itself then.
    return children as unknown as ReactNode;
  }
}

/** The set itself when it has every key: a new one makes the options again. */
function addKeys(keys: Set<string>, added: string[]) {
  return added.every((key) => keys.has(key))
    ? keys
    : new Set([...keys, ...added]);
}

function hasSameKeys(a: string[], b: string[]) {
  return a.length === b.length && a.every((key, index) => key === b[index]);
}

/** Whether no other option is in view. An empty section may be. */
function isOnlyOption(collection: Collection<Node<unknown>>, key: Key) {
  for (const otherKey of collection.getKeys()) {
    if (otherKey !== key && collection.getItem(otherKey)?.type === 'item') {
      return false;
    }
  }

  return true;
}

/** Key of the section that sets the typed custom value apart from its matches. */
const CUSTOM_VALUE_SECTION_KEY = '__custom_value__';

export const FilterListBox = forwardRef(function FilterListBox<
  T extends object,
>(props: CubeFilterListBoxProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  props = useFieldProps(props, {
    valuePropsMapper: ({ value, onChange }) => {
      const fieldProps: any = {};

      if (props.selectionMode === 'multiple') {
        fieldProps.selectedKeys = value || NO_KEYS;
      } else {
        fieldProps.selectedKey = value ?? null;
      }

      fieldProps.onSelectionChange = (key: any) => {
        if (props.selectionMode === 'multiple') {
          // Handle "all" selection and array selections
          if (key === 'all') {
            onChange('all');
          } else {
            onChange(key ? (Array.isArray(key) ? key : [key]) : []);
          }
        } else {
          onChange(Array.isArray(key) ? key[0] : key);
        }
      };

      return fieldProps;
    },
  });

  const { t } = useI18n();

  let {
    qa,
    label,
    extra,
    id,
    labelStyles,
    isRequired,
    necessityIndicator,
    isInvalid,
    isValid,
    isDisabled,
    isReadOnly,
    isLoading,
    isLoadingItems,
    searchPlaceholder = t('filterListBox.searchPlaceholder', 'Search...'),
    autoFocus,
    defaultFocusedKey,
    filter,
    mods: externalMods,
    emptyLabel,
    searchInputStyles,
    searchInputProps,
    listStyles,
    optionStyles,
    sectionStyles,
    headingStyles,
    listGap,
    searchInputRef,
    listRef,
    message,
    description,
    styles,
    focusOnHover,
    shouldFocusWrap,
    labelSuffix,
    selectedKey,
    defaultSelectedKey,
    selectedKeys,
    defaultSelectedKeys,
    onSelectionChange: externalOnSelectionChange,
    allowsCustomValue = false,
    showSelectAll,
    selectAllLabel,
    header,
    footer,
    size = 'medium',
    headerStyles,
    footerStyles,
    listBoxStyles,
    items,
    children: renderChildren,
    onEscape,
    isCheckable,
    onOptionClick,
    selectionMode = 'single',
    allValueProps,
    customValueProps,
    newCustomValueProps,
    searchValue: controlledSearchValue,
    onSearchChange,
    _internalCollection,
    isReorderable = false,
    onReorder,
    onLoadMore,
    hasMore,
    isLoadingMore,
    loadMoreMargin,
    form,
  } = props;

  const children = useMemo(
    () => renderItems(items as Iterable<any> | undefined, renderChildren),
    [items, renderChildren],
  );

  // Use provided collection from FilterPicker or create our own
  // Hook call order is stable: _internalCollection is consistent per component instance
  const localCollectionState = _internalCollection
    ? { collection: _internalCollection }
    : useListState({
        children: children as any,
        items: items as any,
        selectionMode: 'none' as any,
      });

  // The keys and texts of the caller's options, those in sections included, so
  // that none is listed again as a custom value.
  const { originalKeys, originalTexts } = useMemo(() => {
    const collection = localCollectionState.collection;
    const originalKeys = new Set<string>();
    const originalTexts = new Set<string>();

    for (const key of collection.getKeys()) {
      const item = collection.getItem(key);

      if (item?.type === 'item') {
        originalKeys.add(String(key));
        originalTexts.add(item.textValue || String(item.rendered || ''));
      }
    }

    return { originalKeys, originalTexts };
  }, [localCollectionState.collection]);

  // Custom values the caller has selected now. An empty string, as an empty
  // form field may hold, is none.
  const selectedCustomKeys = useMemo(() => {
    if (!allowsCustomValue || selectedKeys === 'all') return [];

    return Array.from(
      selectedKeys ?? (selectedKey != null ? [selectedKey] : []),
      String,
    ).filter((key) => key !== '' && !originalKeys.has(key));
  }, [allowsCustomValue, selectedKeys, selectedKey, originalKeys]);

  // Custom values selected so far. One stays listed when the caller selects
  // another, and goes when the user deselects it.
  const [knownCustomKeys, setKnownCustomKeys] = useState<Set<string>>(
    new Set(),
  );
  const [lastSelectedCustomKeys, setLastSelectedCustomKeys] = useState<
    string[]
  >([]);

  // Set during render, so the options are made once and the list opens on a
  // selected custom value. Only a new selection adds one: the caller may still
  // hold a value the user just deselected.
  if (!hasSameKeys(selectedCustomKeys, lastSelectedCustomKeys)) {
    setLastSelectedCustomKeys(selectedCustomKeys);
    setKnownCustomKeys(addKeys(knownCustomKeys, selectedCustomKeys));
  }

  const customKeys = useMemo(
    () => addKeys(knownCustomKeys, selectedCustomKeys),
    [knownCustomKeys, selectedCustomKeys],
  );

  // Controlled/uncontrolled search value pattern
  const [internalSearchValue, setInternalSearchValue] = useState('');
  const isSearchControlled = controlledSearchValue !== undefined;
  const searchValue = isSearchControlled
    ? controlledSearchValue
    : internalSearchValue;

  const { contains } = useFilter({ sensitivity: 'base' });

  // Merge original children with any custom items so they persist in the list.
  // If there are selected custom values, they should appear on top with other
  // selected items (which are already sorted by the parent component, e.g. FilterPicker).
  const mergedChildren: ReactNode = useMemo(() => {
    if (!children && customKeys.size === 0) return children;

    // Selected custom values are injected by FilterListBox itself, not by the
    // parent. They must respect the search input regardless of the `filter`
    // prop — `filter={false}` only describes the parent's authority over its
    // own items. Filter them with the user-provided filter (if any) or the
    // default `contains`.
    const term = searchValue.trim();
    const localFilter: FilterFn =
      typeof filter === 'function' ? filter : contains;

    // Build React elements for custom values (kept stable via their key). A
    // value that has since arrived among the options, in a page loaded on
    // scroll, is listed once, as that option.
    const customArray = Array.from(customKeys)
      .filter((key) => !originalKeys.has(key))
      .filter((key) => !term || localFilter(key, term))
      .map((key) => (
        <Item key={key} textValue={key} {...customValueProps}>
          {key}
        </Item>
      ));

    // Identify which custom keys are currently selected so we can promote them.
    const selectedKeysSet = new Set<string>();

    if (selectionMode === 'multiple') {
      if (selectedKeys === 'all') {
        // When 'all' is selected, no custom items should be treated as selected
        // since 'all' means all available items, not custom ones
      } else {
        Array.from(selectedKeys ?? []).forEach((k) =>
          selectedKeysSet.add(String(k)),
        );
      }
    } else {
      if (selectedKey != null) selectedKeysSet.add(String(selectedKey));
    }

    const selectedCustom: ReactNode[] = [];
    const unselectedCustom: ReactNode[] = [];

    customArray.forEach((item: any) => {
      if (selectedKeysSet.has(String(item.key))) {
        selectedCustom.push(item);
      } else {
        unselectedCustom.push(item);
      }
    });

    if (!children) {
      // No original items – just return selected custom followed by the rest.
      return [...selectedCustom, ...unselectedCustom];
    }

    const originalArray = Array.isArray(children) ? children : [children];

    // Final order: selected custom items -> original array (already possibly
    // sorted by parent) -> unselected custom items.
    return [...selectedCustom, ...originalArray, ...unselectedCustom];
  }, [
    children,
    customKeys,
    originalKeys,
    selectionMode,
    selectedKey,
    selectedKeys,
    searchValue,
    filter,
    contains,
    customValueProps,
  ]);

  // The internal ListBox takes the name the search input takes. A text label is
  // copied; any other label names it by reference, so the field's `Label`
  // carries an id. A caller's own label id is kept.
  const labelId: string =
    (props.labelProps as { id?: string } | undefined)?.id ?? `${id}-label`;
  const innerAriaLabel =
    (props as any)['aria-label'] ||
    (typeof label === 'string' ? label : undefined);
  const innerAriaLabelledby = innerAriaLabel
    ? undefined
    : ((props as any)['aria-labelledby'] ??
      (hasFieldContent(label) ? labelId : undefined));

  const handleSearchChange = useCallback(
    (value: string) => {
      if (!isSearchControlled) {
        setInternalSearchValue(value);
      }
      onSearchChange?.(value);
    },
    [isSearchControlled, onSearchChange],
  );

  // Choose the text filter function: user-provided `filter` prop (if any),
  // or the default `contains` helper from `useFilter`.
  // When `filter={false}`, the parent owns filtering — we normally pass items
  // through unchanged. The exception is when `isLoadingItems` is `true`: a
  // server fetch is in flight and currently visible items are stale, so we
  // fall back to client-side `contains` to hide non-matching stale items
  // until the new items arrive.
  const textFilterFn = useMemo<FilterFn>(() => {
    if (filter === false) {
      return isLoadingItems ? contains : () => true;
    }
    return filter || contains;
  }, [filter, contains, isLoadingItems]);

  // Create a filter function for collection nodes (similar to ComboBox pattern)
  const filterFn = useCallback(
    (nodes: Iterable<any>) => {
      // Server-side filtering with no fetch in flight — items are
      // authoritative and shown as-is.
      if (filter === false && !isLoadingItems) return nodes;

      const term = searchValue.trim();

      if (!term) {
        return nodes;
      }

      // Filter nodes based on their textValue and preserve section structure
      return [...nodes]
        .map((node: any) => {
          if (node.type === 'section' && node.childNodes) {
            const filteredNodes = [...node.childNodes].filter((child: any) =>
              textFilterFn(child.textValue || '', term),
            );

            if (filteredNodes.length === 0) {
              return null;
            }

            return {
              ...node,
              childNodes: filteredNodes,
              hasChildNodes: true,
            };
          }

          return textFilterFn(node.textValue || '', term) ? node : null;
        })
        .filter(Boolean);
    },
    [filter, searchValue, textFilterFn, isLoadingItems],
  );

  // Handle custom values if allowed
  const enhancedChildren = useMemo(() => {
    let childrenToProcess = mergedChildren;

    // Handle custom values if allowed. A read-only list offers no new one: it
    // could not be picked.
    if (!allowsCustomValue || isReadOnly) return childrenToProcess;

    const term = searchValue.trim();
    if (!term) return childrenToProcess;

    // The term already names an option, by its key or its exact text.
    if (
      customKeys.has(term) ||
      originalKeys.has(term) ||
      originalTexts.has(term)
    ) {
      return childrenToProcess;
    }

    // Check if there are any items that will match the filter.
    // This determines whether we need to visually separate the custom value
    // from real items (i.e. render a divider between sections). When there
    // are no visible items, we skip the section wrapper so no divider is
    // drawn above a lone custom-value option.
    //
    // Selected custom values (from `customKeys`) are filtered by `localFilter`
    // in `mergedChildren` regardless of `filter={false}`, so this check must
    // use the same logic — otherwise we'd report "items visible" and draw a
    // divider while the actual collection only contains the custom value.
    const localFilter: FilterFn =
      typeof filter === 'function' ? filter : contains;

    const hasVisibleFilteredItems = (() => {
      for (const item of localCollectionState.collection) {
        if (item.type === 'item') {
          const textValue = item.textValue || String(item.rendered || '');
          if (textFilterFn(textValue, term)) {
            return true;
          }
        } else if (item.type === 'section' && item.childNodes) {
          for (const child of item.childNodes) {
            const textValue = child.textValue || String(child.rendered || '');
            if (textFilterFn(textValue, term)) {
              return true;
            }
          }
        }
      }

      for (const customKey of customKeys) {
        if (localFilter(customKey, term)) {
          return true;
        }
      }

      return false;
    })();

    // Create the custom option
    const customOption = (
      <Item
        key={term}
        textValue={term}
        {...mergeProps(customValueProps ?? {}, newCustomValueProps ?? {})}
      >
        {term}
      </Item>
    );

    // If there are visible filtered items, add visual separation for custom value
    if (hasVisibleFilteredItems && childrenToProcess) {
      // Check if the collection contains any sections
      // If it does, we can't wrap childrenToProcess in another section (would create nested sections)
      const hasSections = [...localCollectionState.collection].some(
        (item) => item.type === 'section',
      );

      const customValueSection = (
        <BaseSection
          key={CUSTOM_VALUE_SECTION_KEY}
          aria-label={t('filterListBox.customValue', 'Custom value')}
        >
          {customOption}
        </BaseSection>
      );

      if (hasSections) {
        // Collection has sections - just append the custom value section without wrapping
        if (Array.isArray(childrenToProcess)) {
          return [...childrenToProcess, customValueSection];
        }
        return [childrenToProcess, customValueSection];
      }

      // No sections in collection - wrap items in a section for visual separation
      const filteredItemsSection = (
        <BaseSection
          key="__filtered_items__"
          aria-label={t('filterListBox.filteredItems', 'Filtered items')}
        >
          {childrenToProcess as ItemElement<unknown>[]}
        </BaseSection>
      );

      return [filteredItemsSection, customValueSection];
    }

    // No visible filtered items, just return the custom option without sections
    if (Array.isArray(childrenToProcess)) {
      return [...childrenToProcess, customOption];
    }

    if (childrenToProcess) {
      return [childrenToProcess, customOption];
    }

    return customOption;
  }, [
    allowsCustomValue,
    isReadOnly,
    mergedChildren,
    searchValue,
    customKeys,
    originalKeys,
    originalTexts,
    localCollectionState.collection,
    customValueProps,
    newCustomValueProps,
    textFilterFn,
    filter,
    contains,
    t,
  ]);

  const fieldLayout = splitFieldLayout(props, { fillHeightOnFlex: true });

  styles = fieldLayout.styles;

  searchInputRef = useCombinedRefs(searchInputRef);
  listRef = useCombinedRefs(listRef);

  const { isFocused, focusProps } = useFocus();
  // The search input moves the list's focused option, so the option shows as
  // focused only while focus is in this component.
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const { focusWithinProps } = useFocusWithin({
    onFocusWithinChange: setIsFocusWithin,
  });

  const listBoxRef = useRef<HTMLDivElement>(null);
  // The search input points `aria-controls` and `aria-activedescendant` into
  // the list, so the list needs an id the input knows.
  const listBoxId = useId();

  // Ref to access internal ListBox state (selection manager, etc.)
  const listStateRef = useRef<any>(null);

  const setActiveOptionRef = useRef<(key: Key | null) => void>(null);

  // The option the typed text named at the last run of the effect below, and
  // whether it was the only one in view.
  const lastTypedRef = useRef<{ key: Key | null; isAlone: boolean }>({
    key: null,
    isAlone: false,
  });

  // Keeps an option focused, so the arrow keys and Enter have one to act on.
  // It runs after each render, as anything can take the focused option out of
  // view, and returns at once while that option is in view.
  useLayoutEffect(() => {
    const listState = listStateRef.current;

    // A disabled list takes focus off every option, so none is picked.
    if (!listState || isDisabled) return;

    const { selectionManager, collection } = listState;
    const { focusedKey } = selectionManager;
    const focusedNode =
      focusedKey != null ? collection.getItem(focusedKey) : null;

    // The option the typed text names: the custom value while nothing else
    // matches, or an option with that key. Once others match, the custom value
    // moves to a section of its own.
    const term = searchValue.trim();
    const termNode =
      allowsCustomValue && term ? collection.getItem(term) : null;
    const typedKey: Key | null =
      termNode?.type === 'item' &&
      termNode.parentKey !== CUSTOM_VALUE_SECTION_KEY
        ? termNode.key
        : null;
    const lastTyped = lastTypedRef.current;

    lastTypedRef.current = {
      key: typedKey,
      isAlone: typedKey != null && isOnlyOption(collection, typedKey),
    };

    // Text that names another option moves focus to it. Focus also leaves the
    // custom value once, when its first matches arrive. A custom value that
    // already had other options beside it keeps focus, as when it is picked and
    // then deselected.
    const isFocusOutdated =
      typedKey != null
        ? typedKey !== lastTyped.key && typedKey !== focusedKey
        : lastTyped.isAlone &&
          focusedKey === lastTyped.key &&
          focusedNode?.parentKey === CUSTOM_VALUE_SECTION_KEY;

    if (focusedNode?.type === 'item' && !isFocusOutdated) return;

    // The enabled options in view. Keys are compared as strings, as for the
    // selection, and the collection's own key is focused.
    const selectableKeys = new Map<string, Key>();

    for (const key of collection.getKeys()) {
      if (
        collection.getItem(key)?.type === 'item' &&
        !isItemDisabled(listState, key)
      ) {
        selectableKeys.set(String(key), key);
      }
    }

    const getSelectableKey = (key: Key | null | undefined) =>
      key != null ? selectableKeys.get(String(key)) : undefined;

    const getFirstSelectedKey = () => {
      if (selectionMode !== 'multiple') return getSelectableKey(selectedKey);
      if (!selectedKeys || selectedKeys === 'all') return undefined;

      for (const key of selectedKeys) {
        const selectableKey = getSelectableKey(key);

        if (selectableKey != null) return selectableKey;
      }
    };

    // With no option to pick, none is focused, so Enter selects nothing.
    const keyToFocus =
      selectableKeys.size === 0
        ? null
        : (typedKey ??
          getSelectableKey(defaultFocusedKey) ??
          getFirstSelectedKey() ??
          // The custom value comes last, so this is a match if there is one.
          selectableKeys.values().next().value);

    if (keyToFocus === focusedKey) return;

    // The list scrolls to an option focused as if by a key.
    markKeyboardFocus(listState);
    selectionManager.setFocusedKey(keyToFocus);
  });

  // Keyboard navigation handler for search input
  const { keyboardProps } = useKeyboard({
    onKeyDown: (e) => {
      // The input holds unfinished text while an IME composes: its keys are
      // the IME's.
      if (isComposingKey(e)) return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();

        const listState = listStateRef.current;
        if (!listState) return;

        // The collection is already filtered by React Stately via filterFn;
        // the arrow keys reach a disabled option too.
        // Wrapping from the last loaded option to the first would skip the
        // options still to load.
        const nextKey = getNextVisibleKey(
          listState,
          e.key === 'ArrowDown' ? 1 : -1,
          { wrap: shouldFocusWrap && !(onLoadMore && hasMore) },
        );

        if (nextKey != null) {
          markKeyboardFocus(listState);
          listState.selectionManager.setFocusedKey(nextKey);
          listState.scrollToFocusedOption?.();
        }
      } else if (
        e.key === 'Home' ||
        e.key === 'End' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown'
      ) {
        e.preventDefault();

        const listState = listStateRef.current;
        if (!listState) return;

        const targetKey = getEdgeVisibleKey(
          listState,
          e.key === 'Home' || e.key === 'PageUp' ? 'first' : 'last',
        );

        if (targetKey == null) return;

        markKeyboardFocus(listState);
        listState.selectionManager.setFocusedKey(targetKey);
        listState.scrollToFocusedOption?.();
      } else if (e.key === 'Enter' || (e.key === ' ' && !searchValue)) {
        const listState = listStateRef.current;

        if (!listState) return;

        const keyToSelect = listState.selectionManager.focusedKey;

        if (keyToSelect != null && isItemDisabled(listState, keyToSelect)) {
          // A disabled option the arrow keys reached picks nothing, and the
          // list stays open.
          e.preventDefault();
        } else if (keyToSelect != null) {
          e.preventDefault();
          listState.selectionManager.select(keyToSelect, e);

          if (
            e.key === 'Enter' &&
            isCheckable &&
            onEscape &&
            selectionMode === 'multiple'
          ) {
            onEscape();
          }
        }
      } else if (e.key === 'Escape') {
        if (searchValue) {
          // Clear the current search if any text is present.
          e.preventDefault();
          handleSearchChange('');
        } else {
          // Notify parent that Escape was pressed on an empty input.
          if (onEscape) {
            e.preventDefault();
            onEscape();
          }
        }
      }
    },
  });

  const mods = useMemo(
    () => ({
      ...getValidationMods({ isInvalid, isValid }),
      disabled: !!isDisabled,
      readonly: !!isReadOnly,
      focused: isFocused,
      loading: !!isLoading,
      'loading-items': !!isLoadingItems,
      searchable: true,
      prefix: !!isLoading,
      suffix: !!isLoadingItems,
      ...externalMods,
    }),
    [
      isInvalid,
      isInvalid,
      isValid,
      isDisabled,
      isReadOnly,
      isFocused,
      isLoading,
      isLoadingItems,
      externalMods,
    ],
  );

  // Handler must be defined before we render ListBox so we can pass it.
  const handleSelectionChange = (selection: any) => {
    if (allowsCustomValue) {
      // Normalize current selection into an array of string keys
      let selectedValues: string[] = [];

      if (selection != null) {
        if (Array.isArray(selection)) {
          selectedValues = selection.map(String);
        } else {
          selectedValues = [String(selection)];
        }
      }

      // Build next custom keys set based on selected values
      const nextSet = new Set<string>();

      selectedValues.forEach((val) => {
        if (val !== '' && !originalKeys.has(val)) {
          nextSet.add(val);
        }
      });

      // Update internal custom keys state
      setKnownCustomKeys(nextSet);
    }

    if (externalOnSelectionChange) {
      (externalOnSelectionChange as any)(selection);
    }
  };

  // A search shows a part of the options, and a read-only list keeps its order.
  const isListReorderable = isReorderable && !isReadOnly && !searchValue.trim();

  // Custom option click handler that ensures search input receives focus
  const handleOptionClick = (key: Key) => {
    // Focus the search input to enable keyboard navigation
    // Use setTimeout to ensure this happens after React state updates
    setTimeout(() => {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
      }
    }, 0);

    // Call the original onOptionClick if provided
    if (onOptionClick) {
      onOptionClick(key);
    }
  };

  const searchInput = (
    <SearchWrapperElement
      mods={mods}
      data-size={size}
      styles={searchRowStyles(header, headerStyles)}
    >
      {isLoading && (
        <div data-element="Prefix">
          <div data-element="InputIcon">
            {isLoading ? <LoadingIcon /> : null}
          </div>
        </div>
      )}
      <FilterListBoxInput
        {...pickBaseCustomizationProps(props)}
        {...mergeProps(SEARCH_TEXT_SERVICES, searchInputProps)}
        ref={searchInputRef}
        qa={qa || 'FilterListBox'}
        id={id}
        data-prefix={isLoading ? '' : undefined}
        data-suffix={isLoadingItems ? '' : undefined}
        type="search"
        placeholder={searchPlaceholder}
        value={searchValue}
        disabled={isDisabled}
        autoFocus={autoFocus}
        {...(autoFocus ? { 'data-autofocus': '' } : undefined)}
        styles={searchInputStyles}
        data-size={size}
        data-input-type="filterlistbox"
        role="combobox"
        aria-expanded="true"
        aria-haspopup="listbox"
        listBoxId={listBoxId}
        setActiveOptionRef={setActiveOptionRef}
        // The search input is the control the label points at, so it also
        // takes the caller's naming and the field's description and message.
        aria-label={(props as any)['aria-label']}
        aria-labelledby={(props as any)['aria-labelledby']}
        aria-describedby={(props as any)['aria-describedby']}
        aria-invalid={isInvalid || undefined}
        onChange={(e) => {
          handleSearchChange(e.target.value);
        }}
        {...keyboardProps}
        {...modAttrs(mods)}
      />
      {isLoadingItems && (
        <div data-element="Suffix">
          <LoadingIcon data-element="InputIcon" />
        </div>
      )}
    </SearchWrapperElement>
  );

  const filterListBoxField = (
    <FilterListBoxWrapperElement
      ref={ref}
      qa="FilterListBoxWrapper"
      {...modAttrs(mods)}
      styles={styles}
      {...mergeProps(focusProps, focusWithinProps)}
    >
      {header ? (
        <StyledHeaderWithoutBorder data-size={size} styles={headerStyles}>
          {header}
        </StyledHeaderWithoutBorder>
      ) : (
        <div role="presentation" />
      )}
      {searchInput}
      <ListBox
        isBare
        ref={listBoxRef}
        id={listBoxId}
        aria-label={innerAriaLabel}
        aria-labelledby={innerAriaLabelledby}
        selectedKey={selectedKey}
        defaultSelectedKey={defaultSelectedKey}
        selectedKeys={selectedKeys}
        defaultSelectedKeys={defaultSelectedKeys}
        selectionMode={selectionMode}
        isDisabled={isDisabled}
        isReadOnly={isReadOnly}
        listRef={listRef}
        stateRef={listStateRef}
        listStyles={listStyles}
        shouldFocusWrap={shouldFocusWrap}
        optionStyles={optionStyles}
        sectionStyles={sectionStyles}
        headingStyles={headingStyles}
        listGap={listGap}
        isInvalid={isInvalid}
        isValid={isValid}
        disallowEmptySelection={props.disallowEmptySelection}
        allowDuplicateSelectionEvents={props.allowDuplicateSelectionEvents}
        disabledKeys={props.disabledKeys}
        focusOnHover={focusOnHover}
        shouldUseVirtualFocus={!isListReorderable}
        isFocusWithin={isFocusWithin}
        onFocusedKeyChange={(key) => setActiveOptionRef.current?.(key)}
        showSelectAll={showSelectAll}
        selectAllLabel={selectAllLabel}
        footer={footer}
        footerStyles={footerStyles}
        mods={mods}
        styles={listBoxStyles}
        isCheckable={isCheckable}
        items={items as any}
        allValueProps={allValueProps}
        filter={filterFn}
        emptyLabel={
          emptyLabel !== undefined
            ? emptyLabel
            : searchValue.trim()
              ? t('filterListBox.noResults', 'No results found')
              : t('filterListBox.noItems', 'No items')
        }
        isReorderable={isListReorderable}
        onReorder={onReorder}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        loadMoreMargin={loadMoreMargin}
        onSelectionChange={handleSelectionChange}
        onEscape={onEscape}
        onOptionClick={handleOptionClick}
      >
        {enhancedChildren as any}
      </ListBox>
    </FilterListBoxWrapperElement>
  );

  return wrapWithField<Omit<CubeFilterListBoxProps<T>, 'children'>>(
    filterListBoxField,
    {
      ...props,
      ...fieldLayout.field,
      labelProps: { ...props.labelProps, id: labelId },
    },
  );
}) as unknown as (<T>(
  props: CubeFilterListBoxProps<T> & { ref?: ForwardedRef<HTMLDivElement> },
) => ReactElement) & { Item: typeof Item; Section: typeof BaseSection };

FilterListBox.Item = Item;

FilterListBox.Section = BaseSection;
