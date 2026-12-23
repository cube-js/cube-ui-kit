import { CollectionChildren, FocusableRefValue } from '@react-types/shared';
import { ContainerStyleProps, Styles, tasty } from '@tenphi/tasty';
import {
  ForwardedRef,
  forwardRef,
  ReactElement,
  ReactNode,
  RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FocusScope, Key, mergeProps, Placement, useLabel } from 'react-aria';
import { Section as BaseSection, ListState, useListState } from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { useTriggerDescription } from '../../hooks/use-trigger-description';
import { useWarn } from '../../hooks/use-warn';
import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { filterComponentBaseProps } from '../../utils/component-base-props';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { isTextOnly } from '../../utils/is-text-only';
import { TRIGGER_TOOLTIP_WARNING } from '../../utils/legacy-tooltip';
import { allowTriggerKeysToPropagate } from '../../utils/overlay-key-propagation';
import { PICKER_POPOVER_WIDTH } from '../../utils/popover-width';
import {
  getReadOnlyTriggerMods,
  READ_ONLY_TRIGGER_STYLES,
} from '../../utils/read-only-trigger';
import { getValidationTheme } from '../../utils/resolve-validation-props';
import { processSelectionArray } from '../../utils/selection';
import { mergeStyleLayers } from '../../utils/styles';
import { wrapWithField } from '../../utils/wrap-with-field';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import {
  CubeFilterListBoxProps,
  FilterListBox,
} from '../FilterListBox/FilterListBox';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { CubeItemProps, ItemGridActionsProps } from '../Item/Item';
import { ItemAction } from '../ItemAction/ItemAction';
import { CubeItemButtonProps, ItemButton } from '../ItemButton/ItemButton';
import { ListBox } from '../ListBox/ListBox';
import { Text } from '../Text/Text';
import { deriveCheckedSets, toOrderedKeys } from '../Tree/checked-keys';
import {
  buildTreeIndex,
  getTreeAncestorKeys,
  getTreeNodeText,
} from '../Tree/tree-index';
import { TriggerActions, TriggerIcon } from '../TriggerActions/TriggerActions';
import { getValidationIcon } from '../ValidationIndicator/ValidationIndicator';

import { FilterTree } from './FilterTree';

import type {
  PointerType,
  KeyboardEvent as RAKeyboardEvent,
} from '@react-types/shared';
import type { FieldBaseProps } from '../../types';
import type {
  CubeTreeNodeData,
  TreeItemProps,
  TreeNodeState,
} from '../Tree/types';

/**
 * A tree row's `Item` props in FilterPicker (`treeItemProps`): `Tree`'s
 * `TreeItemProps` with no actions, since nothing in a row can take focus. The
 * keys are `never`, so a returned object, or a helper typed as
 * `TreeItemProps`, can't carry them either.
 */
export type CubeFilterPickerTreeItemProps = Omit<
  TreeItemProps,
  'actions' | 'autoHideActions' | 'hiddenActionsSpace' | 'preserveActionsSpace'
> & {
  actions?: never;
  autoHideActions?: never;
  hiddenActionsSpace?: never;
  preserveActionsSpace?: never;
};

interface ItemWithKey {
  key?: string | number;
  id?: string | number;
  textValue?: string;
  children?: ItemWithKey[];
  [key: string]: unknown;
}

export interface CubeFilterPickerProps<T>
  extends
    Omit<CubeFilterListBoxProps<T>, 'size' | 'shape' | 'children' | 'filter'>,
    // `tooltip` is declared below, for the trigger; the label's info badge is
    // `labelTooltip`. Of the item's style props, only the field layout ones
    // apply, through `FieldLayoutStyleProps`.
    // The trigger is an `ItemButton`, which takes no actions placement or
    // pinned actions.
    Omit<
      CubeItemProps,
      | 'children'
      | 'size'
      | 'tooltip'
      | 'element'
      | ItemGridActionsProps
      | keyof ContainerStyleProps
    >,
    FieldLayoutStyleProps,
    FieldBaseProps<
      string | number | readonly (string | number)[] | null | undefined
    >,
    Pick<
      CubeItemButtonProps,
      | 'type'
      | 'theme'
      | 'icon'
      | 'rightIcon'
      | 'prefix'
      | 'suffix'
      | 'hotkeys'
      | 'shape'
    > {
  /** The options, or a render function over `items`. Required unless `treeData` is set. */
  children?: CollectionChildren<T>;
  /** Accessible name for the picker trigger when there is no visible label. */
  'aria-label'?: string;
  /** Ids of elements that also describe the trigger, beside the field's own description and message. */
  'aria-describedby'?: string;
  /** Placeholder text when no selection is made */
  placeholder?: string;
  /**
   * Whether the search input takes focus when the popover opens. By default it
   * does, except when a touch or pen opened the popover: on a phone, a focused input
   * raises the on-screen keyboard. `true` always focuses it, `false` never.
   * In tree mode the same holds for a press on a row: it moves focus to the
   * search only when the search opened focused or had focus.
   */
  autoFocus?: boolean;
  /**
   * The option highlighted each time the popover opens, instead of the first
   * selected option: for example an action row at the top of the list, so
   * that Enter runs it rather than unchecking a selected option. The list also
   * returns to it whenever the highlighted option leaves the list (a search
   * hides it, or it is removed or disabled). While it is hidden, disabled or
   * missing, the list highlights the first selected option, else the first
   * option. Highlighting never selects or runs it.
   * List mode only: it has no effect with `treeData`.
   */
  defaultFocusedKey?: Key;
  /** Size of the picker component */
  size?: 'small' | 'medium' | 'large';
  /** Custom styles for the list box popover */
  listBoxStyles?: Styles;
  /** Custom styles for the popover container */
  popoverStyles?: Styles;
  /** Custom styles for the trigger button */
  triggerStyles?: Styles;
  /** Whether to show checkboxes for multiple selection mode */
  isCheckable?: boolean;
  /** Whether to flip the popover placement */
  shouldFlip?: boolean;
  /**
   * Placement of the popover relative to the trigger.
   * Accepts React Aria's `Placement` strings (e.g. `'bottom start'`,
   * `'top start'`, `'right top'`, `'left top'`).
   * @default 'bottom start'
   */
  placement?: Placement;
  /**
   * The ref of the element the popover should visually attach itself to.
   * Defaults to the trigger button.
   *
   * Forwarded to `DialogTrigger`, so the anchor also becomes what outside-click
   * dismissal treats as the trigger. The popover's `minWidth` stays tied to the
   * trigger button, not to this element.
   */
  targetRef?: RefObject<HTMLElement | null>;
  /** Minimum padding in pixels between the popover and viewport edges */
  containerPadding?: number;
  /**
   * Tooltip for the trigger. The info badge next to the field's label is
   * `labelTooltip`.
   */
  tooltip?: CubeItemProps['tooltip'];
  /** @deprecated Use `tooltip`. */
  triggerTooltip?: CubeItemProps['tooltip'];
  /** Description for the trigger button (separate from field description) */
  triggerDescription?: CubeItemProps['description'];

  /**
   * Custom renderer for the summary shown inside the trigger when there is a selection.
   *
   * For `selectionMode="multiple"` the function receives:
   *  - `selectedLabels`: array of labels of the selected items.
   *  - `selectedKeys`: array of keys of the selected items or "all".
   *
   * For `selectionMode="single"` the function receives:
   *  - `selectedLabel`: label of the selected item.
   *  - `selectedKey`: key of the selected item.
   *
   * The function should return a `ReactNode` that will be rendered inside the trigger.
   * Set to `false` to hide the summary text completely.
   */
  renderSummary?:
    | ((args: {
        selectedLabels?: string[];
        selectedKeys?: 'all' | (string | number)[];
        selectedLabel?: string;
        selectedKey?: string | number | null;
        selectionMode?: 'single' | 'multiple';
      }) => ReactNode)
    | false;

  /** Ref to access internal ListBox state (from FilterListBox) */
  listStateRef?: RefObject<ListState<T>>;
  /** Additional modifiers for styling the FilterPicker */
  mods?: Record<string, boolean>;
  /** Whether the filter picker is clearable using a clear button in the rightIcon slot */
  isClearable?: boolean;
  /** Accessible name for the built-in clear button. Defaults to a localized "Clear value". */
  clearLabel?: string;
  /** Callback called when the clear button is pressed */
  onClear?: () => void;
  /**
   * Custom actions rendered inside the trigger, to the left of the built-in
   * clear button and dropdown caret. Use `FilterPicker.Action` so they match the
   * trigger's size and theme.
   *
   * Pressing one runs its handler without opening or closing the popover —
   * including while the popover is open. Actions follow the trigger's disabled
   * state but NOT `isReadOnly`, since a read-only field can still host an
   * action that does not change the value; pass `isDisabled` yourself for one
   * that does.
   */
  actions?: ReactNode;
  /**
   * Whether items are currently loading. Shows a loading spinner in the search
   * input suffix inside the popover. Unlike `isLoading`, this does NOT disable
   * the trigger.
   */
  isLoadingItems?: boolean;
  /**
   * Sort selected items to the top when the popover opens.
   * Only works when using the `items` prop (data-driven mode).
   * Ignored when using JSX children.
   * @default true when items are provided, false when using JSX children
   */
  sortSelectedToTop?: boolean;
  /** Callback called when the popover open state changes */
  onOpenChange?: (isOpen: boolean) => void;

  /**
   * Tree-shaped options. When set, the popover shows a `Tree` in place of
   * the list, and `items` and `children` are not used.
   *
   * Tree mode is multiple selection with checkboxes unless
   * `selectionMode="single"` is passed. The value (`selectedKeys`) is every
   * fully checked key, parents included: checking a parent checks its
   * children, and a parent with only some children checked is half-checked.
   * The cascade runs over the whole tree, so a search never unchecks the
   * nodes it hides. A press on a row toggles its checkbox. The default
   * summary lists the topmost checked nodes.
   *
   * With `selectionMode="single"` the tree has no checkboxes, and the value
   * (`selectedKey`) is one leaf. A press or Enter on a leaf picks it and
   * closes the popover; on a parent it opens or closes the parent. Opening
   * the popover opens the picked leaf's ancestors. The default summary is
   * the leaf's text.
   *
   * Disable a node with its own `isDisabled`, not `disabledKeys`. The search
   * keeps a node that matches with its whole subtree, and the ancestors of
   * deeper matches with only their matching branches, opened.
   */
  treeData?: CubeTreeNodeData[];
  /**
   * Whether an option, or a tree node, matches the search. `false` turns the
   * search's own filtering off, for filtering outside. In tree mode the third
   * argument is the node, so a match can read its `key` or other data, such
   * as a file's path, and not only its text.
   */
  filter?:
    | ((
        textValue: string,
        inputValue: string,
        node?: CubeTreeNodeData,
      ) => boolean)
    | false;
  /** Expanded nodes in tree mode (controlled). A search expands on its own and restores these when cleared. */
  expandedKeys?: string[];
  /** Initially expanded nodes in tree mode (uncontrolled). */
  defaultExpandedKeys?: string[];
  /** Called when the user expands or collapses a node in tree mode, outside a search. */
  onExpand?: (expandedKeys: string[]) => void;
  /**
   * Tree mode only: `Item` props for each row, as `Tree`'s `itemProps`
   * takes them, such as a `prefix` icon or `suffix` marks. A function gets
   * the node and its state. Rows hold nothing focusable, since the search
   * keeps focus, so `actions`, `autoHideActions`, `hiddenActionsSpace` and
   * `preserveActionsSpace` are ruled out. A screen reader names the active row by its title: marks
   * are visual.
   */
  treeItemProps?:
    | CubeFilterPickerTreeItemProps
    | ((
        node: CubeTreeNodeData,
        state: TreeNodeState,
      ) => CubeFilterPickerTreeItemProps);
}

/**
 * Tree mode's summary: the topmost checked nodes, since a checked parent
 * stands for its children. Keys the tree lacks are listed as they are.
 */
function getTreeSummaryLabels(
  index: ReturnType<typeof buildTreeIndex>,
  checked: Set<string>,
): string[] {
  const labels: string[] = [];

  for (const [key, node] of index.byKey) {
    const parentKey = index.parentOf.get(key);
    if (!checked.has(key) || (parentKey != null && checked.has(parentKey))) {
      continue;
    }
    labels.push(getTreeNodeText(node));
  }

  for (const key of checked) {
    if (!index.byKey.has(key)) labels.push(key);
  }

  return labels;
}

const FilterPickerWrapper = tasty({
  qa: 'FilterPicker',
  styles: {
    display: 'inline-grid',
    flow: 'column',
    gridRows: '1sf',
    placeContent: 'stretch',
    placeItems: 'stretch',
  },
});

export const FilterPicker = forwardRef(function FilterPicker<T extends object>(
  inputProps: CubeFilterPickerProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  const { t } = useI18n();

  const props = useFieldProps(inputProps, {
    valuePropsMapper: ({ value, onChange }) => {
      const fieldProps: Record<string, unknown> = {};
      const isMultiple =
        inputProps.selectionMode === 'multiple' ||
        (!!inputProps.treeData && inputProps.selectionMode !== 'single');

      if (isMultiple) {
        fieldProps.selectedKeys = value || [];
      } else {
        fieldProps.selectedKey = value ?? null;
      }

      fieldProps.onSelectionChange = (key: Key | null | 'all' | Key[]) => {
        if (isMultiple) {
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

  let {
    qa,
    label,
    'aria-label': ariaLabel,
    // The field's description and message describe the trigger, which is the
    // control, not the wrapper the rest of these props land on.
    'aria-describedby': ariaDescribedBy,
    extra,
    id,
    icon,
    rightIcon,
    prefix,
    suffix,
    actions,
    hotkeys,
    tooltip,
    triggerTooltip,
    triggerDescription,
    labelStyles,
    isRequired,
    necessityIndicator,
    isInvalid,
    isValid,
    isDisabled,
    isReadOnly,
    isLoading,
    message,
    mods: externalMods,
    description,
    descriptionPlacement,
    placeholder,
    size = 'medium',
    styles,
    listBoxStyles,
    popoverStyles,
    type = 'outline',
    theme = 'default',
    shape,
    labelSuffix,
    shouldFocusWrap,
    children,
    shouldFlip = true,
    placement = 'bottom start',
    targetRef,
    containerPadding = 8,
    selectedKey,
    defaultSelectedKey,
    selectedKeys,
    defaultSelectedKeys,
    disabledKeys,
    onSelectionChange,
    selectionMode = 'single',
    listStateRef,
    focusOnHover,
    showSelectAll,
    selectAllLabel = t('picker.all', 'All'),
    items,
    header,
    footer,
    headerStyles,
    footerStyles,
    triggerStyles,
    allowsCustomValue,
    renderSummary,
    isCheckable,
    allValueProps,
    customValueProps,
    newCustomValueProps,
    searchPlaceholder,
    autoFocus,
    defaultFocusedKey,
    filter,
    emptyLabel,
    searchInputStyles,
    searchInputProps,
    searchInputRef,
    listStyles,
    optionStyles,
    sectionStyles,
    headingStyles,
    listGap,
    listRef,
    disallowEmptySelection,
    shouldUseVirtualFocus,
    onEscape,
    onOptionClick,
    isClearable,
    clearLabel,
    onClear,
    isLoadingItems,
    searchValue,
    onSearchChange,
    sortSelectedToTop: sortSelectedToTopProp,
    onOpenChange,
    isReorderable,
    onReorder,
    onLoadMore,
    hasMore,
    isLoadingMore,
    loadMoreMargin,
    form,
    treeData,
    expandedKeys,
    defaultExpandedKeys,
    onExpand,
    treeItemProps,
    ...otherProps
  } = props;

  // Tree mode is multiple selection unless `selectionMode="single"` is passed:
  // the prop's default, single, would change every existing tree picker.
  if (treeData && inputProps.selectionMode !== 'single') {
    selectionMode = 'multiple';
  }

  const sortSelectedToTopExplicit = sortSelectedToTopProp !== undefined;
  const sortSelectedToTop = sortSelectedToTopProp ?? (items ? true : false);

  const fieldLayout = splitFieldLayout(props);

  styles = fieldLayout.styles;

  useWarn(triggerTooltip !== undefined, TRIGGER_TOOLTIP_WARNING);

  useWarn(isCheckable === false && selectionMode === 'single', {
    key: ['filterpicker-checkable-single-mode'],
    args: [
      'isCheckable=false is not recommended in single selection mode as it may confuse users about selection behavior.',
    ],
  });

  useWarn(sortSelectedToTopExplicit && sortSelectedToTop && !items, {
    key: ['filterpicker-sort-selected-to-top-children'],
    args: [
      'FilterPicker: sortSelectedToTop only works with the items prop. Sorting will be skipped when using JSX children.',
    ],
  });

  // Internal selection state (uncontrolled scenario)
  const [internalSelectedKey, setInternalSelectedKey] = useState<Key | null>(
    defaultSelectedKey ?? null,
  );
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<
    'all' | Key[]
  >(defaultSelectedKeys ?? []);

  // Popover state — used as controlled prop for DialogTrigger
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  // The pointer of the trigger press that opened the popover, if a press did.
  const [openPointerType, setOpenPointerType] = useState<PointerType | null>(
    null,
  );
  // After a touch or pen press, focusing the search raises the on-screen
  // keyboard, so the search waits for the user to tap it.
  const shouldFocusSearch =
    autoFocus ?? (openPointerType !== 'touch' && openPointerType !== 'pen');
  const triggerRef = useRef<FocusableRefValue<HTMLButtonElement>>(null);
  const { labelProps, fieldProps: triggerLabelProps } = useLabel({
    id: props.id,
    label,
    labelElementType: 'span',
    'aria-label':
      ariaLabel ?? (!label ? t('picker.pickerAriaLabel', 'Picker') : undefined),
    'aria-labelledby': props['aria-labelledby'],
  });
  const pickerAriaLabel =
    `${ariaLabel ?? (isTextOnly(label) ? String(label ?? '') : '')} ${t('picker.pickerAriaLabel', 'Picker')}`.trim();

  // Measured lazily on popover open instead of on every render
  const triggerWidthRef = useRef<number | undefined>(undefined);

  const isControlledSingle = selectedKey !== undefined;
  const isControlledMultiple = selectedKeys !== undefined;

  const effectiveSelectedKey = isControlledSingle
    ? selectedKey
    : internalSelectedKey;
  const effectiveSelectedKeys = isControlledMultiple
    ? selectedKeys
    : internalSelectedKeys;

  // Collection for label extraction (shared with FilterListBox via _internalCollection)
  const localCollectionState = useListState({
    children: children as any,
    items: items as any,
    selectionMode: 'none' as any,
  });

  // Build Maps for O(1) label and key lookups from the collection
  const { labelMap, keyMap } = useMemo(() => {
    const lm = new Map<string, string>();
    const km = new Map<string, Key>();

    const traverse = (nodes: Iterable<any>) => {
      for (const node of nodes) {
        if (node.type === 'item') {
          const strKey = String(node.key);
          lm.set(strKey, node.textValue || strKey);
          km.set(strKey, node.key);
        } else if (node.childNodes) {
          traverse(node.childNodes);
        }
      }
    };

    traverse(localCollectionState.collection);
    return { labelMap: lm, keyMap: km };
  }, [localCollectionState.collection]);

  // O(1) key mapping via Map (replaces O(n) iteration per key)
  const mappedSelectedKey = useMemo(() => {
    if (selectionMode !== 'single' || effectiveSelectedKey == null) return null;
    const strKey = String(effectiveSelectedKey);
    return keyMap.get(strKey) ?? effectiveSelectedKey;
  }, [selectionMode, effectiveSelectedKey, keyMap]);

  const mappedSelectedKeys = useMemo(() => {
    if (selectionMode !== 'multiple') return undefined;
    if (effectiveSelectedKeys === 'all') return 'all' as const;
    if (Array.isArray(effectiveSelectedKeys)) {
      return effectiveSelectedKeys.map((k) => {
        const strKey = String(k);
        return keyMap.get(strKey) ?? k;
      });
    }
    return effectiveSelectedKeys;
  }, [selectionMode, effectiveSelectedKeys, keyMap]);

  const treeIndex = useMemo(
    () => (treeData ? buildTreeIndex(treeData) : null),
    [treeData],
  );

  // Tree mode's value as the tree reads it: `'all'` checks every node.
  const treeCheckedKeys = useMemo(
    () =>
      effectiveSelectedKeys === 'all'
        ? [...(treeIndex?.byKey.keys() ?? [])]
        : (effectiveSelectedKeys ?? []).map(String),
    [effectiveSelectedKeys, treeIndex],
  );

  // Every key the value checks, conducted over the whole tree, in tree
  // order: what the tree shows and what `renderSummary` receives.
  // Checkable tree mode only.
  const treeSelectedKeys = useMemo(
    () =>
      treeData && treeIndex && selectionMode === 'multiple'
        ? toOrderedKeys(
            treeIndex,
            deriveCheckedSets(treeData, treeIndex, treeCheckedKeys).checked,
          )
        : null,
    [treeData, treeIndex, treeCheckedKeys, selectionMode],
  );

  // The user's expansion, held here rather than in the popover, so it
  // outlives closing it.
  const [internalExpandedKeys, setInternalExpandedKeys] = useState<string[]>(
    defaultExpandedKeys ?? [],
  );
  const handleExpand = (keys: string[]) => {
    if (expandedKeys === undefined) setInternalExpandedKeys(keys);
    onExpand?.(keys);
  };

  // Memoized label extraction using the labelMap
  const selectedLabels = useMemo(() => {
    if (treeIndex && treeSelectedKeys) {
      return getTreeSummaryLabels(treeIndex, new Set(treeSelectedKeys));
    }

    // Single tree mode: the picked leaf's text, or its key when the tree
    // lacks it.
    if (treeIndex && selectionMode === 'single') {
      if (effectiveSelectedKey == null) return [];
      const node = treeIndex.byKey.get(String(effectiveSelectedKey));
      return [node ? getTreeNodeText(node) : String(effectiveSelectedKey)];
    }

    if (selectionMode === 'multiple' && effectiveSelectedKeys === 'all') {
      return Array.from(labelMap.values());
    }

    const selectedKeyStrs =
      selectionMode === 'multiple' && effectiveSelectedKeys !== 'all'
        ? (effectiveSelectedKeys || []).map(String)
        : effectiveSelectedKey != null
          ? [String(effectiveSelectedKey)]
          : [];

    return selectedKeyStrs.map((k) => labelMap.get(k) ?? k);
  }, [
    treeIndex,
    treeSelectedKeys,
    selectionMode,
    effectiveSelectedKey,
    effectiveSelectedKeys,
    labelMap,
  ]);

  const hasSelection = selectedLabels.length > 0;

  // Refs for tracking selection state synchronously
  const latestSelectionRef = useRef<{
    single: string | null;
    multiple: 'all' | string[];
  }>({
    single: effectiveSelectedKey != null ? String(effectiveSelectedKey) : null,
    multiple:
      effectiveSelectedKeys === 'all'
        ? 'all'
        : (effectiveSelectedKeys ?? []).map(String),
  });

  useEffect(() => {
    latestSelectionRef.current = {
      single:
        effectiveSelectedKey != null ? String(effectiveSelectedKey) : null,
      multiple:
        effectiveSelectedKeys === 'all'
          ? 'all'
          : (effectiveSelectedKeys ?? []).map(String),
    };
  }, [effectiveSelectedKey, effectiveSelectedKeys]);

  const selectionsWhenClosed = useRef<{
    single: string | null;
    multiple: 'all' | string[];
  }>({ single: null, multiple: [] });

  useEffect(() => {
    if (!isPopoverOpen) {
      selectionsWhenClosed.current = {
        single:
          effectiveSelectedKey != null ? String(effectiveSelectedKey) : null,
        multiple:
          effectiveSelectedKeys === 'all'
            ? 'all'
            : (effectiveSelectedKeys ?? []).map(String),
      };
    }
  }, [effectiveSelectedKey, effectiveSelectedKeys, isPopoverOpen]);

  // ---------------------------------------------------------------------------
  // Popover lifecycle — all effects moved out of the inline renderTrigger
  // function so they have a stable component identity and don't tear
  // down/setup on every parent re-render.
  // DialogTrigger is controlled via isOpen/onOpenChange.
  // ---------------------------------------------------------------------------

  const handleOpenChange = useEvent((isOpen: boolean) => {
    // Read-only, the list would only offer changes it can't make.
    if (isOpen === isPopoverOpen || (isOpen && isReadOnly)) return;

    if (isOpen) {
      triggerWidthRef.current =
        triggerRef?.current?.UNSAFE_getDOMNode()?.offsetWidth;
    }

    // Single tree mode opens on the picked leaf: its closed ancestors open.
    if (
      isOpen &&
      treeIndex &&
      selectionMode === 'single' &&
      effectiveSelectedKey != null
    ) {
      const expanded = expandedKeys ?? internalExpandedKeys;
      const closed = getTreeAncestorKeys(
        treeIndex,
        String(effectiveSelectedKey),
      ).filter((key) => !expanded.includes(key));
      if (closed.length) handleExpand([...expanded, ...closed]);
    }

    setIsPopoverOpen(isOpen);
    if (!isOpen) {
      setOpenPointerType(null);
      selectionsWhenClosed.current = { ...latestSelectionRef.current };
      onSearchChange?.('');
    }
    onOpenChange?.(isOpen);
  });

  // A list open when the field turns read-only closes, as `Select`'s does.
  const closePopover = useEffectEvent(() => handleOpenChange(false));

  useEffect(() => {
    if (isReadOnly && isPopoverOpen) closePopover();
  }, [isReadOnly, isPopoverOpen]);

  // Popover sync is handled by the inner `DialogTrigger` (type="popover").

  // Keyboard handler for arrow keys to open popover
  // Deliberately NOT `useKeyboard`. `ItemButton` already runs whatever
  // `onKeyDown` it is given through `useFocusable`'s own `useKeyboard`, and a
  // second wrapper here would leave `continuePropagation()` releasing only the
  // inner one while the outer still stopped the event — `Escape` reached the
  // trigger and died there (CUB-4839). Handed over plain, this IS the outer
  // wrapper's handler, so the opt-out applies to the event that travels.
  const keyboardProps = {
    onKeyDown: (e: RAKeyboardEvent) => {
      allowTriggerKeysToPropagate(e, isPopoverOpen);

      if (
        (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
        !isPopoverOpen &&
        !isReadOnly
      ) {
        e.preventDefault();
        handleOpenChange(true);

        return;
      }
    },
  };

  // Clear handler
  const clearValue = useEvent(() => {
    if (selectionMode === 'multiple') {
      if (!isControlledMultiple) {
        setInternalSelectedKeys([]);
      }
      onSelectionChange?.([]);
    } else {
      if (!isControlledSingle) {
        setInternalSelectedKey(null);
      }
      onSelectionChange?.(null);
    }

    handleOpenChange(false);
    triggerRef?.current?.focus?.();
    onClear?.();

    return false;
  });

  // ---------------------------------------------------------------------------
  // Sorting
  // ---------------------------------------------------------------------------

  // Ref values (selectionsWhenClosed.current) are read synchronously inside
  // the memo body; isPopoverOpen changing triggers recomputation at the right
  // time (the ref is updated before the next render). The order holds while
  // the popover is open because the selection it sorts by is the one it opened
  // with, so new `items` (a page loaded on scroll, a server search) are sorted
  // the same way.
  const finalItems = useMemo(() => {
    if (!items) return items;
    if (!sortSelectedToTop) return items;
    if (!isPopoverOpen) return items;

    const selectedSet = new Set<string>();

    const addSelected = (key: Key) => {
      if (key != null) selectedSet.add(String(key));
    };

    if (selectionMode === 'multiple') {
      if (selectionsWhenClosed.current.multiple === 'all') {
        return items;
      }
      (selectionsWhenClosed.current.multiple as string[]).forEach(addSelected);
    } else {
      if (selectionsWhenClosed.current.single != null) {
        addSelected(selectionsWhenClosed.current.single);
      }
    }

    if (selectedSet.size === 0) {
      return items;
    }

    const getItemKey = (obj: unknown): string | undefined => {
      if (obj == null || typeof obj !== 'object') return undefined;

      const item = obj as ItemWithKey;
      if (item.key != null) return String(item.key);
      if (item.id != null) return String(item.id);
      return undefined;
    };

    const sortArray = (arr: unknown[]): unknown[] => {
      const selectedArr: unknown[] = [];
      const unselectedArr: unknown[] = [];

      arr.forEach((obj) => {
        const item = obj as ItemWithKey;
        if (obj && Array.isArray(item.children)) {
          const sortedChildren = sortArray(item.children);
          unselectedArr.push({ ...item, children: sortedChildren });
        } else {
          const key = getItemKey(obj);
          if (key && selectedSet.has(key)) {
            selectedArr.push(obj);
          } else {
            unselectedArr.push(obj);
          }
        }
      });

      return [...selectedArr, ...unselectedArr];
    };

    const itemsArray = Array.isArray(items)
      ? items
      : Array.from(items as Iterable<unknown>);
    return sortArray(itemsArray) as T[];
  }, [items, sortSelectedToTop, selectionMode, isPopoverOpen]);

  // ---------------------------------------------------------------------------
  // Trigger content
  // ---------------------------------------------------------------------------

  const triggerContent = useMemo((): ReactNode => {
    if (typeof renderSummary === 'function') {
      if (selectionMode === 'single') {
        return renderSummary({
          selectedLabel: selectedLabels[0],
          selectedKey: effectiveSelectedKey ?? null,
          selectedLabels,
          selectedKeys: effectiveSelectedKeys,
          selectionMode: 'single',
        });
      }

      return renderSummary({
        selectedLabels,
        selectedKeys: treeSelectedKeys ?? effectiveSelectedKeys,
        selectionMode: 'multiple',
      });
    } else if (renderSummary === false) {
      return null;
    }

    if (!hasSelection) {
      return <Text.Placeholder>{placeholder}</Text.Placeholder>;
    } else if (selectionMode === 'single') {
      return selectedLabels[0] || null;
    } else if (effectiveSelectedKeys === 'all') {
      return selectAllLabel;
    } else {
      return selectedLabels.join(', ') || null;
    }
  }, [
    renderSummary,
    selectionMode,
    selectedLabels,
    effectiveSelectedKey,
    effectiveSelectedKeys,
    treeSelectedKeys,
    hasSelection,
    placeholder,
    selectAllLabel,
  ]);

  const showClearButton =
    isClearable && hasSelection && !isDisabled && !isReadOnly;

  const validationIcon = getValidationIcon({ isInvalid, isValid });

  // The same expression the trigger is painted with, not the raw `theme` — see
  // `Picker` for why validation has to be applied here too.
  const paintedTheme = getValidationTheme(theme, { isInvalid, isValid });
  //
  // It reaches the trailing actions through `ItemButton`'s wrapper, which is
  // what provides `ItemActionContext` for a run rendered outside the button —
  // so passing it as the trigger's `theme` is all that is needed.

  if (validationIcon) {
    suffix = (
      <>
        {suffix}
        {validationIcon}
      </>
    );
  }

  // A caller's `rightIcon` keeps the `rightIcon` slot — see `Picker` for why.
  const hasCustomRightIcon = rightIcon !== undefined;
  const triggerRightIcon = hasCustomRightIcon ? (
    isLoading ? (
      <LoadingIcon />
    ) : (
      rightIcon
    )
  ) : undefined;

  // With a caller's own `rightIcon` the built-in control moves into that slot,
  // leaving the run with whatever the caller passed — possibly nothing. `null`
  // rather than nothing at all: the run stays in the markup, so the trigger does
  // not restructure if actions arrive later, but the row stops counting it as
  // end content. That is what keeps an icon-only trigger with `rightIcon={null}`
  // square, as it was before the run existed.
  const hasTriggerActions = !hasCustomRightIcon || !!actions;

  // Everything trailing that is NOT the caller's own icon goes into the actions
  // run — a sibling of the `<button>`, so the clear button is no longer nested
  // inside one. See `TriggerActions`.
  const triggerActions = (
    <TriggerActions
      actions={actions}
      builtIn={
        hasCustomRightIcon ? null : isLoading ? (
          <TriggerIcon>
            <LoadingIcon />
          </TriggerIcon>
        ) : showClearButton ? (
          <ItemAction
            icon={<CloseIcon />}
            size={size}
            qa="FilterPickerClearButton"
            // See `Select`: `ItemAction` names itself from `aria-label` or a
            // string `tooltip`, and warns for neither.
            aria-label={
              clearLabel ?? t('filterPicker.clearValue', 'Clear value')
            }
            // No explicit `type`/`theme` — see `Picker`: the default `current`
            // type inherits the trigger's text color, which already carries
            // validation state.
            mods={{ pressed: false }}
            onPress={clearValue}
          />
        ) : (
          <TriggerIcon>
            <DirectionIcon to={isPopoverOpen ? 'top' : 'bottom'} />
          </TriggerIcon>
        )
      }
    />
  );

  // The trigger keeps the field label as its name, so queries by name stay
  // stable, and the value it shows (or the placeholder) is in its description.
  const triggerDescriptionProps = useTriggerDescription({
    value: triggerContent,
    label,
    'aria-label': triggerLabelProps['aria-label'],
    'aria-labelledby': props['aria-labelledby'],
    description: triggerDescription,
    'aria-describedby': ariaDescribedBy,
  });

  // Trigger element — plain JSX with no hooks.
  // The element type (ItemButton) is stable so React can reconcile efficiently.
  const triggerElement = (
    <ItemButton
      ref={triggerRef as any}
      data-popover-trigger
      qa={qa || 'FilterPicker'}
      type={type}
      theme={paintedTheme}
      size={size}
      shape={shape}
      isDisabled={isDisabled || isLoading}
      data-input-type="filterpicker"
      mods={{
        placeholder: !hasSelection,
        ...getReadOnlyTriggerMods(isReadOnly),
        ...externalMods,
      }}
      icon={icon}
      rightIcon={triggerRightIcon}
      actions={hasTriggerActions ? triggerActions : null}
      prefix={prefix}
      suffix={suffix}
      hotkeys={hotkeys}
      // Over its own open list, the tooltip would cover the options.
      // `false`, not `undefined`: Item reads `undefined` as its automatic
      // tooltip for a cut-off value.
      tooltip={isPopoverOpen ? false : (tooltip ?? triggerTooltip)}
      description={triggerDescription}
      descriptionPlacement={descriptionPlacement}
      styles={mergeStyleLayers(READ_ONLY_TRIGGER_STYLES, triggerStyles)}
      onPress={(e) => {
        if (!isPopoverOpen && !isReadOnly) setOpenPointerType(e.pointerType);
      }}
      {...keyboardProps}
      {...mergeProps(triggerLabelProps, { id })}
      {...triggerDescriptionProps}
      // `DialogTrigger` leaves `aria-haspopup` out for dialogs; the popup the
      // trigger controls is the `Dialog` that holds the list.
      aria-haspopup="dialog"
    >
      {triggerContent}
    </ItemButton>
  );

  // ---------------------------------------------------------------------------
  // Selection change handler
  // ---------------------------------------------------------------------------

  const handleSelectionChange = useEvent((selection: any) => {
    // The tree has no read-only state of its own, and stays mounted through its
    // exit after the field turns read-only.
    if (isReadOnly) return;

    if (selectionMode === 'single') {
      // With `disallowEmptySelection`, re-selecting the current item emits a
      // duplicate event (see `allowDuplicateSelectionEvents` below). Close the
      // popover but don't propagate the unchanged selection.
      if (
        disallowEmptySelection &&
        selection != null &&
        effectiveSelectedKey != null &&
        String(selection) === String(effectiveSelectedKey)
      ) {
        handleOpenChange(false);
        return;
      }

      if (!isControlledSingle) {
        setInternalSelectedKey(selection as Key | null);
      }
    } else {
      if (!isControlledMultiple) {
        let normalized: 'all' | Key[] = selection;

        if (selection === 'all') {
          normalized = 'all';
        } else if (Array.isArray(selection)) {
          normalized = processSelectionArray(selection);
        } else if (
          selection &&
          typeof selection === 'object' &&
          selection instanceof Set
        ) {
          normalized = processSelectionArray(selection as Set<Key>);
        }

        setInternalSelectedKeys(normalized);
      }
    }

    // Update latest selection ref synchronously
    if (selectionMode === 'single') {
      latestSelectionRef.current.single =
        selection != null ? String(selection) : null;
    } else {
      if (selection === 'all') {
        latestSelectionRef.current.multiple = 'all';
      } else if (Array.isArray(selection)) {
        latestSelectionRef.current.multiple = Array.from(
          new Set(processSelectionArray(selection)),
        );
      } else if (
        selection &&
        typeof selection === 'object' &&
        selection instanceof Set
      ) {
        latestSelectionRef.current.multiple = Array.from(
          new Set(processSelectionArray(selection as Set<Key>)),
        );
      } else {
        latestSelectionRef.current.multiple =
          selection === 'all'
            ? 'all'
            : Array.isArray(selection)
              ? selection.map(String)
              : [];
      }
    }

    onSelectionChange?.(selection);

    if (selectionMode === 'single') {
      handleOpenChange(false);
    }
  });

  // Single tree mode: a press on the picked leaf clears it, as the list's
  // single mode does, unless `disallowEmptySelection` keeps it.
  const handleTreeSelect = (key: string) => {
    const isPicked =
      effectiveSelectedKey != null && String(effectiveSelectedKey) === key;
    handleSelectionChange(isPicked && !disallowEmptySelection ? null : key);
  };

  // Stable callbacks for popover content (avoid inline closures that change every render)
  const handleEscape = useEvent(() => {
    handleOpenChange(false);
  });

  const handleOptionClick = useEvent((key: Key) => {
    if ((selectionMode === 'multiple' && isCheckable) || key === '__ALL__') {
      handleOpenChange(false);
    }
  });

  const filterPickerField = (
    <FilterPickerWrapper
      ref={ref}
      qa="FilterPickerWrapper"
      styles={styles}
      {...filterComponentBaseProps(otherProps, { eventProps: true })}
    >
      <DialogTrigger
        type="popover"
        placement={placement}
        targetRef={targetRef}
        isOpen={isPopoverOpen}
        containerPadding={containerPadding}
        shouldFlip={shouldFlip}
        onOpenChange={handleOpenChange}
      >
        {triggerElement}
        {() => (
          <Dialog
            qa="FilterPickerOverlay"
            aria-label={pickerAriaLabel}
            isDismissable={false}
            display="grid"
            styles={mergeStyleLayers(
              {
                gridRows: '1sf',
                width: PICKER_POPOVER_WIDTH,
                '$overlay-min-width': '30x',
              },
              popoverStyles,
            )}
            tokens={
              triggerWidthRef.current
                ? { '$overlay-min-width': `${triggerWidthRef.current}px` }
                : undefined
            }
          >
            <FocusScope restoreFocus>
              {treeData ? (
                <FilterTree
                  autoFocus={shouldFocusSearch}
                  treeData={treeData}
                  selectionMode={selectionMode}
                  checkedKeys={treeCheckedKeys}
                  selectedKey={
                    effectiveSelectedKey == null
                      ? null
                      : String(effectiveSelectedKey)
                  }
                  onSelect={handleTreeSelect}
                  expandedKeys={expandedKeys ?? internalExpandedKeys}
                  aria-label={pickerAriaLabel}
                  searchPlaceholder={searchPlaceholder}
                  searchValue={searchValue}
                  searchInputStyles={searchInputStyles}
                  searchInputProps={searchInputProps}
                  searchInputRef={searchInputRef}
                  filter={filter}
                  emptyLabel={emptyLabel}
                  header={header}
                  headerStyles={headerStyles}
                  footer={footer}
                  footerStyles={footerStyles}
                  size={size === 'small' ? 'medium' : size}
                  isDisabled={isDisabled}
                  isLoadingItems={isLoadingItems}
                  shouldFocusWrap={shouldFocusWrap}
                  itemProps={treeItemProps}
                  onExpand={handleExpand}
                  onSearchChange={onSearchChange}
                  onCheckedKeysChange={handleSelectionChange}
                  onEscape={handleEscape}
                  onCommit={handleEscape}
                />
              ) : (
                <FilterListBox
                  isBare
                  autoFocus={shouldFocusSearch}
                  defaultFocusedKey={defaultFocusedKey}
                  items={items ? (finalItems as typeof props.items) : undefined}
                  aria-label={pickerAriaLabel}
                  _internalCollection={localCollectionState.collection}
                  selectedKey={
                    selectionMode === 'single' ? mappedSelectedKey : undefined
                  }
                  selectedKeys={
                    selectionMode === 'multiple'
                      ? mappedSelectedKeys
                      : undefined
                  }
                  searchPlaceholder={searchPlaceholder}
                  filter={filter}
                  searchValue={searchValue}
                  listStyles={listStyles}
                  optionStyles={optionStyles}
                  sectionStyles={sectionStyles}
                  headingStyles={headingStyles}
                  listGap={listGap}
                  listRef={listRef}
                  disallowEmptySelection={disallowEmptySelection}
                  allowDuplicateSelectionEvents={
                    selectionMode === 'single' && !!disallowEmptySelection
                  }
                  emptyLabel={emptyLabel}
                  searchInputStyles={searchInputStyles}
                  searchInputProps={searchInputProps}
                  searchInputRef={searchInputRef}
                  disabledKeys={disabledKeys}
                  focusOnHover={focusOnHover}
                  shouldFocusWrap={shouldFocusWrap}
                  allowsCustomValue={allowsCustomValue}
                  selectionMode={selectionMode}
                  isInvalid={isInvalid}
                  isValid={isValid}
                  isDisabled={isDisabled}
                  isReadOnly={isReadOnly}
                  isLoading={isLoading}
                  isLoadingItems={isLoadingItems}
                  stateRef={listStateRef}
                  isCheckable={isCheckable}
                  mods={{
                    popover: true,
                  }}
                  size={size === 'small' ? 'medium' : size}
                  showSelectAll={showSelectAll}
                  selectAllLabel={selectAllLabel}
                  header={header}
                  footer={footer}
                  headerStyles={headerStyles}
                  footerStyles={footerStyles}
                  allValueProps={allValueProps}
                  customValueProps={customValueProps}
                  newCustomValueProps={newCustomValueProps}
                  isReorderable={isReorderable}
                  onLoadMore={onLoadMore}
                  hasMore={hasMore}
                  isLoadingMore={isLoadingMore}
                  loadMoreMargin={loadMoreMargin}
                  onSearchChange={onSearchChange}
                  onReorder={onReorder}
                  onEscape={handleEscape}
                  onOptionClick={handleOptionClick}
                  onSelectionChange={handleSelectionChange}
                >
                  {
                    (children
                      ? (children as CollectionChildren<T>)
                      : undefined) as CollectionChildren<T>
                  }
                </FilterListBox>
              )}
            </FocusScope>
          </Dialog>
        )}
      </DialogTrigger>
    </FilterPickerWrapper>
  );

  return wrapWithField<Omit<CubeFilterPickerProps<T>, 'children'>>(
    filterPickerField,
    {
      ...props,
      ...fieldLayout.field,
      // The trigger's own. Handed on, it read as the legacy field `tooltip`.
      tooltip: undefined,
      labelProps: mergeProps(labelProps, props.labelProps),
    },
  );
}) as unknown as (<T>(
  props: CubeFilterPickerProps<T> & { ref?: ForwardedRef<HTMLElement> },
) => ReactElement) & {
  Item: typeof ListBox.Item;
  Section: typeof BaseSection;
  Action: typeof ItemAction;
};

FilterPicker.Item = ListBox.Item;

FilterPicker.Section = BaseSection;

FilterPicker.Action = ItemAction;
