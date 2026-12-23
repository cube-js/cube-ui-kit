import { CollectionChildren, FocusableRefValue } from '@react-types/shared';
import { ContainerStyleProps, Styles, tasty } from '@tenphi/tasty';
import {
  ForwardedRef,
  forwardRef,
  MutableRefObject,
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
import { useFieldProps } from '../Form/use-field/use-field-props';
import { CubeItemProps, ItemGridActionsProps } from '../Item/Item';
import { ItemAction } from '../ItemAction/ItemAction';
import { CubeItemButtonProps, ItemButton } from '../ItemButton/ItemButton';
import { CubeListBoxProps, ListBox } from '../ListBox/ListBox';
import { Text } from '../Text/Text';
import { TriggerActions, TriggerIcon } from '../TriggerActions/TriggerActions';
import { getValidationIcon } from '../ValidationIndicator/ValidationIndicator';

import type { KeyboardEvent as RAKeyboardEvent } from '@react-types/shared';
import type { FieldBaseProps } from '../../types';

export interface CubePickerProps<T>
  extends
    Omit<
      CubeListBoxProps<T>,
      'size' | 'shape' | 'isFocusWithin' | 'onFocusedKeyChange'
    >,
    // `tooltip` is declared below, for the trigger; the label's info badge is
    // `labelTooltip`. Of the item's style props, only the field layout ones
    // apply, through `FieldLayoutStyleProps`. The trigger is an `ItemButton`,
    // which takes no actions placement or pinned actions.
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
  /** Accessible name for the picker trigger when there is no visible label. */
  'aria-label'?: string;
  /** Ids of elements that also describe the trigger, beside the displayed value and the field's own description and message. */
  'aria-describedby'?: string;
  /** Placeholder text when no selection is made */
  placeholder?: string;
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
  /**
   * The option focused each time the popover opens, instead of the first
   * selected option: for example an action row at the top of the list, so
   * that Enter runs it rather than unchecking a selected option. While it is
   * disabled, or missing when the popover opens, the list focuses the first
   * selected option, as without it. Focusing it never selects it.
   */
  defaultFocusedKey?: Key;
  /** Whether to flip the popover placement */
  shouldFlip?: boolean;
  /**
   * The ref of the element the popover should visually attach itself to.
   * Defaults to the trigger button.
   *
   * Forwarded to `DialogTrigger`, so the anchor also becomes what outside-click
   * dismissal treats as the trigger. The popover's `minWidth` stays tied to the
   * trigger button, not to this element.
   */
  targetRef?: RefObject<HTMLElement | null>;
  /**
   * Placement of the popover relative to the anchor.
   * Accepts React Aria's `Placement` strings (e.g. `'bottom start'`,
   * `'top start'`, `'right top'`, `'left top'`).
   * @default 'bottom start'
   */
  placement?: Placement;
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

  /** Ref to access internal ListBox state */
  listStateRef?: MutableRefObject<ListState<T>>;
  /** Additional modifiers for styling the Picker */
  mods?: Record<string, boolean>;
  /** Whether the picker is clearable using a clear button in the rightIcon slot */
  isClearable?: boolean;
  /** Accessible name for the built-in clear button. Defaults to a localized "Clear value". */
  clearLabel?: string;
  /** Callback called when the clear button is pressed */
  onClear?: () => void;
  /**
   * Custom actions rendered inside the trigger, to the left of the built-in
   * clear button and dropdown caret. Use `Picker.Action` so they match the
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
   * Sort selected item(s) to the top when the popover opens.
   * Only works when using the `items` prop (data-driven mode).
   * Supports both single and multiple selection modes.
   * @default true when items are provided, false when using JSX children
   */
  sortSelectedToTop?: boolean;
  /** Callback called when the popover open state changes */
  onOpenChange?: (isOpen: boolean) => void;
}

const PickerWrapper = tasty({
  qa: 'PickerWrapper',
  styles: {
    display: 'inline-grid',
    flow: 'column',
    gridRows: '1sf',
    placeContent: 'stretch',
    placeItems: 'stretch',
  },
});

export const Picker = forwardRef(function Picker<T extends object>(
  props: CubePickerProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  const { t } = useI18n();

  props = useFieldProps(props, {
    valuePropsMapper: ({ value, onChange }) => {
      const fieldProps: Record<string, unknown> = {};

      if (props.selectionMode === 'multiple') {
        fieldProps.selectedKeys = value || [];
      } else {
        fieldProps.selectedKey = value ?? null;
      }

      fieldProps.onSelectionChange = (key: Key | null | 'all' | Key[]) => {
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

  let {
    id,
    qa,
    label,
    'aria-label': ariaLabel,
    // The field's description and message describe the trigger, which is the
    // control, not the wrapper the rest of these props land on.
    'aria-describedby': ariaDescribedBy,
    extra,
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
    targetRef,
    placement = 'bottom start',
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
    defaultFocusedKey,
    showSelectAll,
    selectAllLabel = t('picker.all', 'All'),
    emptyLabel,
    items,
    header,
    footer,
    headerStyles,
    footerStyles,
    triggerStyles,
    renderSummary,
    isCheckable,
    allValueProps,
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
    sortSelectedToTop,
    onOpenChange,
    onLoadMore,
    hasMore,
    isLoadingMore,
    loadMoreMargin,
    listStateRef: externalListStateRef,
    ...otherProps
  } = props;

  const fieldLayout = splitFieldLayout(props);

  styles = fieldLayout.styles;

  useWarn(triggerTooltip !== undefined, TRIGGER_TOOLTIP_WARNING);

  // Warn if isCheckable is false in single selection mode
  useWarn(isCheckable === false && selectionMode === 'single', {
    key: ['picker-checkable-single-mode'],
    args: [
      'isCheckable=false is not recommended in single selection mode as it may confuse users about selection behavior.',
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

  // Ref to access internal ListBox state for collection API
  const internalListStateRef = useRef<ListState<T>>(null);

  // Sync internal ref with external ref if provided
  useEffect(() => {
    if (externalListStateRef && internalListStateRef.current) {
      externalListStateRef.current = internalListStateRef.current;
    }
  }, [externalListStateRef]);

  const latestSelectionRef = useRef<{
    single: string | null;
    multiple: string[];
  }>({
    single: effectiveSelectedKey != null ? String(effectiveSelectedKey) : null,
    multiple:
      selectionMode === 'multiple' && effectiveSelectedKeys !== 'all'
        ? (effectiveSelectedKeys || []).map(String)
        : [],
  });

  useEffect(() => {
    latestSelectionRef.current = {
      single:
        effectiveSelectedKey != null ? String(effectiveSelectedKey) : null,
      multiple:
        selectionMode === 'multiple' && effectiveSelectedKeys !== 'all'
          ? (effectiveSelectedKeys || []).map(String)
          : [],
    };
  }, [effectiveSelectedKey, effectiveSelectedKeys, selectionMode]);

  const selectionWhenClosed = useRef<{
    single: string | null;
    multiple: string[];
  }>({ single: null, multiple: [] });

  const sortSelectedToTopExplicit = sortSelectedToTop !== undefined;
  const shouldSortSelectedToTop = sortSelectedToTop ?? (items ? true : false);

  useWarn(sortSelectedToTopExplicit && shouldSortSelectedToTop && !items, {
    key: ['picker-sort-selected-to-top-children'],
    args: [
      'Picker: sortSelectedToTop only works with the items prop. Sorting will be skipped when using JSX children.',
    ],
  });

  useEffect(() => {
    if (!isPopoverOpen) {
      selectionWhenClosed.current = {
        single:
          effectiveSelectedKey != null ? String(effectiveSelectedKey) : null,
        multiple:
          selectionMode === 'multiple' && effectiveSelectedKeys !== 'all'
            ? (effectiveSelectedKeys || []).map(String)
            : [],
      };
    }
  }, [
    effectiveSelectedKey,
    effectiveSelectedKeys,
    isPopoverOpen,
    selectionMode,
  ]);

  // Sorted by the selection the popover opened with, never the live one, so
  // selecting while it's open moves nothing, even when the parent passes new
  // `items` on every render. New options (a page loaded on scroll, a server
  // search) are sorted the same way. A selection of `'all'` is an empty list
  // here, which sorts nothing.
  const finalItems = useMemo(() => {
    if (!items || !shouldSortSelectedToTop) return items;
    if (!isPopoverOpen) return items;

    const selectedKeySet = new Set<string>();

    if (selectionMode === 'multiple') {
      if (selectionWhenClosed.current.multiple.length === 0) {
        return items;
      }
      selectionWhenClosed.current.multiple.forEach((k) =>
        selectedKeySet.add(k),
      );
    } else if (selectionWhenClosed.current.single) {
      selectedKeySet.add(selectionWhenClosed.current.single);
    }

    if (selectedKeySet.size === 0) return items;

    const itemsArray = Array.isArray(items) ? items : Array.from(items);
    const selectedItems: T[] = [];
    const unselectedItems: T[] = [];

    itemsArray.forEach((item) => {
      const key = (item as any)?.key ?? (item as any)?.id;
      if (key != null && selectedKeySet.has(String(key))) {
        selectedItems.push(item);
      } else {
        unselectedItems.push(item);
      }
    });

    return [...selectedItems, ...unselectedItems];
  }, [items, shouldSortSelectedToTop, selectionMode, isPopoverOpen]);

  // Create local collection state for reading item data (labels, etc.)
  // This allows us to read item labels even before the popover opens
  const localCollectionState = useListState({
    children,
    items: finalItems, // Use sorted items to match what's shown in popover
    selectionMode: 'none', // Don't manage selection in this state
  });

  const selectedLabels = useMemo(() => {
    const collection = localCollectionState?.collection;

    if (selectionMode === 'multiple' && effectiveSelectedKeys === 'all') {
      if (!collection) return [];
      const labels: string[] = [];
      for (const item of collection) {
        if (item.type === 'item') {
          labels.push(item.textValue || String(item.key));
        }
      }
      return labels;
    }

    const keysToGet =
      selectionMode === 'multiple' && effectiveSelectedKeys !== 'all'
        ? effectiveSelectedKeys || []
        : effectiveSelectedKey != null
          ? [effectiveSelectedKey]
          : [];

    return keysToGet
      .map((key) => {
        const item = collection?.getItem(key);
        return item?.textValue || String(key);
      })
      .filter(Boolean);
  }, [
    selectionMode,
    effectiveSelectedKeys,
    effectiveSelectedKey,
    localCollectionState?.collection,
  ]);

  const hasSelection = selectedLabels.length > 0;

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
    setIsPopoverOpen(isOpen);
    if (!isOpen) {
      selectionWhenClosed.current = { ...latestSelectionRef.current };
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
        selectedKeys: effectiveSelectedKeys,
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
    hasSelection,
    placeholder,
    selectAllLabel,
  ]);

  const showClearButton =
    isClearable && hasSelection && !isDisabled && !isReadOnly;

  const validationIcon = getValidationIcon({ isInvalid, isValid });

  // Must be the SAME expression the trigger is painted with, not the raw
  // `theme`: this tells an action which surface it sits on, and validation
  // overrides the theme. With `theme="special"` on an invalid field the trigger
  // renders `danger` — a light surface — so forwarding `special` would hand the
  // action the strong dark-purple alpha ramp and make hover/press read far too
  // heavy.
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

  // A caller's `rightIcon` keeps the `rightIcon` slot: it accepts a render
  // function resolved against the trigger's mods, which only that slot does, and
  // it is also what a caller's `RightIcon` styles target. It replaces the
  // built-in control, exactly as before — including under `isLoading`, where the
  // spinner replaces it in turn.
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
            qa="PickerClearButton"
            // See `Select`: `ItemAction` names itself from `aria-label` or a
            // string `tooltip`, and warns for neither.
            aria-label={clearLabel ?? t('picker.clearValue', 'Clear value')}
            // No explicit `type`/`theme` — the default `current` type inherits
            // the trigger's own text color, which already carries validation
            // state here, so this renders exactly as the explicit theme did
            // while also following a custom theme.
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
  const triggerElement = (
    <ItemButton
      ref={triggerRef as any}
      data-popover-trigger
      qa={qa || 'PickerTrigger'}
      type={type}
      theme={paintedTheme}
      size={size}
      shape={shape}
      isDisabled={isDisabled || isLoading}
      data-input-type="picker"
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

    if (selectionMode === 'single') {
      latestSelectionRef.current.single =
        selection != null ? String(selection) : null;
    } else {
      if (selection === 'all') {
        latestSelectionRef.current.multiple = [];
      } else if (Array.isArray(selection)) {
        latestSelectionRef.current.multiple = processSelectionArray(selection);
      } else if (
        selection &&
        typeof selection === 'object' &&
        selection instanceof Set
      ) {
        latestSelectionRef.current.multiple = processSelectionArray(
          selection as Set<Key>,
        );
      } else {
        latestSelectionRef.current.multiple = [];
      }
    }

    onSelectionChange?.(selection);

    if (selectionMode === 'single') {
      handleOpenChange(false);
    }
  });

  const handleEscape = useEvent(() => {
    handleOpenChange(false);
  });

  const handleOptionClick = useEvent((key: Key) => {
    if ((selectionMode === 'multiple' && isCheckable) || key === '__ALL__') {
      handleOpenChange(false);
    }
  });

  const pickerField = (
    <PickerWrapper
      ref={ref}
      styles={styles}
      {...(filterComponentBaseProps(otherProps, { eventProps: true }) as Record<
        string,
        unknown
      >)}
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
            qa="PickerOverlay"
            aria-label={pickerAriaLabel}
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
              <ListBox
                isBare
                autoFocus
                defaultFocusedKey={defaultFocusedKey}
                items={items ? (finalItems as typeof props.items) : undefined}
                aria-label={pickerAriaLabel}
                selectedKey={
                  selectionMode === 'single' ? effectiveSelectedKey : undefined
                }
                selectedKeys={
                  selectionMode === 'multiple'
                    ? effectiveSelectedKeys
                    : undefined
                }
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
                disabledKeys={disabledKeys}
                focusOnHover={focusOnHover}
                shouldFocusWrap={shouldFocusWrap}
                selectionMode={selectionMode}
                isInvalid={isInvalid}
                isValid={isValid}
                isDisabled={isDisabled}
                isReadOnly={isReadOnly}
                isLoading={isLoading}
                stateRef={internalListStateRef}
                isCheckable={isCheckable}
                shape="popover"
                showSelectAll={showSelectAll}
                selectAllLabel={selectAllLabel}
                emptyLabel={emptyLabel}
                header={header}
                footer={footer}
                headerStyles={headerStyles}
                footerStyles={footerStyles}
                qa={`${props.qa || 'Picker'}ListBox`}
                allValueProps={allValueProps}
                onLoadMore={onLoadMore}
                hasMore={hasMore}
                isLoadingMore={isLoadingMore}
                loadMoreMargin={loadMoreMargin}
                onEscape={handleEscape}
                onOptionClick={handleOptionClick}
                onSelectionChange={handleSelectionChange}
              >
                {children as CollectionChildren<T>}
              </ListBox>
            </FocusScope>
          </Dialog>
        )}
      </DialogTrigger>
    </PickerWrapper>
  );

  return wrapWithField<Omit<CubePickerProps<T>, 'children'>>(pickerField, {
    ...props,
    ...fieldLayout.field,
    // The trigger's own. Handed on, it read as the legacy field `tooltip`.
    tooltip: undefined,
    labelProps: mergeProps(labelProps, props.labelProps),
  });
}) as unknown as (<T>(
  props: CubePickerProps<T> & { ref?: ForwardedRef<HTMLElement> },
) => ReactElement) & {
  Item: typeof ListBox.Item;
  Section: typeof BaseSection;
  Action: typeof ItemAction;
};

Picker.Item = ListBox.Item;

Picker.Section = BaseSection;

Picker.Action = ItemAction;
