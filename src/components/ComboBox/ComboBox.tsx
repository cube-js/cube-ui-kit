import {
  KeyboardEvent as AriaKeyboardEvent,
  AriaLabelingProps,
  CollectionChildren,
  FocusableRef,
  Key,
} from '@react-types/shared';
import { Styles, tasty } from '@tenphi/tasty';
import React, {
  ForwardedRef,
  forwardRef,
  ReactElement,
  ReactNode,
  RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useCollator, useFilter, useKeyboard } from 'react-aria';
import { Section as BaseSection, useListState } from 'react-stately';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { useLayoutEffect } from '../../hooks/use-layout-effect';
import { usePopoverSync } from '../../hooks/use-popover-sync';
import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { FieldBaseProps, TextFieldKeyboardProps } from '../../types/form';
import { isItemDisabled } from '../../utils/disabled-behavior';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { useFocus } from '../../utils/interactions';
import {
  isComposingKey,
  OVERLAY_KEYS,
  settleOverlayKey,
} from '../../utils/overlay-key-propagation';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { generateRandomId } from '../../utils/random';
import { getValidationMods } from '../../utils/resolve-validation-props';
import { wrapWithField } from '../../utils/wrap-with-field';
import { CollectionItem as Item } from '../CollectionItem/CollectionItem';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { getListBoxOptionId } from '../ListBox/option-id';
import { EmptyLabelStatus } from '../ListBoxPopover/EmptyLabelStatus';
import {
  filterCollectionNodes,
  getEdgeVisibleKey,
  getNextVisibleKey,
  ListStateLike,
  markKeyboardFocus,
} from '../ListBoxPopover/list-navigation';
import { ListBoxPopover } from '../ListBoxPopover/ListBoxPopover';
import { useCompositeFocus } from '../ListBoxPopover/use-composite-focus';
import { useDelayedLoading } from '../ListBoxPopover/use-delayed-loading';
import { getIdentifierTextServices } from '../TextInput/identifier-text-services';
import {
  CubeIdentifierInputProps,
  DEFAULT_INPUT_STYLES,
  INPUT_WRAPPER_STYLES,
} from '../TextInput/TextInputBase';
import { getValidationIcon } from '../ValidationIndicator/ValidationIndicator';

import {
  CollectionLike,
  collectOptions,
  findTypedOption,
  getItemLabel,
  highlightOption,
  resolveHighlightedKey,
  sortSelectedFirst,
} from './combo-box-options';

import type { ComponentBasePropsWithoutChildren } from '../../utils/component-base-props';

type FilterFn = (textValue: string, inputValue: string) => boolean;

export type PopoverTriggerAction = 'focus' | 'input' | 'manual';

const ComboBoxWrapperElement = tasty({
  qa: 'ComboBoxWrapper',
  styles: INPUT_WRAPPER_STYLES,
});

const InputElement = tasty({
  as: 'input',
  styles: DEFAULT_INPUT_STYLES,
});

export interface CubeComboBoxProps<T>
  extends
    ComponentBasePropsWithoutChildren,
    FieldLayoutStyleProps,
    FieldBaseProps<string | null | undefined>,
    CubeIdentifierInputProps {
  /** The selected key in controlled mode */
  selectedKey?: string | null;
  /** The default selected key in uncontrolled mode */
  defaultSelectedKey?: string | null;
  /** Callback fired when selection changes */
  onSelectionChange?: (key: string | null) => void;

  /** The input value in controlled mode */
  inputValue?: string;
  /** The default input value in uncontrolled mode */
  defaultInputValue?: string;
  /** Callback fired when input value changes */
  onInputChange?: (value: string) => void;
  /** Placeholder text for the input */
  placeholder?: string;
  /** Whether the input should have autofocus */
  autoFocus?: boolean;
  /** HTML autocomplete attribute for the input */
  autoComplete?: string;
  /** Callback fired when focus enters the component (input, trigger, or popover). Does not receive event object. */
  onFocus?: () => void;
  /** Callback fired when focus leaves the component entirely. Does not receive event object. */
  onBlur?: () => void;
  /**
   * Callback fired when a key is pressed on the input, before the built-in
   * key handling. Receives React Aria's keyboard event: `e.preventDefault()`
   * skips the built-in handling for the key. `Escape` and `Tab` go on to
   * ancestors, such as a surrounding dialog, unless ComboBox acts on them
   * (`Escape` closing the list or clearing the value) or the handler prevents
   * them; other keys stop at the input unless the handler calls
   * `e.continuePropagation()`.
   */
  onKeyDown?: TextFieldKeyboardProps['onKeyDown'];

  /**
   * When the list opens on its own: `'input'` on typing or a press in the
   * input, `'focus'` on focus as well, `'manual'` only from the chevron and
   * the arrow keys. Defaults to `'input'`.
   */
  popoverTrigger?: PopoverTriggerAction;

  /** Items for the listbox (alternative to children) */
  items?: Iterable<T>;
  /** Children for the listbox (static items or render function) */
  children?: ReactNode | ((item: T) => ReactElement);

  /**
   * Custom filter function for determining if an option should be included.
   * Pass `false` to disable internal filtering completely.
   */
  filter?: FilterFn | false;

  /**
   * Whether to allow entering custom values that are not in the predefined
   * options. The typed text is committed trimmed; empty text commits `null`.
   */
  allowsCustomValue?: boolean;
  /**
   * Whether to commit custom value on blur in allowsCustomValue mode (default:
   * true). When `false`, only Enter or a pick commits, and blur discards the
   * uncommitted text: the input shows the selected option's label again, or
   * nothing when no option is selected.
   */
  shouldCommitOnBlur?: boolean;
  /** Whether to clear selection and input on blur, or on Enter with the list closed, when the text names no selectable item (default: false, only applies to non-custom-value mode) */
  clearOnBlur?: boolean;
  /** Whether the combobox is clearable using ESC key or clear button */
  isClearable?: boolean;
  /** Callback called when the clear button is pressed */
  onClear?: () => void;

  /** Left input icon */
  icon?: ReactElement;
  /** Input decoration before the main input */
  prefix?: ReactNode;
  /** Input decoration after the main input */
  suffix?: ReactNode;
  /** Whether to hide the trigger button */
  hideTrigger?: boolean;
  /** Size of the combobox */
  size?: 'small' | 'medium' | 'large' | (string & {});

  /** Ref for accessing the input element */
  inputRef?: RefObject<HTMLInputElement>;
  /** Ref for accessing the wrapper element */
  wrapperRef?: RefObject<HTMLDivElement>;
  /** Ref for accessing the listbox element */
  listBoxRef?: RefObject<HTMLDivElement>;
  /** Ref for accessing the popover element */
  popoverRef?: RefObject<HTMLDivElement>;
  /** Ref for accessing the trigger button element */
  triggerRef?: FocusableRef<HTMLButtonElement>;

  /** Custom styles for the input */
  inputStyles?: Styles;
  /** Custom styles for the trigger button */
  triggerStyles?: Styles;
  /** Custom styles for the listbox */
  listBoxStyles?: Styles;
  /** Custom styles for the popover overlay */
  overlayStyles?: Styles;
  /** Custom styles for individual options */
  optionStyles?: Styles;
  /** Custom styles for sections */
  sectionStyles?: Styles;
  /** Custom styles for section headings */
  headingStyles?: Styles;
  /** Space between options, in pixels. Defaults to a hairline (`$item-gap`, `1px`). */
  listGap?: number;

  /** Whether the combobox is disabled */
  isDisabled?: boolean;
  /**
   * Whether the options are loading: the input shows a spinner. With
   * `emptyLabel`, a load also keeps an empty list open (see `emptyLabel`).
   */
  isLoading?: boolean;
  /**
   * The status the list shows when it has no options: typed text that
   * matches none, no items, or a load with none yet. With it set, the list
   * stays open and shows the label, which is not an option, instead of
   * closing. While `isLoading`, an empty list shows it once the load has run
   * for a second, so a fast load never flashes it, and a list already shown
   * stays through the load. Switch the text on `isLoading` to say the list is
   * loading. `null`, `false` or `''` keep the list closing when it is empty;
   * switch the label off with one of them rather than `undefined`, which also
   * removes the status that announces it, so its next text may not be
   * announced. Only a text label is announced: an element is shown but not
   * copied into that status.
   */
  emptyLabel?: ReactNode;
  /**
   * Called when the end of the list comes within `loadMoreMargin` of view, or
   * the options are too few to fill the list, while `hasMore` is true and
   * `isLoadingMore` is false. Append the next page to the options.
   *
   * A page that adds no options while `hasMore` stays true counts as a failed
   * one: it is asked for again only when the user scrolls towards the end, or
   * when the options or `hasMore` change.
   */
  onLoadMore?: () => void;
  /** Whether there are options left for `onLoadMore` to load. */
  hasMore?: boolean;
  /**
   * Whether the page `onLoadMore` asked for is loading. The list shows a
   * loading row after the last option, screen readers hear that more options
   * are loading, and `onLoadMore` waits until it is false again. The input's
   * spinner stays for `isLoading`, a load of new options.
   */
  isLoadingMore?: boolean;
  /**
   * How far before the end of the list to call `onLoadMore`, in pixels.
   * Defaults to the list's visible height, at least 200, as in ItemTable.
   */
  loadMoreMargin?: number;
  /** Keys of disabled items */
  disabledKeys?: Iterable<Key>;
  /** Whether to flip the popover placement */
  shouldFlip?: boolean;
  /** Placement direction for the popover */
  direction?: 'bottom' | 'top';
  /** Offset for the popover */
  overlayOffset?: number;
  /** Minimum padding in pixels between the popover and viewport edges */
  containerPadding?: number;
  /**
   * Whether the combobox is read-only: the list doesn't open, and neither
   * keys nor blur change the value or the text.
   */
  isReadOnly?: boolean;
  /** Suffix position goes before or after the validation and loading statuses */
  suffixPosition?: 'before' | 'after';
  /**
   * Sort selected item to the top when the popover opens.
   * Only works when using the `items` prop (data-driven mode).
   * Ignored when using JSX children.
   * @default true when items are provided, false when using JSX children
   */
  sortSelectedToTop?: boolean;
  /**
   * Callback called when the list shows or hides. Not called on mount, nor
   * while a list with no options to show stays hidden, as it does without
   * `emptyLabel`.
   */
  onOpenChange?: (isOpen: boolean) => void;
}

// ============================================================================
// Hook: useComboBoxState
// ============================================================================
interface UseComboBoxStateProps {
  selectedKey?: string | null;
  defaultSelectedKey?: string | null;
  inputValue?: string;
  defaultInputValue?: string;
  comboBoxId: string;
  triggerRef?: RefObject<HTMLElement | null>;
  popoverRef?: RefObject<HTMLElement | null>;
}

interface UseComboBoxStateReturn {
  effectiveSelectedKey: Key | null;
  /**
   * The uncontrolled input text. `null` until the user types, and again after
   * the text settles on the selection: the input then shows the selected
   * option's label, following the options as they load.
   */
  internalInputValue: string | null;
  isPopoverOpen: boolean;
  setIsPopoverOpen: (open: boolean) => void;
  setInternalSelectedKey: (key: Key | null) => void;
  setInternalInputValue: (value: string | null) => void;
  isControlledKey: boolean;
  isControlledInput: boolean;
}

function useComboBoxState({
  selectedKey,
  defaultSelectedKey,
  inputValue,
  defaultInputValue,
  comboBoxId,
  triggerRef,
  popoverRef,
}: UseComboBoxStateProps): UseComboBoxStateReturn {
  // Internal state for uncontrolled mode
  const [internalSelectedKey, setInternalSelectedKey] = useState<Key | null>(
    defaultSelectedKey ?? null,
  );
  const [internalInputValue, setInternalInputValue] = useState<string | null>(
    defaultInputValue ?? null,
  );

  const isControlledKey = selectedKey !== undefined;
  const isControlledInput = inputValue !== undefined;

  const effectiveSelectedKey = isControlledKey
    ? selectedKey
    : internalSelectedKey;

  // Popover state
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  usePopoverSync({
    menuId: comboBoxId,
    isOpen: isPopoverOpen,
    onClose: () => setIsPopoverOpen(false),
    triggerRef,
    containerRef: popoverRef,
  });

  return {
    effectiveSelectedKey,
    internalInputValue,
    isPopoverOpen,
    setIsPopoverOpen,
    setInternalSelectedKey,
    setInternalInputValue,
    isControlledKey,
    isControlledInput,
  };
}

// ============================================================================
// Hook: useSelectedLabel
// ============================================================================
interface UseSelectedLabelReturn {
  /**
   * The text the input shows for the selection: its option's label, else the
   * last label found for that key while the options leave it out (loading, a
   * refetch, a server-side search), else the key itself — a custom value or an
   * option that has not loaded yet.
   */
  selectedLabel: string;
  /**
   * The label of `key`'s option, remembered for the key so the input keeps it
   * when the same update drops the option.
   */
  pickLabel: (key: Key) => string;
}

function useSelectedLabel(
  collection: CollectionLike,
  selectedKey: Key | null,
): UseSelectedLabelReturn {
  const [knownLabel, setKnownLabel] = useState<{
    key: Key;
    label: string;
  } | null>(null);

  const pickLabel = (key: Key) => {
    const picked = getItemLabel(collection, key);

    setKnownLabel({ key, label: picked });

    return picked;
  };

  if (selectedKey == null) return { selectedLabel: '', pickLabel };

  const label = collection.getItem(selectedKey)?.textValue;

  if (
    label &&
    (knownLabel?.key !== selectedKey || knownLabel.label !== label)
  ) {
    setKnownLabel({ key: selectedKey, label });
  }

  const selectedLabel =
    label ||
    (knownLabel?.key === selectedKey ? knownLabel.label : String(selectedKey));

  return { selectedLabel, pickLabel };
}

// ============================================================================
// Hook: useComboBoxFiltering
// ============================================================================
interface UseComboBoxFilteringProps {
  effectiveInputValue: string;
  filter: FilterFn | false | undefined;
}

interface UseComboBoxFilteringReturn {
  filterFn: (nodes: Iterable<any>) => Iterable<any>;
  /** The nodes the typed text matches, whether or not the list is filtered. */
  matchTypedText: (nodes: Iterable<any>) => Iterable<any>;
  /** Whether the typed text is an option's label, compared like the filter. */
  isSameText: (textValue: string, text: string) => boolean;
  isFilterActive: boolean;
  setIsFilterActive: (active: boolean) => void;
}

function useComboBoxFiltering({
  effectiveInputValue,
  filter,
}: UseComboBoxFilteringProps): UseComboBoxFilteringReturn {
  const [isFilterActive, setIsFilterActive] = useState(false);

  const { contains } = useFilter({ sensitivity: 'base' });
  // The collator `useFilter` matches with, so the filter and the exact-match
  // check agree on case, accents and locale rules.
  const collator = useCollator({ usage: 'search', sensitivity: 'base' });

  const isSameText = (textValue: string, text: string) =>
    collator.compare(textValue.normalize('NFC'), text.normalize('NFC')) === 0;

  const textFilterFn: FilterFn =
    filter === false ? () => true : filter || contains;

  const matchTypedText = (nodes: Iterable<any>) =>
    filterCollectionNodes(nodes, effectiveInputValue.trim(), textFilterFn);

  // The list follows the typed text only while the filter is on.
  const filterFn = (nodes: Iterable<any>) =>
    isFilterActive ? matchTypedText(nodes) : nodes;

  return {
    filterFn,
    matchTypedText,
    isSameText,
    isFilterActive,
    setIsFilterActive,
  };
}

// ============================================================================
// Hook: useComboBoxKeyboard
// ============================================================================
interface UseComboBoxKeyboardProps {
  /** Whether the list is on screen, with options or its empty label. */
  isListShown: boolean;
  isReadOnly?: boolean;
  listStateRef: RefObject<any>;
  /**
   * Whether the typed text matches an option, even one the list hides, or
   * names the selection, even one the items no longer hold.
   */
  hasTypedMatch: () => boolean;
  allowsCustomValue?: boolean;
  effectiveInputValue: string;
  selectedKey: Key | null;
  /** The text the input shows for the selection. */
  selectedLabel: string;
  isClearable?: boolean;
  onSelectionChange: (selection: Key | Key[] | null) => void;
  /** Settles the typed text on an option by the rule blur uses. */
  onSettleTypedText: () => void;
  onClearValue: () => void;
  onOpenList: () => void;
  onCloseList: () => void;
  inputRef: RefObject<HTMLInputElement>;
  /** Called with the option the arrow keys moved virtual focus to. */
  onVirtualFocus: (key: Key) => void;
  onKeyDown?: TextFieldKeyboardProps['onKeyDown'];
}

function useComboBoxKeyboard({
  isListShown,
  isReadOnly,
  listStateRef,
  hasTypedMatch,
  allowsCustomValue,
  effectiveInputValue,
  selectedKey,
  selectedLabel,
  isClearable,
  onSelectionChange,
  onSettleTypedText,
  onClearValue,
  onOpenList,
  onCloseList,
  inputRef,
  onVirtualFocus,
  onKeyDown,
}: UseComboBoxKeyboardProps) {
  // Moves the virtual focus to `key`, if there is one, and scrolls it into view.
  const focusOption = (listState: ListStateLike, key: Key | null) => {
    if (key == null) return;

    markKeyboardFocus(listState);
    listState.selectionManager.setFocusedKey(key);
    listState.scrollToFocusedOption?.();
    onVirtualFocus(key);
  };

  const handleArrowKey = (e: AriaKeyboardEvent) => {
    e.preventDefault();

    if (!isListShown) {
      onOpenList();

      return;
    }

    const listState = listStateRef.current;

    if (listState) {
      focusOption(
        listState,
        getNextVisibleKey(listState, e.key === 'ArrowDown' ? 1 : -1),
      );
    }
  };

  // With `allowsCustomValue`, Enter commits the typed text, trimmed, and empty
  // text clears the selection. The selection's own label is already
  // committed.
  const commitTypedText = (e: AriaKeyboardEvent) => {
    const value = effectiveInputValue.trim();

    // A closed list lets Enter go on to submit the form with the value.
    if (isListShown || !value) e.preventDefault();

    if (value && selectedKey != null && value === selectedLabel) return;

    onSelectionChange(value || null);
  };

  const handleEnterKey = (e: AriaKeyboardEvent) => {
    const listState = isListShown ? listStateRef.current : null;
    // Read the highlight here rather than from the list: the list highlights
    // the first match a couple of frames after the text changes, and a fast
    // Enter comes first.
    const key = listState
      ? resolveHighlightedKey(listState, selectedKey)
      : null;

    if (key != null && isItemDisabled(listState, key)) {
      // A disabled option the arrow keys reached: Enter picks nothing, and the
      // list stays open.
      e.preventDefault();
    } else if (key != null) {
      e.preventDefault();
      listState.selectionManager.select(key, e);
      // Close even when the selection stays the same.
      onCloseList();
      inputRef.current?.focus();
    } else if (allowsCustomValue) {
      commitTypedText(e);
    } else if (!effectiveInputValue.trim() || !hasTypedMatch()) {
      // Text that names nothing, or none, clears the selection.
      e.preventDefault();
      onSelectionChange(null);
    } else {
      // Nothing is highlighted, as when the list is closed: the text settles
      // as it would on blur, and Enter goes on to submit the settled value.
      onCloseList();
      onSettleTypedText();
    }
  };

  // Returns whether Escape did something; otherwise it goes on to close a
  // surrounding dialog.
  const handleEscapeKey = (e: AriaKeyboardEvent) => {
    if (isListShown) {
      e.preventDefault();
      onCloseList();
      inputRef.current?.focus();

      return true;
    }

    // A list a load holds back would show later: Escape cancels it too, and
    // goes on as it does with the list closed. A closed list stays closed.
    onCloseList();

    if (effectiveInputValue && isClearable) {
      e.preventDefault();
      onClearValue();

      return true;
    }

    return false;
  };

  const handleEdgeKey = (e: AriaKeyboardEvent) => {
    if (!isListShown) return;

    e.preventDefault();

    const listState = listStateRef.current;

    if (listState) {
      focusOption(
        listState,
        getEdgeVisibleKey(listState, e.key === 'Home' ? 'first' : 'last'),
      );
    }
  };

  // Handles the key and returns whether it stays at the input.
  const handleKey = (e: AriaKeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        handleArrowKey(e);
        return true;
      case 'Enter':
        handleEnterKey(e);
        return true;
      case 'Escape':
        return handleEscapeKey(e);
      case 'Home':
      case 'End':
        handleEdgeKey(e);
        return true;
      case 'Tab':
        // Focus moves on, so the list closes; Tab itself is never held.
        if (isListShown) onCloseList();
        return false;
      default:
        return true;
    }
  };

  const { keyboardProps } = useKeyboard({
    onKeyDown: (e) => {
      // The user's handler runs first, and a key it prevents is theirs: skip
      // the built-in handling. Read `isDefaultPrevented()`, not
      // `defaultPrevented` — `useKeyboard` hands over a copy of the event whose
      // `defaultPrevented` field is fixed at the moment it was made.
      onKeyDown?.(e);

      if (e.isDefaultPrevented()) {
        // A prevented Escape or Tab stays here even if the handler also
        // continued it, as in every field.
        settleOverlayKey(e);

        return;
      }

      if (isComposingKey(e)) {
        // The IME has the key, but Safari's key that ends a composition still
        // reaches the overlay, so Escape and Tab follow the rule.
        settleOverlayKey(e);

        return;
      }

      // A read-only field neither opens, picks nor clears. Escape and Tab go
      // on to a surrounding dialog unless handled here, as for any field.
      if ((isReadOnly || !handleKey(e)) && OVERLAY_KEYS.has(e.key)) {
        e.continuePropagation();
      }
    },
  });

  return { keyboardProps };
}

// ============================================================================
// Component: ComboBoxInput
// ============================================================================
interface ComboBoxInputProps {
  customizationProps: ReturnType<typeof pickBaseCustomizationProps>;
  qa?: string;
  inputRef: RefObject<HTMLInputElement>;
  id?: string;
  value: string;
  placeholder?: string;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  autoFocus?: boolean;
  autoComplete?: string;
  isIdentifier?: boolean;
  size: string;
  mods: Record<string, any>;
  inputStyles?: Styles;
  keyboardProps: any;
  focusProps: any;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
  onPointerDown: () => void;
  onClick: () => void;
  /** Whether the list is on screen, with options or its empty label. */
  isListShown: boolean;
  comboBoxId: string;
  /** The id of the option under virtual focus, while the popover is open. */
  activeDescendant?: string;
  /**
   * The caller's naming and the field's description and message. The input is
   * the control, so they belong on it rather than on the wrapper.
   */
  ariaProps: AriaLabelingProps;
  isInvalid?: boolean;
}

const ComboBoxInput = forwardRef<HTMLInputElement, ComboBoxInputProps>(
  function ComboBoxInput(
    {
      qa,
      customizationProps,
      inputRef,
      id,
      value,
      placeholder,
      isDisabled,
      isReadOnly,
      isRequired,
      autoFocus,
      autoComplete,
      isIdentifier,
      size,
      mods,
      inputStyles,
      keyboardProps,
      focusProps,
      onChange,
      onFocus,
      onPointerDown,
      onClick,
      isListShown,
      comboBoxId,
      activeDescendant,
      ariaProps,
      isInvalid,
    },
    ref,
  ) {
    const combinedRef = useCombinedRefs(ref, inputRef);

    return (
      <InputElement
        {...customizationProps}
        ref={combinedRef}
        qa={qa}
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        isDisabled={isDisabled}
        readOnly={isReadOnly}
        autoFocus={autoFocus}
        {...getIdentifierTextServices(isIdentifier, { autoComplete })}
        autoComplete={autoComplete}
        {...(autoFocus ? { 'data-autofocus': '' } : undefined)}
        onChange={onChange}
        onFocus={onFocus}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onBlur={focusProps.onBlur}
        {...keyboardProps}
        styles={inputStyles}
        mods={mods}
        data-size={size}
        data-input-type="combobox"
        role="combobox"
        // `ComboBox` builds its own trigger rather than going through a
        // react-aria field hook, so nothing else would announce that the field
        // is mandatory — the label marker alone is not exposed to assistive
        // technology.
        aria-required={isRequired || undefined}
        aria-expanded={isListShown}
        aria-haspopup="listbox"
        aria-controls={
          isListShown ? `ComboBoxListBox-${comboBoxId}` : undefined
        }
        // Typing filters the options.
        aria-autocomplete="list"
        aria-activedescendant={activeDescendant}
        aria-invalid={isInvalid || undefined}
        {...ariaProps}
      />
    );
  },
);

// ============================================================================
// Main Component: ComboBox
// ============================================================================
export const ComboBox = forwardRef(function ComboBox<T extends object>(
  props: CubeComboBoxProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  props = useFieldProps(props, {
    valuePropsMapper: ({ value, onChange }) => {
      return {
        // Form value maps to selectedKey (the committed value) in both modes
        selectedKey: value ?? null,
        onSelectionChange(val: string | null) {
          // Commit selection changes to the form
          onChange(val);
        },
      };
    },
  });

  const { t } = useI18n();

  let {
    qa,
    label,
    extra,
    labelStyles,
    isRequired,
    necessityIndicator,
    isInvalid,
    isValid,
    id,
    icon,
    prefix,
    isDisabled,
    autoFocus,
    autoComplete = 'off',
    isIdentifier,
    wrapperRef,
    inputRef,
    triggerRef,
    popoverRef,
    listBoxRef,
    isLoading,
    emptyLabel,
    onLoadMore,
    hasMore,
    isLoadingMore,
    loadMoreMargin,
    inputStyles,
    optionStyles,
    triggerStyles,
    listBoxStyles,
    overlayStyles,
    suffix,
    hideTrigger,
    message,
    description,
    size = 'medium',
    direction = 'bottom',
    shouldFlip = true,
    popoverTrigger = 'input',
    suffixPosition = 'before',
    filter,
    styles,
    labelSuffix,
    selectedKey,
    defaultSelectedKey,
    inputValue,
    defaultInputValue,
    onInputChange,
    isClearable,
    onClear,
    placeholder,
    allowsCustomValue,
    shouldCommitOnBlur = true,
    clearOnBlur,
    items,
    children: renderChildren,
    sectionStyles,
    headingStyles,
    listGap,
    isReadOnly,
    overlayOffset = 8,
    containerPadding = 8,
    onSelectionChange: externalOnSelectionChange,
    sortSelectedToTop: sortSelectedToTopProp,
    onOpenChange,
    onFocus,
    onBlur,
    onKeyDown,
    form,
  } = props;

  // Generate a unique ID for this combobox instance
  const comboBoxId = useMemo(() => generateRandomId(), []);

  // Hoist the wrapper/popover ref normalization above `useComboBoxState` so
  // the popover-sync inside it sees stable, attached refs. Other ref combines
  // happen below alongside the legacy ordering.
  // The field's ref is the wrapper's, with or without the field chrome.
  wrapperRef = useCombinedRefs(wrapperRef, ref);
  popoverRef = useCombinedRefs(popoverRef);

  // State management hook
  const {
    effectiveSelectedKey,
    internalInputValue,
    isPopoverOpen,
    setIsPopoverOpen,
    setInternalSelectedKey,
    setInternalInputValue,
    isControlledKey,
    isControlledInput,
  } = useComboBoxState({
    selectedKey,
    defaultSelectedKey,
    inputValue,
    defaultInputValue,
    comboBoxId,
    triggerRef: wrapperRef as RefObject<HTMLElement | null>,
    popoverRef: popoverRef as RefObject<HTMLElement | null>,
  });

  // Default to true if items are provided, false otherwise
  const sortSelectedToTop = sortSelectedToTopProp ?? (items ? true : false);

  const fieldLayout = splitFieldLayout(props);

  styles = fieldLayout.styles;

  inputRef = useCombinedRefs(inputRef);
  triggerRef = useCombinedRefs(triggerRef);
  listBoxRef = useCombinedRefs(listBoxRef);

  // The selection the options are sorted by. It follows the selection while
  // the list is closed and holds still while it is open, so a pick doesn't
  // reorder the list under the pointer.
  const [sortKey, setSortKey] = useState(effectiveSelectedKey);

  if (!isPopoverOpen && sortKey !== effectiveSelectedKey) {
    setSortKey(effectiveSelectedKey);
  }

  // Sort items with selected on top if enabled
  const sortedItems =
    items && sortSelectedToTop ? sortSelectedFirst(items, sortKey) : items;

  // Preserve the original `children` (may be a render function) before we
  // potentially overwrite it.
  let children: ReactNode = renderChildren as ReactNode;

  const renderFn = renderChildren as unknown;

  if (sortedItems && typeof renderFn === 'function') {
    try {
      const itemsArray = Array.from(sortedItems as Iterable<any>);
      children = itemsArray.map((item, idx) => {
        const rendered = (renderFn as (it: any) => ReactNode)(item);
        if (
          React.isValidElement(rendered) &&
          (rendered as ReactElement).key == null
        ) {
          return React.cloneElement(rendered as ReactElement, {
            key: (rendered as any)?.key ?? item?.key ?? idx,
          });
        }

        return rendered as ReactNode;
      });
    } catch {
      // If conversion fails, proceed with the original children
    }
  }

  // Create local collection state for reading item data (labels, etc.)
  // This allows us to read item labels even before the popover opens
  const localCollectionState = useListState({
    children: children as CollectionChildren<T>,
    items: sortedItems,
    disabledKeys: props.disabledKeys,
    selectionMode: 'none', // Don't manage selection in this state
  });

  const { selectedLabel, pickLabel } = useSelectedLabel(
    localCollectionState.collection,
    effectiveSelectedKey,
  );
  const effectiveInputValue = isControlledInput
    ? (inputValue as string)
    : (internalInputValue ?? selectedLabel);

  // Filtering hook
  const {
    filterFn,
    matchTypedText,
    isSameText,
    isFilterActive,
    setIsFilterActive,
  } = useComboBoxFiltering({
    effectiveInputValue,
    filter,
  });

  // The options the typed text leaves in the list.
  const filteredOptions = collectOptions(
    filterFn(localCollectionState.collection),
  );
  // The options the typed text matches, also while the list shows every
  // option, as after the arrow keys open it on text that matches none.
  const getTypedOptions = () =>
    collectOptions(matchTypedText(localCollectionState.collection));
  const hasResults = filteredOptions.length > 0;
  // A label that renders nothing leaves the list closing when it is empty, so
  // `emptyLabel={query && 'No matches'}` works.
  const hasEmptyLabel =
    emptyLabel != null && emptyLabel !== false && emptyLabel !== '';
  const hasLongLoad = useDelayedLoading(!!isLoading);
  // Whether the list showed on the last render.
  const [wasListShown, setWasListShown] = useState(false);
  // With `emptyLabel`, a list with no options shows the label instead of
  // closing. While loading, an empty list waits for the load to run a while
  // before it appears, so a fast load never flashes the label, and one already
  // shown stays, so a search that empties it doesn't hide it between
  // keystrokes.
  const shouldShowPopover =
    isPopoverOpen &&
    (hasResults ||
      (hasEmptyLabel && (!isLoading || hasLongLoad || wasListShown)));

  if (wasListShown !== shouldShowPopover) setWasListShown(shouldShowPopover);

  // Screen readers hear the label once the list settles on it, not while a
  // load is still running.
  const announcesEmptyLabel = shouldShowPopover && !hasResults && !isLoading;

  // Report the list showing or hiding, as the user sees it: not on mount, and
  // not for text that reopens an empty list keystroke after keystroke.
  const reportedOpenRef = useRef(shouldShowPopover);

  useEffect(() => {
    if (reportedOpenRef.current === shouldShowPopover) return;

    reportedOpenRef.current = shouldShowPopover;
    onOpenChange?.(shouldShowPopover);
  }, [shouldShowPopover, onOpenChange]);

  const { isFocused, focusProps } = useFocus();

  // ---- selection and text -------------------------------------------------
  // Writes the selected key, unless it is controlled. It does not report:
  // each outcome calls `onSelectionChange` itself, in the order it has always
  // fired relative to `onInputChange`.
  const setSelectedKey = (key: Key | null) => {
    if (!isControlledKey) setInternalSelectedKey(key);
  };

  // Settles the uncontrolled text on the selection, so it shows the selected
  // option's label — the controlled one when a parent declines a change — and
  // reports `label`, the text for the selection being settled on, when it
  // differs from the text shown now.
  const showSelectionLabel = (label: string) => {
    if (!isControlledInput) setInternalInputValue(null);
    if (label !== effectiveInputValue) onInputChange?.(label);
  };

  // ---- blur ---------------------------------------------------------------
  // Blur reports only what it changes.
  const clearSelectionAndInput = () => {
    if (effectiveSelectedKey != null) {
      externalOnSelectionChange?.(null);
      setSelectedKey(null);
    }

    showSelectionLabel('');
  };

  // Reset input to show current selection (or empty if none)
  const restoreSelectedLabel = () => showSelectionLabel(selectedLabel);

  // In allowsCustomValue mode: commit the trimmed text if it's non-empty and
  // nothing is selected, clear the selection if the text is empty. Otherwise,
  // including with `shouldCommitOnBlur={false}`, the input shows the selection
  // again and the uncommitted text is dropped.
  const settleCustomValueOnBlur = () => {
    const value = effectiveInputValue.trim();

    if (shouldCommitOnBlur && value && effectiveSelectedKey == null) {
      externalOnSelectionChange?.(value);
      setSelectedKey(value);
      showSelectionLabel(value);
    } else if (!value) {
      clearSelectionAndInput();
    } else {
      restoreSelectedLabel();
    }
  };

  // In non-custom-value mode, on blur and on an Enter that has no option to
  // pick: auto-select the exact match, or the only option the text matches,
  // unless it is disabled; keep a selected item even when it is disabled;
  // clear invalid input (no selectable match) when clearOnBlur is set or the
  // input is empty.
  const settleTypedOption = () => {
    const matchKey = findTypedOption(
      getTypedOptions(),
      effectiveInputValue,
      effectiveSelectedKey,
      (key) => isItemDisabled(localCollectionState, key),
      isSameText,
    );

    if (matchKey != null && matchKey !== effectiveSelectedKey) {
      setSelectedKey(matchKey);
      showSelectionLabel(pickLabel(matchKey));
      externalOnSelectionChange?.(matchKey as string);
    } else if (
      matchKey == null &&
      (clearOnBlur || !effectiveInputValue.trim())
    ) {
      clearSelectionAndInput();
    } else {
      restoreSelectedLabel();
    }
  };

  // Composite blur handler - fires when focus leaves the entire component
  const handleCompositeBlur = useEvent(() => {
    setIsPopoverOpen(false);

    // A read-only field keeps its value and text.
    if (isReadOnly) {
      // Nothing to settle.
    } else if (allowsCustomValue) {
      settleCustomValueOnBlur();
    } else {
      settleTypedOption();
    }

    onBlur?.();
    setIsFilterActive(false);
  });

  // Composite focus hook - handles focus tracking across wrapper and portaled popover
  const { compositeFocusProps } = useCompositeFocus({
    wrapperRef,
    popoverRef,
    onFocus,
    onBlur: handleCompositeBlur,
    isDisabled,
  });

  let validationIcon = getValidationIcon({ isInvalid, isValid });

  // Ref to access internal ListBox state
  const listStateRef = useRef<any>(null);
  // The option under virtual focus, mirrored in state for the input's
  // `aria-activedescendant`: the listbox's own state update does not re-render
  // this component.
  const [activeOptionKey, setActiveOptionKey] = useState<Key | null>(null);

  // Selection change handler
  const handleSelectionChange = useEvent((selection: Key | Key[] | null) => {
    // Extract single key from selection (we only support single selection)
    const key = Array.isArray(selection) ? selection[0] : selection;

    setSelectedKey(key ?? null);
    setIsFilterActive(false);
    showSelectionLabel(key != null ? pickLabel(key) : '');
    externalOnSelectionChange?.(key as string | null);

    // Close popover after selection
    setIsPopoverOpen(false);

    // Focus input
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  });

  const lastSyncedSelectedKey = useRef<Key | null | undefined>(undefined);
  const selectionClearedByTyping = useRef(false);

  // Input change handler
  const handleInputChange = useEvent(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;

      // Update input value
      if (!isControlledInput) {
        setInternalInputValue(value);
      }
      onInputChange?.(value);

      const trimmed = value.trim();
      setIsFilterActive(trimmed.length > 0);

      // Only clear selection in allowsCustomValue mode
      // In normal mode, typing just filters - selection stays until explicitly changed
      if (allowsCustomValue && effectiveSelectedKey != null) {
        selectionClearedByTyping.current = true;
        if (!isControlledKey) {
          setInternalSelectedKey(null);
        }
        externalOnSelectionChange?.(null);
      }

      // Open popover based on trigger
      if (popoverTrigger !== 'manual' && value && !isPopoverOpen) {
        setIsPopoverOpen(true);
      }
    },
  );

  // When a controlled selection changes, the uncontrolled text settles on it
  // and shows its label, which follows the options as they load.
  useEffect(() => {
    const preserveTypedInput = selectionClearedByTyping.current;
    selectionClearedByTyping.current = false;
    // Only run when selectedKey is controlled but inputValue is uncontrolled
    if (!isControlledKey || isControlledInput) return;

    // Skip if the key hasn't actually changed (prevents unnecessary resets when collection rebuilds)
    if (
      lastSyncedSelectedKey.current !== undefined &&
      lastSyncedSelectedKey.current === effectiveSelectedKey
    ) {
      return;
    }

    lastSyncedSelectedKey.current = effectiveSelectedKey;

    // Acknowledging the selection cleared by this edit must not erase the
    // text that caused it. Later external clears still reset the input.
    if (preserveTypedInput && effectiveSelectedKey == null) return;

    setInternalInputValue(null);
  }, [
    isControlledKey,
    isControlledInput,
    effectiveSelectedKey,
    effectiveInputValue,
    setInternalInputValue,
  ]);

  // Clear button logic
  let hasValue = allowsCustomValue
    ? effectiveInputValue !== ''
    : effectiveSelectedKey != null;
  let showClearButton = isClearable && hasValue && !isDisabled && !isReadOnly;

  // Opens the list, showing every option when the typed text matches none. A
  // read-only field never opens it.
  const openList = () => {
    if (isReadOnly || isDisabled) return;
    if (!hasResults) setIsFilterActive(false);

    setIsPopoverOpen(true);
  };

  // The chevron toggles the list and leaves focus in the input.
  const toggleList = () => {
    if (shouldShowPopover) {
      setIsPopoverOpen(false);
    } else {
      openList();
    }

    inputRef.current?.focus();
  };

  // Input focus handler
  const handleInputFocus = useEvent((e: React.FocusEvent<HTMLInputElement>) => {
    // Call focus props handler if it exists
    focusProps.onFocus?.(e as any);

    if (popoverTrigger === 'focus' && !isPopoverOpen) {
      openList();
    }
  });

  // Whether the pointer went down on the input itself. The field's label
  // forwards its own click to the input, and that click only focuses.
  const pressStartedOnInputRef = useRef(false);

  // A press in the input opens a closed list, focused or not, with the options
  // the typed text leaves. Text that matches nothing keeps the list hidden, so
  // a press that moves the caret doesn't change what Enter commits; the
  // chevron and the arrow keys show every option instead. A press on an open
  // list only moves the caret.
  const handleInputClick = () => {
    const isInputPress = pressStartedOnInputRef.current;

    pressStartedOnInputRef.current = false;

    if (!isInputPress || popoverTrigger === 'manual') return;
    if (!shouldShowPopover && hasResults) openList();
  };

  // Input blur handler - just handles internal focus props
  const handleInputBlur = useEvent((e: React.FocusEvent<HTMLInputElement>) => {
    focusProps.onBlur?.(e as any);
  });

  // Clear function
  let clearValue = useEvent(() => {
    // Clear input
    if (!isControlledInput) {
      setInternalInputValue(null);
    }
    onInputChange?.('');

    // Clear selection
    setSelectedKey(null);
    externalOnSelectionChange?.(null);

    // Close popover
    if (isPopoverOpen) {
      setIsPopoverOpen(false);
    }

    // Focus input
    inputRef.current?.focus();

    onClear?.();
  });

  // Keyboard navigation hook
  const { keyboardProps } = useComboBoxKeyboard({
    isListShown: shouldShowPopover,
    isReadOnly,
    listStateRef,
    hasTypedMatch: () =>
      (effectiveSelectedKey != null &&
        isSameText(selectedLabel, effectiveInputValue.trim())) ||
      getTypedOptions().length > 0,
    allowsCustomValue,
    effectiveInputValue,
    selectedKey: effectiveSelectedKey,
    selectedLabel,
    isClearable,
    onSelectionChange: handleSelectionChange,
    onSettleTypedText: () => {
      settleTypedOption();
      // As after a pick, the list shows every option when it opens again.
      setIsFilterActive(false);
    },
    onClearValue: clearValue,
    onOpenList: openList,
    onCloseList: () => setIsPopoverOpen(false),
    inputRef,
    onVirtualFocus: setActiveOptionKey,
    onKeyDown,
  });

  if (icon) {
    icon = <div data-element="InputIcon">{icon}</div>;

    if (prefix) {
      prefix = (
        <>
          {icon}
          {prefix}
        </>
      );
    } else {
      prefix = icon;
    }
  }

  let mods = {
    ...getValidationMods({ isInvalid, isValid }),
    disabled: isDisabled,
    readonly: !!isReadOnly,
    hovered: false,
    focused: isFocused,
    loading: isLoading,
    prefix: !!prefix,
    suffix: true,
    clearable: showClearButton,
    ...props.mods,
  };

  // The list is at least as wide as the field, measured as it shows.
  const [comboBoxWidth, setComboBoxWidth] = useState<number>();

  // Without `emptyLabel`, a list with no options closes. With it, the list
  // stays open, hidden only while a load holds back its label.
  useEffect(() => {
    if (isPopoverOpen && !hasResults && !hasEmptyLabel) {
      setIsPopoverOpen(false);
    }
  }, [isPopoverOpen, hasResults, hasEmptyLabel, setIsPopoverOpen]);

  // The options on screen, so options that land in an open list, as a search
  // that ran with the list open does, are highlighted too.
  const shownOptionKeys = filteredOptions
    .map((option) => String(option.key))
    .join('\0');

  // Highlight an option once the list shows, and again whenever the typed
  // text filters the list or its options change, so the input's active
  // descendant follows the option Enter picks. The list mounts its collection
  // over the next few frames.
  useLayoutEffect(() => {
    if (!shouldShowPopover) return;

    setComboBoxWidth(wrapperRef.current?.offsetWidth);

    let attempts = 0;
    let frame = 0;

    const tick = () => {
      const key = highlightOption(listStateRef.current, effectiveSelectedKey);

      if (key != null) setActiveOptionKey(key);

      attempts += 1;

      if (key == null && attempts < 8) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(tick);
    });

    return () => cancelAnimationFrame(frame);
  }, [
    shouldShowPopover,
    effectiveSelectedKey,
    effectiveInputValue,
    shownOptionKeys,
    wrapperRef,
  ]);

  // Only an option the filter keeps is rendered.
  const activeDescendant =
    shouldShowPopover &&
    activeOptionKey != null &&
    filteredOptions.some((option) => option.key === activeOptionKey)
      ? getListBoxOptionId(`ComboBoxListBox-${comboBoxId}`, activeOptionKey)
      : undefined;

  const comboBoxField = (
    <ComboBoxWrapperElement
      ref={wrapperRef}
      mods={mods}
      styles={styles}
      data-size={size}
      {...compositeFocusProps}
    >
      {prefix ? <div data-element="Prefix">{prefix}</div> : null}
      <ComboBoxInput
        customizationProps={pickBaseCustomizationProps(props)}
        qa={qa || 'ComboBox'}
        inputRef={inputRef}
        id={id}
        value={effectiveInputValue}
        placeholder={placeholder}
        isDisabled={isDisabled}
        isReadOnly={isReadOnly}
        isRequired={isRequired}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        isIdentifier={isIdentifier}
        size={size}
        mods={mods}
        inputStyles={inputStyles}
        keyboardProps={keyboardProps}
        focusProps={{ ...focusProps, onBlur: handleInputBlur }}
        isListShown={shouldShowPopover}
        comboBoxId={comboBoxId}
        activeDescendant={activeDescendant}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        onPointerDown={() => {
          pressStartedOnInputRef.current = true;
        }}
        onClick={handleInputClick}
        ariaProps={{
          'aria-label': (props as AriaLabelingProps)['aria-label'],
          'aria-labelledby': (props as AriaLabelingProps)['aria-labelledby'],
          'aria-describedby': (props as AriaLabelingProps)['aria-describedby'],
        }}
        isInvalid={isInvalid}
      />
      {/* The input shows the label, so a native `<form>` submits the key from here. */}
      {props.name ? (
        <input
          type="hidden"
          // `useFieldProps` has turned a tuple path into its key; `props`
          // keeps its declared type.
          name={props.name as string}
          value={effectiveSelectedKey ?? ''}
          disabled={isDisabled}
        />
      ) : null}
      {emptyLabel !== undefined ? (
        <EmptyLabelStatus>
          {announcesEmptyLabel ? emptyLabel : null}
        </EmptyLabelStatus>
      ) : null}
      <div data-element="Suffix">
        {suffixPosition === 'before' ? suffix : null}
        {isLoading ? <LoadingIcon data-element="InputIcon" /> : validationIcon}
        {suffixPosition === 'after' ? suffix : null}
        {showClearButton && (
          <Item.Action
            excludeFromTabOrder
            icon={<CloseIcon />}
            size={size}
            // No `theme` — the default `current` type inherits the input's own
            // text color, which is already validation-tinted, so the button
            // matches the text beside it exactly instead of using the fixed
            // `danger.clear` palette.
            qa="ComboBoxClearButton"
            data-no-trigger={hideTrigger ? '' : undefined}
            data-popover-dismiss=""
            aria-label={t('comboBox.clearValue', 'Clear value')}
            onPress={clearValue}
          />
        )}
        {!hideTrigger ? (
          // Pointer-only, as is the clear button: the input opens, closes
          // and clears from the keyboard itself.
          <Item.Action
            ref={triggerRef}
            excludeFromTabOrder
            data-popover-trigger
            icon={<DirectionIcon to={shouldShowPopover ? 'up' : 'down'} />}
            qa="ComboBoxTrigger"
            mods={{
              pressed: shouldShowPopover,
              disabled: isDisabled,
              loading: isLoading,
            }}
            data-size={size}
            isDisabled={isDisabled}
            styles={triggerStyles}
            aria-expanded={shouldShowPopover}
            aria-haspopup="listbox"
            aria-label={t('comboBox.showOptions', 'Show options')}
            onPress={toggleList}
          />
        ) : null}
      </div>
      <ListBoxPopover
        isOpen={shouldShowPopover}
        triggerRef={wrapperRef as RefObject<HTMLElement>}
        popoverRef={popoverRef}
        listBoxRef={listBoxRef}
        direction={direction}
        shouldFlip={shouldFlip}
        overlayOffset={overlayOffset}
        containerPadding={containerPadding}
        comboBoxWidth={comboBoxWidth}
        listBoxId={`ComboBoxListBox-${comboBoxId}`}
        overlayStyles={overlayStyles}
        listBoxStyles={listBoxStyles}
        optionStyles={optionStyles}
        sectionStyles={sectionStyles}
        headingStyles={headingStyles}
        listGap={listGap}
        selectedKey={effectiveSelectedKey}
        // A press in the field, such as one that moves the caret, keeps the
        // list open; the chevron toggles it on its own.
        shouldCloseOnTriggerInteraction={false}
        isDisabled={isDisabled}
        disabledKeys={props.disabledKeys}
        items={sortedItems}
        listStateRef={listStateRef}
        label={label}
        ariaLabel={(props as any)['aria-label']}
        compositeFocusProps={compositeFocusProps}
        // A list with no options shows only its empty label, not the headings
        // of sections that have none.
        filter={hasResults ? filterFn : () => []}
        size={size}
        emptyLabel={emptyLabel}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        loadMoreMargin={loadMoreMargin}
        onSelectionChange={handleSelectionChange}
        onClose={() => setIsPopoverOpen(false)}
      >
        {children}
      </ListBoxPopover>
    </ComboBoxWrapperElement>
  );

  const { children: _, ...propsWithoutChildren } = props;

  return wrapWithField<Omit<CubeComboBoxProps<T>, 'children'>>(comboBoxField, {
    ...propsWithoutChildren,
    ...fieldLayout.field,
  });
}) as unknown as (<T>(
  props: CubeComboBoxProps<T> & { ref?: ForwardedRef<HTMLDivElement> },
) => ReactElement) & { Item: typeof Item; Section: typeof BaseSection };

ComboBox.Item = Item;

ComboBox.Section = BaseSection;
