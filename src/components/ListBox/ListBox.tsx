import { useHover } from '@react-aria/interactions';
import { IconMinus } from '@tabler/icons-react';
// The helpers come through react-virtual, so a consumer gets them from the
// same copy of virtual-core as the virtualizer.
import {
  elementScroll,
  observeElementOffset,
  useVirtualizer,
  Virtualizer,
} from '@tanstack/react-virtual';
import { mergeStyles, Styles, tasty } from '@tenphi/tasty';
import {
  ComponentProps,
  DOMAttributes,
  ForwardedRef,
  forwardRef,
  memo,
  MutableRefObject,
  ReactElement,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  RefObject,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AriaListBoxProps,
  DropTarget,
  mergeProps as mergeAriaProps,
  useDraggableItem,
  useDropIndicator,
  useFocusRing,
  useKeyboard,
  useListBox,
  useListBoxSection,
  useOption,
  VisuallyHidden,
} from 'react-aria';
import {
  Section as BaseSection,
  DraggableCollectionState,
  DroppableCollectionState,
  ListProps,
  ListState,
  useListState,
} from 'react-stately';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { useWarn } from '../../hooks/use-warn';
import { useI18n } from '../../i18n/use-i18n';
import { CheckIcon } from '../../icons/CheckIcon';
import { GripVerticalIcon } from '../../icons/GripVerticalIcon';
import { Icon } from '../../icons/Icon';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { SIZE_NAME_TO_KEY, SIZES } from '../../tokens/sizes';
import {
  getDisabledBehavior,
  isItemDisabled,
} from '../../utils/disabled-behavior';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { useFocus } from '../../utils/interactions';
import { mergeProps } from '../../utils/merge-props';
import { useOptionOriginPress } from '../../utils/option-origin-press';
import { allowOverlayKeysToPropagate } from '../../utils/overlay-key-propagation';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import {
  getValidationMods,
  getValidationTheme,
} from '../../utils/resolve-validation-props';
import {
  getLongestRows,
  rangeWithRows,
  useHeldWidth,
} from '../../utils/virtual-width';
import { watchListEnd } from '../../utils/watch-list-end';
import { wrapWithField } from '../../utils/wrap-with-field';
import {
  CollectionItem,
  CubeCollectionItemProps,
  filterCollectionItemProps,
  filterSelectionItemProps,
  getValueSelectionState,
} from '../CollectionItem/CollectionItem';
import { isItemLifted } from '../DraggableCollection/is-item-lifted';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { Item } from '../Item/Item';
import {
  hasLinkModifier,
  ITEM_LINK,
  ItemLinkData,
  useItemLink,
  useModifiedLinkPress,
} from '../Item/item-link';
import { ItemWithNativeLinks } from '../Item/ItemWithNativeLinks';
// Import Menu styled components for header and footer
import {
  StyledDivider,
  StyledFooter,
  StyledHeader,
  StyledSectionHeading,
} from '../Menu/styled';

import { DraggableListBox } from './DraggableListBox';
import { EMPTY_ROW_STYLES } from './empty-row';
import { ListBoxLinksContext } from './ListBoxLinksContext';
import { getListBoxOptionId } from './option-id';
import { useDefaultFocusKey } from './use-default-focus-key';
import { useDisabledFocusReset } from './use-disabled-focus-reset';
import { useHeldObject } from './use-held-object';

import type { SelectionManager } from '@react-stately/selection';
import type {
  Collection,
  CollectionBase,
  Node as CollectionNode,
  Key,
} from '@react-types/shared';
import type { FieldBaseProps } from '../../types';
import type { ComponentBasePropsWithoutChildren } from '../../utils/component-base-props';

const ListBoxWrapperElement = tasty({
  qa: 'ListBox',
  styles: {
    display: 'grid',
    gridColumns: '1sf',
    gridRows: 'max-content max-content max-content 1sf max-content',
    flow: 'column',
    gap: 0,
    position: 'relative',
    radius: {
      '': '1cr',
      '[data-shape="popover"]': '(1cr - 1bw)',
      '[data-shape="plain"]': '0',
    },
    // The inner corners the header and footer round to. A card has a border
    // inside its `1cr`; a popover has none, inside a dialog's `1cr` border.
    // FilterListBox's list (`searchable`) closes FilterListBox's box.
    '$list-inner-radius': {
      '': '(1cr - 1bw)',
      '[data-shape="plain"]': '0',
      searchable: 'inherit',
    },
    fill: {
      '': false,
      readonly: '#surface-2',
      // A disabled list has no fill, and FilterListBox fills its own box.
      'disabled | searchable': false,
    },
    color: '#dark-02',
    transition: 'theme',
    outline: {
      '': '#primary-accent-text.0',
      'invalid & focused': '#danger.50',
      focused: '#primary-accent-text',
    },
    border: {
      '': true,
      readonly: '#border.5',
      'readonly & @hc': true,
      focused: '#primary-text',
      valid: '#success-text.50',
      invalid: '#danger-text.50',
      disabled: true,
      '[data-shape="plain"] | [data-shape="popover"] | searchable': false,
    },
  },
});

const ListElement = tasty({
  as: 'ul',
  styles: {
    // The space between options. Set from `listGap`, which also hands the
    // same number to the virtualizer.
    '$list-gap': '$item-gap',
    // Virtualized, the options share one grid cell, each moved down to its
    // offset (`ListBoxItem`), so the widest one rendered sizes the list, and a
    // popover sized to its content (see `utils/virtual-width.ts`).
    display: {
      '': 'block',
      virtualized: 'grid',
    },
    gridColumns: {
      '': false,
      virtualized: '1sf',
    },
    // The space kept below the last option. Padding, so `listStyles` can take
    // it away, and outside the content box, where a virtualized list sets its
    // own height.
    padding: {
      '': '.5x bottom',
      // Empty, the list sits under its empty label and takes no space.
      empty: 0,
    },
    listStyle: 'none',
    boxSizing: 'content-box',
    margin: {
      '': '.5x .5x 0 .5x',
      '[data-shape="plain"] | empty': '0',
    },
    height: 'max-content',
    // Virtualized, the options are moved by a transform, which takes no space,
    // so the list takes its height from this spacer in their cell: every
    // option, measured or estimated. As content, it leaves a `listStyles`
    // height in charge, such as a `max` cap.
    position: {
      '': false,
      virtualized: 'relative',
    },
    Spacer: {
      $: '&::after',
      content: '""',
      display: 'block',
      hide: {
        '': true,
        virtualized: false,
      },
      gridArea: '1 / 1',
      height: '$list-virtual-height',
    },
  },
});

// NEW: dedicated scroll container for ListBox
const ListBoxScrollElement = tasty({
  as: 'div',
  styles: {
    display: 'grid',
    gridColumns: '1sf',
    gridRows: '1sf',
    overflow: 'auto',
    scrollbar: 'styled',

    // An empty row after the list, as wide as the list has been
    // (`useHeldWidth`). Its `100%` floor and cap count only when the list is
    // sized to its content, so it keeps a popover from narrowing but never
    // widens the list. Here, not in the list, as a reorderable list swaps its
    // `ul` when a search starts.
    HeldWidth: {
      $: '&::after',
      content: '""',
      display: 'block',
      width: '100% $list-held-width 100%',
      height: 0,
    },
  },
});

// The options' own styles, with 'all' modifier support. They extend `Item`'s,
// so a map without a default keeps Item's default.
const LIST_BOX_ITEM_STYLES: Styles = {
  display: 'grid',
  margin: {
    '': '$list-gap bottom',
    // Mid-drag the last option is followed by a drop indicator, which takes
    // the gap back (`ListBoxDropIndicatorElement`). Not `:has(~ …)`: see
    // AGENTS.md → Styling.
    ':last-child': '0',
    all: '.5x',
  },
  // oxlint-disable-next-line tasty/require-default-state -- extends Item's own map (see above)
  cursor: {
    'readonly & !disabled': 'default',
  },
  // Inside the option: options sit a hairline apart, so a ring outside one
  // would cover its neighbour, and the scroll box would clip it at the edges.
  // oxlint-disable-next-line tasty/prefer-shorthand-property -- every `Item` variant sets its own whole `outline` and would drop an offset folded into one here
  outlineOffset: {
    '': '(-1 * $outline-offset)',
    'lifted & @media(forced-colors: active)': '(-2 * $ring-width)',
  },
  // Virtualized, the option shares the list's one grid cell and sits at the
  // offset the virtualizer gives it.
  position: 'relative',
  // Held by a keyboard drag, the option takes the look of the chip a pointer
  // drag shows, in its place and over its neighbours.
  zIndex: { '': false, lifted: 1 },
  shadow: { '': false, lifted: '0 1x 3x #shadow' },
  // oxlint-disable-next-line tasty/require-default-state -- extends Item's own map (see above)
  fill: { lifted: '#surface' },
  // oxlint-disable-next-line tasty/require-default-state -- extends Item's own map (see above)
  border: { lifted: true },
  // Forced colors drop the shadow and give every option a border, so there a
  // thicker edge marks the lifted one.
  // oxlint-disable-next-line tasty/require-default-state -- extends Item's own map (see above)
  outline: {
    'lifted & @media(forced-colors: active)': '(2 * $ring-width) #border',
  },
  gridArea: {
    '': false,
    virtual: '1 / 1',
  },
  alignSelf: {
    '': false,
    virtual: 'start',
  },
  transform: {
    '': false,
    virtual: 'translateY($option-virtual-offset)',
  },
  Icon: {
    // oxlint-disable-next-line tasty/require-default-state -- extends Item's own map (see above)
    cursor: {
      draggable: 'grab',
    },
    // oxlint-disable-next-line tasty/require-default-state -- extends Item's own map (see above)
    opacity: {
      gripIcon: '.4',
      'gripIcon & hovered': '1',
    },
    // oxlint-disable-next-line tasty/require-default-state -- extends Item's own map (see above)
    transition: {
      draggable: 'opacity',
    },
  },
};

const ListBoxItem = tasty(Item, {
  as: 'li',
  disableActionsFocus: true,
  styles: LIST_BOX_ITEM_STYLES,
});

// An option with a destination (`SearchComboBox.Item` with `to` or `href`).
const ListBoxLinkItem = tasty(ItemWithNativeLinks, {
  as: 'li',
  disableActionsFocus: true,
  styles: LIST_BOX_ITEM_STYLES,
});

// Horizontal drop indicator for DnD reordering
const ListBoxDropIndicatorElement = tasty({
  as: 'li',
  styles: {
    zIndex: 10,
    position: 'relative',
    pointerEvents: 'none',
    height: 0,
    // After the last option: cancels the `$list-gap` that option keeps while
    // it is not the last child, so the list holds its height mid-drag. An
    // `optionStyles` margin replaces that gap, and this then overshoots.
    margin: {
      '': 0,
      ':last-child': '(-1 * $list-gap) top',
    },
    opacity: {
      '': 0,
      'drop-target': 1,
    },

    Indicator: {
      $: '>',
      position: 'absolute',
      // A marker line in device pixels, not a border.
      '$drop-indicator-size': '2px',
      // Centred in the gap between two options, or on the edge of the list.
      inset: {
        '': '($drop-indicator-size / -2 - $list-gap / 2) top, .5x left right',
        ':first-child | :last-child':
          '($drop-indicator-size / -2) top, .5x left right',
      },
      height: '$drop-indicator-size',
      // Forced colors keep a system color, and repaint any other with the page's.
      fill: { '': '#primary', '@media(forced-colors: active)': 'Highlight' },
      radius: 'round',
    },
  },
});

// The end of the list, which the load-more observer watches: zero height,
// right after the last row, so a row scrolled into view brings it into view at
// any margin. In flow it follows the last option. Virtualized, the options are
// moved by a transform and the spacer's height is where the last one ends.
const LoadMoreSentinelElement = tasty({
  as: 'li',
  styles: {
    display: 'block',
    height: 0,
    // In flow after the last option: cancels the `$list-gap` that option keeps
    // while it is not the last child, as the drop indicator does. A section
    // keeps no gap to cancel.
    margin: {
      '': '(-1 * $list-gap) top',
      'virtualized | sections': 0,
    },
    position: {
      '': false,
      virtualized: 'absolute',
    },
    inset: {
      '': false,
      virtualized: '$list-virtual-height 0 auto 0',
    },
  },
});

const SectionWrapperElement = tasty({
  as: 'li',
  styles: {
    display: 'block',
  },
});

const SectionListElement = tasty({
  qa: 'ListBoxSectionList',
  as: 'ul',
  styles: {
    display: 'flex',
    gap: '0',
    flow: 'column',
    margin: '0',
    padding: '0',
    listStyle: 'none',
  },
});

// Checkbox component for multiple selection options
const ListBoxCheckbox = tasty({
  as: 'div',
  styles: {
    display: 'grid',
    placeItems: 'center',
    radius: '.5r',
    width: '(2x - 2bw)',
    height: '(2x - 2bw)',
    flexShrink: 0,
    transition: 'theme',
    opacity: {
      '': 0,
      'selected | indeterminate | hovered | focused': 1,
    },
    fill: {
      '': '#surface',
      'selected | indeterminate': '#primary',
      'invalid & !(selected | indeterminate)': '#surface',
      'invalid & (selected | indeterminate)': '#danger',
      readonly: '#surface-2',
      disabled: '#dark.12',
    },
    color: {
      '': '#clear',
      'selected | indeterminate': '#white',
      'readonly & !disabled & (selected | indeterminate)': '#dark-02',
    },
    border: {
      '': '#dark.30',
      invalid: '#danger',
      'disabled | ((selected | indeterminate) & !invalid & !readonly)':
        '#clear',
    },
  },
});

const ListBoxCheckboxWrapper = tasty({
  as: 'div',
  styles: {
    display: 'grid',
    placeItems: 'center',
    placeContent: 'center',
    cursor: {
      '': '$pointer',
      readonly: 'default',
    },
    placeSelf: 'stretch',
  },
});

function renderCheckboxIcon({
  isSelected,
  isDisabled,
  isReadOnly,
  isFocused,
  isHovered,
  isInvalid,
  isValid,
}: {
  isSelected: boolean;
  isDisabled: boolean;
  isReadOnly?: boolean;
  isFocused: boolean;
  isHovered: boolean;
  isInvalid?: boolean;
  isValid?: boolean;
}) {
  const mods = {
    selected: isSelected,
    disabled: isDisabled,
    readonly: isReadOnly,
    focused: isFocused,
    hovered: isHovered,
    ...getValidationMods({ isInvalid, isValid }),
  };

  return (
    <ListBoxCheckboxWrapper data-element="CheckboxWrapper" mods={mods}>
      <ListBoxCheckbox data-element="Checkbox" mods={mods}>
        <CheckIcon size={12} stroke={3} />
      </ListBoxCheckbox>
    </ListBoxCheckboxWrapper>
  );
}

export interface CubeListBoxProps<T>
  extends
    Omit<
      AriaListBoxProps<T>,
      'autoFocus' | 'selectedKeys' | 'defaultSelectedKeys' | 'onSelectionChange'
    >,
    CollectionBase<T>,
    FieldBaseProps<Key | readonly Key[] | null | undefined>,
    ComponentBasePropsWithoutChildren,
    FieldLayoutStyleProps {
  /** Custom styles for the list container */
  listStyles?: Styles;
  /** Custom styles for individual options */
  optionStyles?: Styles;
  /**
   * Substring to highlight within each option's (text) children. Typically the
   * current search query. Matching is case-insensitive.
   */
  optionHighlight?: string;
  /** Custom styles for section containers */
  sectionStyles?: Styles;
  /** Custom styles for section headings */
  headingStyles?: Styles;
  /**
   * Space between options, in pixels. Defaults to a hairline (`$item-gap`, `1px`). It
   * applies to flat, virtualized, sectioned and reorderable lists alike.
   */
  listGap?: number;
  /** Whether the ListBox is disabled */
  isDisabled?: boolean;
  /** The selected key in controlled single selection mode */
  selectedKey?: Key | null;
  /** The selected keys in controlled multiple selection mode. Use "all" to select all items or an array of keys */
  selectedKeys?: 'all' | Key[];
  /** The default selected key in uncontrolled single selection mode */
  defaultSelectedKey?: Key | null;
  /** The default selected keys in uncontrolled multiple selection mode. Use "all" to select all items or an array of keys */
  defaultSelectedKeys?: 'all' | Key[];
  /** Callback fired when selection changes */
  onSelectionChange?: (key: Key | null | 'all' | Key[]) => void;
  /** The selection mode of the ListBox */
  selectionMode?: 'single' | 'multiple';
  /** Ref for accessing the list DOM element */
  listRef?: RefObject<HTMLUListElement | null>;
  /** Whether to disallow empty selection */
  disallowEmptySelection?: boolean;
  /**
   * Whether `onSelectionChange` should fire even when the new selection equals the
   * current one (e.g. re-selecting the already-selected item with `disallowEmptySelection`).
   * React Stately suppresses such duplicate events by default. Popover-based wrappers
   * (Picker, FilterPicker) rely on the duplicate event to close the popover on re-select.
   */
  allowDuplicateSelectionEvents?: boolean;
  /** Whether to wrap focus when reaching the end of the list */
  shouldFocusWrap?: boolean;
  /**
   * The option focused first, instead of the first selected option: when the
   * list autofocuses (`autoFocus`, as Picker's list does each time it opens)
   * and when focus enters it with no option focused yet (Tab or Shift+Tab).
   * For example an action row at the top of the list, so that Enter runs it
   * rather than unchecking a selected option. While it is disabled or missing
   * (on autofocus: missing when the list mounts), the list focuses what it
   * would without it. Focusing it never selects it.
   */
  defaultFocusedKey?: Key;
  /**
   * Ref to access the internal ListState instance.
   * This allows parent components to access selection state and other list functionality.
   */
  stateRef?: RefObject<any | null>;

  /**
   * Whether moving the pointer over an option will move DOM focus to that option.
   * Leave it off for components that keep DOM focus outside (e.g. searchable FilterListBox).
   * Defaults to false.
   */
  focusOnHover?: boolean;
  /** Custom header content displayed above the list */
  header?: ReactNode;
  /** Custom footer content displayed below the list */
  footer?: ReactNode;
  /** Custom styles for the header */
  headerStyles?: Styles;
  /** Custom styles for the footer */
  footerStyles?: Styles;
  /** Additional modifiers for styling the ListBox */
  mods?: Record<string, boolean>;
  /** Size variant of the ListBox */
  size?: 'small' | 'medium' | 'large';

  /**
   * When `true`, clicking an already-selected item keeps it selected instead of toggling it off,
   * and `onSelectionChange` reports that item again. Applies in single selection mode, whether
   * `selectionMode` is set or left to its default. Useful when embedding ListBox inside
   * components like ComboBox.
   */
  disableSelectionToggle?: boolean;

  /**
   * Whether to use virtual focus for keyboard navigation.
   * When true, DOM focus stays outside individual option elements (useful for searchable lists).
   * Defaults to false for backward compatibility.
   */
  shouldUseVirtualFocus?: boolean;

  /**
   * For a list whose focused option is moved from an input outside it, as
   * FilterListBox's search input does: whether focus is within that input's
   * component. The focused option is marked only while it is `true`. Unset, the
   * list's own focus decides, and with `shouldUseVirtualFocus` the focused
   * option is always marked.
   */
  isFocusWithin?: boolean;

  /**
   * Callback fired when the focused option changes, whatever moved it: a key, a
   * pointer, or the list itself as the option goes. `null` when none is focused.
   * An input outside the list names the option from it (`aria-activedescendant`).
   */
  onFocusedKeyChange?: (key: Key | null) => void;

  /**
   * Callback fired when the user presses Escape key.
   * When provided, this prevents React Aria's default Escape behavior (selection reset).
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
   * Whether to show the "Select All" checkbox in multiple selection mode.
   * It sits above the list as its own Tab stop and shows checked once every
   * selectable item the list shows is selected. A press selects every item
   * (`'all'`), or once checked takes the items shown out of the selection.
   * Under a `filter` it acts only on the items shown, and selected items the
   * filter hides stay selected.
   */
  showSelectAll?: boolean;

  /**
   * Label for the "Select All" option. Defaults to "Select All".
   */
  selectAllLabel?: ReactNode;

  /**
   * Props to apply to the "Select All" option.
   */
  allValueProps?: Partial<CubeCollectionItemProps<T>>;

  /**
   * Filter function to apply to the collection nodes.
   * Takes an iterable of nodes and returns a filtered iterable.
   * Useful for implementing search/filter functionality.
   */
  filter?: (nodes: Iterable<any>) => Iterable<any>;

  /**
   * Label to display when the list is empty (no items available).
   * Defaults to "No items".
   * It wraps to the list's width, so a long message, or an action in it, stays in view.
   */
  emptyLabel?: ReactNode;

  /**
   * Visual shape of the ListBox styling.
   * - `card` (default): Standard card styling with border and margin
   * - `plain`: No border, no margin, no radius - suitable for embedded use
   * - `popover`: No border, but keeps margin and radius - suitable for overlay use
   * Defaults to 'card'.
   */
  shape?: 'card' | 'plain' | 'popover';

  /**
   * Enable drag-and-drop reordering of list items.
   * When enabled, virtualization is disabled and each item gets a drag handle.
   * @default false
   */
  isReorderable?: boolean;

  /**
   * Callback when items are reordered via drag-and-drop.
   * Called with the new array of item keys in their new order.
   */
  onReorder?: (newOrder: string[]) => void;

  /**
   * Called when the end of the list comes within `loadMoreMargin` of view, or
   * the options are too few to fill the list, while `hasMore` is true and
   * `isLoadingMore` is false. Append the next page to the options. Focus does
   * not wrap past the last loaded option while more can load.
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
   * are loading, and `onLoadMore` waits until it is false again.
   */
  isLoadingMore?: boolean;
  /**
   * How far before the end of the list to call `onLoadMore`, in pixels.
   * Defaults to the list's visible height, at least 200, as in ItemTable.
   */
  loadMoreMargin?: number;
}

/**
 * Where a list starts in its scroll element: below its own top margin. From
 * layout, not client rects: a scaled ancestor (a popover's opening animation,
 * a zoomed page) scales those but not the scroll offset.
 */
function getListOffset(
  list: HTMLElement | null,
  scrollElement: HTMLElement | null,
): number {
  if (!list || !scrollElement) return 0;

  return list.offsetParent === scrollElement
    ? list.offsetTop
    : list.offsetTop - scrollElement.offsetTop - scrollElement.clientTop;
}

/**
 * How long an option's text is, standing in for its width when the longest
 * rows are chosen (`getLongestRows`): a block description sits under the
 * label, an inline one beside it.
 */
function getOptionTextLength(item: CollectionNode<unknown>): number {
  const label = item.textValue?.length ?? 0;
  const { description, descriptionPlacement } = item.props ?? {};
  const descriptionLength =
    typeof description === 'string' ? description.length : 0;

  return descriptionPlacement === 'block'
    ? Math.max(label, descriptionLength)
    : label + descriptionLength;
}

/**
 * Whether `items` are the `previous` options with any new ones after them, at
 * the end of the list or of a section: a page appended, or the same options
 * again. A section is compared by its options, as a search changes those and
 * leaves the sections.
 */
function isAppendedTo(
  items: readonly CollectionNode<unknown>[],
  previous: readonly CollectionNode<unknown>[],
): boolean {
  if (items === previous) return true;

  return (
    items.length >= previous.length &&
    previous.every((item, index) => {
      const next = items[index];

      if (next.key !== item.key) return false;

      return (
        item.type !== 'section' ||
        isAppendedTo([...next.childNodes], [...item.childNodes])
      );
    })
  );
}

/** The element of the option keyed `key`, when the list has rendered it. */
function getOptionElement(
  scrollElement: HTMLElement,
  key: Key,
): HTMLElement | null {
  return scrollElement.querySelector(`[data-key="${CSS.escape(String(key))}"]`);
}

/** How often react-virtual scrolls to an index before it gives up. */
const MAX_INDEX_SCROLLS = 10;

/**
 * Calls `onSettled` once `scrollToIndex` leaves the list alone. A frame after
 * its scroll, react-virtual checks where the list is. If the option isn't
 * there, as when the rows it rendered are taller than estimated, it scrolls
 * again a frame later. This looks right after each of those checks.
 */
function onIndexScrollSettled(
  virtualizer: Virtualizer<HTMLDivElement, Element>,
  index: number,
  align: 'auto' | 'start' | 'center' | 'end',
  onSettled: () => void,
  scrolls = 1,
) {
  const view = virtualizer.targetWindow ?? window;

  view.requestAnimationFrame(() => {
    const target = virtualizer.getOffsetForIndex?.(index, align)?.[0];
    const offset = virtualizer.scrollOffset ?? 0;

    // The tolerance is react-virtual's own.
    if (
      target == null ||
      Math.abs(target - offset) <= 1.01 ||
      scrolls === MAX_INDEX_SCROLLS
    ) {
      onSettled();

      return;
    }

    view.requestAnimationFrame(() =>
      onIndexScrollSettled(virtualizer, index, align, onSettled, scrolls + 1),
    );
  });
}

/**
 * Brings the option keyed `key` wholly into view, scrolling as little as it
 * takes. One a virtualized list hasn't rendered is scrolled to by its index,
 * which renders it: returns true then, and calls `onSettled` once that scroll
 * is over.
 */
function scrollToOption(
  scrollElement: HTMLElement,
  key: Key,
  items: readonly CollectionNode<unknown>[],
  virtualizer: Virtualizer<HTMLDivElement, Element> | null,
  isKeptForFocus: boolean,
  onSettled: () => void,
): boolean {
  const itemElement = getOptionElement(scrollElement, key);

  // An option rendered only because it has focus is scrolled to by index, as
  // an unrendered one: the virtualizer lands it in the list's coordinates.
  if (!itemElement || isKeptForFocus) {
    const index = items.findIndex((item) => item.key === key);

    if (!virtualizer || index === -1) return false;

    // Which end `auto` stands for depends on where the list is now.
    const align = virtualizer.getOffsetForIndex?.(index, 'auto')?.[1] ?? 'auto';

    virtualizer.scrollToIndex(index, { align: 'auto' });
    onIndexScrollSettled(virtualizer, index, align, onSettled);

    return true;
  }

  const scrollTop = scrollElement.scrollTop;
  const viewportBottom = scrollTop + scrollElement.clientHeight;
  const itemRect = itemElement.getBoundingClientRect();
  const scrollRect = scrollElement.getBoundingClientRect();

  // The option's position in the scroll element.
  const itemTop = itemRect.top - scrollRect.top + scrollTop;
  const itemBottom = itemTop + itemRect.height;

  if (itemTop < scrollTop || itemBottom > viewportBottom) {
    itemElement.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }

  return false;
}

/** Rows the virtualizer renders past each end of the visible range. */
const OVERSCAN = 10;

/** The index of the option with `key` among virtualized rows, or -1. */
function getRowIndex(
  items: readonly CollectionNode<unknown>[],
  key: Key | null,
  isVirtualized: boolean,
) {
  if (!isVirtualized || key == null) return -1;

  return items.findIndex((item) => item.key === key);
}

/** `rows` with `index` too, when it is a row they don't hold yet. */
function withRow(rows: readonly number[], index: number) {
  return index >= 0 && !rows.includes(index) ? [...rows, index] : rows;
}

/**
 * Whether the row at `index` is rendered only to keep it focused: not one of
 * the always rendered `rows`, and out of the range the virtualizer renders.
 * Before the virtualizer has a range, it isn't known, so it isn't.
 */
function isOutOfRange(
  index: number,
  rows: readonly number[],
  range: { startIndex: number; endIndex: number } | null | undefined,
) {
  if (index < 0 || !range || rows.includes(index)) return false;

  return (
    index < range.startIndex - OVERSCAN || index > range.endIndex + OVERSCAN
  );
}

/** The loading row's key, for the virtualizer and React. */
const LOADING_ROW_KEY = '__ListBoxLoadingMore__';

const ignore = () => {};

/**
 * A state whose selection can't change, while its focus still moves. The
 * selection manager makes every change, a key, a press and "Select All" alike,
 * through its state's `setSelectedKeys`, so ignoring that one fixes the
 * selection for every caller of the state, a search input's keys included.
 *
 * Both objects inherit rather than copy: the state reads its focus through
 * getters, which a copy would freeze.
 */
function lockSelection<T>(state: ListState<T>): ListState<T> {
  const manager = state.selectionManager;
  const selection = Object.create(manager['state'], {
    setSelectedKeys: { value: ignore },
  });

  return {
    ...state,
    selectionManager: Object.create(manager, { state: { value: selection } }),
  };
}

/** How many options and sections there are, and the last one's key. */
function getNodesValue(nodes: Iterable<CollectionNode<any>>) {
  let count = 0;
  let lastKey: Key | null = null;

  for (const node of nodes) {
    count++;
    lastKey = node.key;

    if (node.type !== 'section') continue;

    for (const child of node.childNodes) {
      count++;
      lastKey = child.key;
    }
  }

  return `${count}:${lastKey}`;
}

/** A collection with no options, for a list state that isn't needed. */
const NO_OPTIONS: ListProps<any> = { children: [], selectionMode: 'none' };

/**
 * The "Select All" row: a tri-state checkbox above the list rather than an
 * option in it, since it acts on the options instead of being one. Being
 * outside the listbox keeps the listbox's children to options and groups, and
 * makes it a Tab stop of its own, which a list in virtual focus (searchable
 * lists) could not offer as an option.
 */
const SelectAllOption = ({
  label,
  isSelected,
  isIndeterminate,
  isDisabled,
  isReadOnly,
  isCheckable,
  size = 'medium',
  onClick,
  focusProps,
  allValueProps = {},
}: {
  label?: ReactNode;
  isSelected: boolean;
  isIndeterminate: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isCheckable?: boolean;
  size?: 'small' | 'medium' | 'large';
  /** `propagate` is false for a press on the checkbox mark, which only toggles */
  onClick: (propagate: boolean) => void;
  /** Tells the list when the row has focus */
  focusProps: DOMAttributes<HTMLElement>;
  allValueProps?: Partial<CubeCollectionItemProps<any>>;
}) => {
  const { t } = useI18n();
  const { hoverProps, isHovered } = useHover({
    isDisabled: isDisabled || isReadOnly,
  });
  const { focusProps: focusRingProps, isFocusVisible } = useFocusRing();
  const resolvedLabel =
    label === '' || label === undefined || label === null
      ? t('listBox.selectAll', 'Select All')
      : label;

  const markIcon = isIndeterminate ? (
    <Icon size={12} stroke={3} aria-hidden="true">
      <IconMinus />
    </Icon>
  ) : (
    <CheckIcon size={12} stroke={3} />
  );

  const checkboxMods = {
    selected: isSelected,
    disabled: isDisabled,
    readonly: isReadOnly,
    hovered: isHovered,
    indeterminate: isIndeterminate,
  };

  const checkboxIcon = isCheckable ? (
    <ListBoxCheckboxWrapper data-element="CheckboxWrapper" mods={checkboxMods}>
      <ListBoxCheckbox data-element="Checkbox" mods={checkboxMods}>
        {(isIndeterminate || isSelected) && markIcon}
      </ListBoxCheckbox>
    </ListBoxCheckboxWrapper>
  ) : null;

  const handleClick = (e: ReactMouseEvent<HTMLElement>) => {
    // A click on the checkbox mark only toggles; one on the label also tells
    // the list's owner, which closes a picker on it.
    const checkbox = e.currentTarget.querySelector(
      '[data-element="CheckboxWrapper"]',
    );

    onClick(!checkbox?.contains(e.target as Node));
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== ' ') return;

    // Space toggles a checkbox, and must neither scroll nor reach a shortcut.
    e.preventDefault();
    e.stopPropagation();
    onClick(false);
  };

  return (
    <>
      <ListBoxItem
        as="div"
        role="checkbox"
        aria-checked={isIndeterminate ? 'mixed' : isSelected}
        aria-readonly={isReadOnly || undefined}
        data-size={size}
        size={size}
        isDisabled={isDisabled}
        icon={checkboxIcon}
        mods={{
          listboxitem: true,
          // As a mod rather than `isSelected`, which would add an
          // `aria-selected` a checkbox does not take.
          selected: isSelected,
          disabled: isDisabled,
          readonly: isReadOnly,
          checkable: isCheckable,
          hovered: isHovered,
          focused: isFocusVisible,
          indeterminate: isIndeterminate,
          all: true, // Important: this preserves the 'all' modifier
        }}
        {...mergeProps(hoverProps, focusRingProps, focusProps, allValueProps, {
          tabIndex: isDisabled ? undefined : 0,
          onClick: handleClick,
          onKeyDown: handleKeyDown,
        })}
      >
        {resolvedLabel}
      </ListBoxItem>
      <StyledDivider as="div" role="presentation" />
    </>
  );
};

/** The keys of the options a user can select in a collection: not disabled. */
function getSelectableKeys(
  collection: Collection<CollectionNode<unknown>>,
  disabledKeys: Set<Key>,
): Key[] {
  const keys: Key[] = [];

  for (const key of collection.getKeys()) {
    const node = collection.getItem(key);

    if (
      node?.type === 'item' &&
      !disabledKeys.has(key) &&
      !node.props?.isDisabled
    ) {
      keys.push(key);
    }
  }

  return keys;
}

/**
 * The selection a "Select All" press leaves. While it isn't checked, the press
 * selects all (`'all'`), or under a filter adds the options shown. Once it is,
 * the press takes the options shown out of the selection: selected options
 * the list doesn't show, hidden by a filter or not among its options, stay.
 * `hiddenKeys` are the selectable options a filter hides.
 */
function getSelectAllSelection(
  isAllSelected: boolean,
  selection: 'all' | Set<Key>,
  shownKeys: Key[],
  hiddenKeys: Key[],
): 'all' | Set<Key> {
  if (!isAllSelected) {
    return selection === 'all' || hiddenKeys.length === 0
      ? 'all'
      : new Set([...selection, ...shownKeys]);
  }

  if (selection === 'all') return new Set(hiddenKeys);

  const next = new Set(selection);

  for (const key of shownKeys) next.delete(key);

  return next;
}

/**
 * Whether every option a user can select is selected, which checks "Select
 * All". Disabled options don't count, and a list with nothing to select is
 * never all selected.
 */
function isEverySelectableSelected(
  collection: Collection<CollectionNode<unknown>>,
  selectionManager: SelectionManager,
): boolean {
  if (selectionManager.rawSelection === 'all') return true;

  let hasSelectable = false;

  for (const key of collection.getKeys()) {
    if (
      collection.getItem(key)?.type !== 'item' ||
      !selectionManager.canSelectItem(key)
    ) {
      continue;
    }

    if (!selectionManager.isSelected(key)) return false;

    hasSelectable = true;
  }

  return hasSelectable;
}

/**
 * A public selection prop as the Set-based value React Stately expects: a key
 * array (or `'all'`, passed through) in multiple mode, a single key (or
 * `null` for none) in single mode.
 */
function toStatelySelection(
  value: 'all' | Key[] | Key | null,
  isMultiple: boolean,
): 'all' | Set<Key> {
  if (isMultiple) {
    return value === 'all' ? 'all' : new Set(value as Key[]);
  }

  return value == null ? new Set() : new Set([value as Key]);
}

/**
 * The selection props React Stately takes, from the public ones of the mode:
 * the array props in multiple mode, the scalar key props in single mode. One
 * the caller left out stays out, so the list knows whether it is controlled.
 */
function getStatelySelectionProps<T>(
  props: CubeListBoxProps<T>,
  isMultiple: boolean,
): Pick<ListProps<T>, 'selectedKeys' | 'defaultSelectedKeys'> {
  const selection = isMultiple ? props.selectedKeys : props.selectedKey;
  const defaultSelection = isMultiple
    ? props.defaultSelectedKeys
    : props.defaultSelectedKey;
  const selectionProps: ReturnType<typeof getStatelySelectionProps> = {};

  if (selection !== undefined) {
    selectionProps.selectedKeys = toStatelySelection(selection, isMultiple);
  }

  if (defaultSelection !== undefined) {
    selectionProps.defaultSelectedKeys = toStatelySelection(
      defaultSelection,
      isMultiple,
    );
  }

  return selectionProps;
}

/**
 * `getStatelySelectionProps`, with one set for as long as its keys stay. React
 * Stately reads a new set as a new selection, and a caller, or a form field
 * without a value, may pass a new array on each render.
 */
function useStatelySelectionProps<T>(
  props: CubeListBoxProps<T>,
  isMultiple: boolean,
) {
  const selection = isMultiple ? props.selectedKeys : props.selectedKey;

  return useHeldObject(getStatelySelectionProps(props, isMultiple), [
    isMultiple,
    // Tells `'all'` from an array with the key `all`.
    Array.isArray(selection),
    ...(Array.isArray(selection) ? selection : [selection]),
  ]);
}

/**
 * A droppable collection's props without the `id` and the null
 * `aria-describedby` React Aria gives the collection. `mergeProps` would keep
 * both over the listbox's own, so a reorderable list would drop the `id` its
 * caller passed, leave a search input's `aria-controls` pointing at nothing,
 * and lose its description and error message. React Aria sets both for a drop
 * on the whole list, and ListBox renders no such drop target.
 */
function withoutWholeListDropProps({
  id: _id,
  'aria-describedby': _describedBy,
  ...collectionProps
}: Record<string, unknown>) {
  return collectionProps;
}

export const ListBox = forwardRef(function ListBox<T extends object>(
  props: CubeListBoxProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  props = useFieldProps(props, {
    valuePropsMapper: ({ value, onChange }) => {
      const fieldProps: any = {};

      if (props.selectionMode === 'multiple') {
        fieldProps.selectedKeys = value || [];
      } else {
        fieldProps.selectedKey = value ?? null;
      }

      fieldProps.onSelectionChange = (key: any) => {
        if (props.selectionMode === 'multiple') {
          onChange(key ? (Array.isArray(key) ? key : [key]) : []);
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
    listStyles,
    optionStyles,
    optionHighlight,
    sectionStyles,
    headingStyles,
    listGap,
    listRef,
    message,
    description,
    styles,
    mods: externalMods,
    size = 'medium',
    labelSuffix,
    selectedKey,
    shouldUseVirtualFocus,
    isFocusWithin,
    onFocusedKeyChange,
    defaultFocusedKey,
    onSelectionChange,
    disableSelectionToggle = false,
    allowDuplicateSelectionEvents,
    stateRef,
    focusOnHover,
    header,
    footer,
    headerStyles,
    footerStyles,
    onEscape,
    isCheckable,
    onOptionClick,
    showSelectAll,
    selectAllLabel,
    allValueProps,
    filter,
    emptyLabel = t('listBox.noItems', 'No items'),
    shape = 'card',
    isReorderable: isReorderableProp = false,
    onReorder,
    onLoadMore,
    hasMore = false,
    isLoadingMore = false,
    loadMoreMargin,
    form,
  } = props;

  // The order of the options is the user's to change only while the list is.
  const isReorderable = isReorderableProp && !isReadOnly;

  const lastSelectedKeyRef = useRef<Key | null>(null);

  const externalSelectionHandler = onSelectionChange || (props as any).onChange;

  // The held state and the options keep it, so it has one identity.
  const handleSelectionChange = useEvent((keys: any) => {
    if (!externalSelectionHandler || isDisabled) return;

    // React Aria always passes a Set for selection changes
    // Handle the special "all" case and convert to our public API format
    if (keys === 'all') {
      externalSelectionHandler('all');
    } else if (keys instanceof Set) {
      if (keys.size === 0) {
        // Picking the selected option again keeps it, in single mode
        // whether set or by default. The controlled key is the one picked.
        if (disableSelectionToggle && props.selectionMode !== 'multiple') {
          const prevKey = selectedKey ?? lastSelectedKeyRef.current;
          if (prevKey != null) {
            externalSelectionHandler(prevKey);
            return;
          }
        }
        externalSelectionHandler(
          props.selectionMode === 'multiple' ? [] : null,
        );
      } else if (props.selectionMode === 'multiple') {
        externalSelectionHandler(Array.from(keys));
      } else {
        const key = Array.from(keys)[0];
        lastSelectedKeyRef.current = key ?? null;
        externalSelectionHandler(key);
      }
    } else {
      lastSelectedKeyRef.current = keys as Key | null;
      externalSelectionHandler(keys);
    }
  });

  const selectionProps = useStatelySelectionProps(
    props,
    props.selectionMode === 'multiple',
  );

  // A skipped option keeps the `onAction` it rendered with.
  const { onAction } = props;
  const callAction = useEvent((key: Key) => onAction?.(key));

  // Keeps the options from before `filter`, as React Stately builds them for
  // it, so a page with no match for a search still counts as one that loaded.
  // Building them once more for that would cost every option.
  const unfiltered = useMemo(() => {
    const source = {
      nodes: [] as Iterable<CollectionNode<T>>,
      filter:
        filter &&
        ((nodes: Iterable<CollectionNode<T>>) => {
          source.nodes = nodes;

          return filter(nodes);
        }),
    };

    return source;
  }, [filter]);

  // Prepare props for useListState with correct selection props
  const listStateProps: ListProps<T> = {
    ...props,
    onSelectionChange: handleSelectionChange,
    // The option keeps a disabled option inert.
    disabledBehavior: getDisabledBehavior(isDisabled, props.selectionBehavior),
    filter: unfiltered.filter,
    selectionMode: props.selectionMode || 'single',
    allowDuplicateSelectionEvents,
    ...selectionProps,
  };

  const currentState = useListState(listStateProps);
  const { selectionManager: currentManager } = currentState;

  // Read from the current state: the held one below keeps its identity while
  // they change, so a read from it would go stale should ListBox ever compile.
  const { focusedKey, isFocused: isManagerFocused } = currentManager;

  // React Stately returns a new state on every render, a move of focus
  // included. It keeps focus in refs behind getters, so one state serves until
  // something else changes, and a memoized option skips the renders between.
  // Listed here is all an option reads from the state, and from the list props
  // React Aria files under it (`useListBox`).
  const heldState = useHeldObject(currentState, [
    currentState.collection,
    currentState.disabledKeys,
    currentManager.rawSelection,
    currentManager.selectionMode,
    currentManager.selectionBehavior,
    currentManager.disallowEmptySelection,
    currentManager.disabledBehavior,
    allowDuplicateSelectionEvents,
    shouldUseVirtualFocus,
    !onAction,
    // Where a disabled option can't hold focus, React Aria takes it off one
    // only for a new state.
    currentManager.disabledBehavior === 'all' ? focusedKey : null,
  ]);
  const listState = useMemo(() => {
    const state = getValueSelectionState(heldState);

    return isReadOnly ? lockSelection(state) : state;
  }, [heldState, isReadOnly]);

  // Each option is told its own part of the focus.
  const getFocus = (key: Key): OptionFocus => {
    if (focusedKey !== key) return 'none';

    return isManagerFocused ? 'focused' : 'last';
  };

  useDisabledFocusReset(listState);

  const hasSelectAll = !!showSelectAll && props.selectionMode === 'multiple';

  // Under a filter, "Select All" acts on the options it shows and keeps the
  // selected ones the filter hides, so it needs the whole list. Built only
  // then; otherwise it is empty.
  const { collection: fullCollection } = useListState<T>(
    hasSelectAll && filter
      ? { children: props.children, items: props.items, selectionMode: 'none' }
      : NO_OPTIONS,
  );

  useLayoutEffect(() => {
    const selected = listState.selectionManager.selectedKeys;
    if (selected && (selected as any).size > 0) {
      const first = Array.from(selected as Set<Key>)[0];
      lastSelectedKeyRef.current = first ?? null;
    }
  }, [listState.selectionManager.selectedKeys]);

  // Checked once every selectable option is selected, however it got there;
  // mixed while only some are.
  const isAllSelected =
    hasSelectAll &&
    isEverySelectableSelected(listState.collection, listState.selectionManager);
  const isSomeSelected =
    hasSelectAll && !isAllSelected && !listState.selectionManager.isEmpty;

  // React Stately reports the change, so it is reported once. It reports none
  // when nothing changes, as when `disallowEmptySelection` keeps the selection.
  const handleSelectAllClick = (propagate: boolean) => {
    if (isDisabled || !hasSelectAll) return;

    const { collection, disabledKeys, selectionManager } = listState;
    const next = getSelectAllSelection(
      isAllSelected,
      selectionManager.rawSelection,
      getSelectableKeys(collection, disabledKeys),
      getSelectableKeys(fullCollection, disabledKeys).filter(
        (key) => !collection.getItem(key),
      ),
    );

    if (next === 'all') {
      selectionManager.selectAll();
    } else if (next.size === 0) {
      selectionManager.clearSelection();
    } else {
      selectionManager.setSelectedKeys(next);
    }

    if (propagate && !isAllSelected) {
      onOptionClick?.('__ALL__');
    }
  };

  // One identity for the options, whatever the caller passes.
  const handleOptionClick = useEvent((key: Key) => onOptionClick?.(key));

  // Track whether the last focus change was due to keyboard navigation
  const lastFocusSourceRef = useRef<'keyboard' | 'mouse' | 'other'>('other');

  // Warn if isCheckable is false in single selection mode
  useWarn(isCheckable === false && props.selectionMode === 'single', {
    key: ['listbox-checkable-single-mode'],
    args: [
      'isCheckable=false is not recommended in single selection mode as it may confuse users about selection behavior.',
    ],
  });

  // Custom keyboard handling: `Escape` and `Tab` have to leave the list so a
  // surrounding overlay can close on the one and keep focus inside with the
  // other, while every other key stays contained. See
  // `allowOverlayKeysToPropagate`.
  const { keyboardProps } = useKeyboard({
    onKeyDown: (e) => {
      allowOverlayKeysToPropagate(e);

      // Mark focus changes from keyboard navigation. React Aria has already
      // moved focus: this handler runs after its own.
      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'Home' ||
        e.key === 'End' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown'
      ) {
        lastFocusSourceRef.current = 'keyboard';
        scrollToFocusedOption();
      }

      if (e.key === 'Escape') {
        // Called to potentially override the default selection clearing.
        onEscape?.();
      }
    },
  });

  const fieldLayout = splitFieldLayout(props, { fillHeightOnFlex: true });

  styles = fieldLayout.styles;

  listRef = useCombinedRefs(listRef);

  // ----- Collection and virtualization decision (must precede useListBox) -----
  const itemsArray = useMemo(
    () => [...listState.collection],
    [listState.collection],
  );

  const hasSections = useMemo(
    () => itemsArray.some((i) => i.type === 'section'),
    [itemsArray],
  );

  const shouldVirtualize = !hasSections && !isReorderable;

  // The options likeliest to be the widest, kept rendered so they size the
  // list wherever it is scrolled (see `utils/virtual-width.ts`).
  const longestRows = useMemo(
    () =>
      shouldVirtualize
        ? getLongestRows(itemsArray.length, (index) =>
            getOptionTextLength(itemsArray[index]),
          )
        : [],
    [shouldVirtualize, itemsArray],
  );

  const canLoadMore = !!onLoadMore && hasMore;

  const hasNoOptions = listState.collection.size === 0;
  const isEmpty = hasNoOptions && !isLoadingMore;

  const defaultFocus = useDefaultFocusKey(listState, {
    autoFocus: props.autoFocus,
    defaultFocusedKey,
    hasEmptyRow: isEmpty,
    listRef,
    shouldUseVirtualFocus,
    lastFocusSourceRef,
  });

  const { listBoxProps, labelProps } = useListBox(
    {
      ...props,
      id: id,
      autoFocus: defaultFocus.autoFocus,
      // Wrapping from the last loaded option to the first would skip the
      // options still to load.
      shouldFocusWrap: props.shouldFocusWrap && !canLoadMore,
      // Only disable isVirtualized for reorderable lists (DnD needs real DOM focus).
      // Section-based lists keep isVirtualized: true to preserve ARIA attributes.
      isVirtualized: !isReorderable,
      shouldUseVirtualFocus: shouldUseVirtualFocus ?? false,
      // With nothing to clear, Escape is left to a surrounding overlay.
      escapeKeyBehavior: onEscape || isReadOnly ? 'none' : 'clearSelection',
      onSelectionChange: handleSelectionChange,
      onAction: onAction ? callAction : undefined,
    },
    listState,
    listRef,
  );

  const { isFocused, focusProps } = useFocus();
  // An empty list is still a Tab stop, on its `ul` with no height, so the
  // card shows that focus as it shows its own.
  const { isFocused: isListElementFocused, focusProps: listElementFocusProps } =
    useFocus();
  const { isFocused: isSelectAllFocused, focusProps: selectAllFocusProps } =
    useFocus();

  // The focused key outlives focus, so an option shows as focused only while
  // the list has it. A component whose input moves the key (FilterListBox)
  // says whether focus is within it, in any focus mode. Otherwise the list's
  // own focus decides, and with virtual focus the focused key alone marks it.
  // Focus on "Select All" is on neither.
  const isListFocused =
    !isSelectAllFocused &&
    (isFocusWithin ?? (shouldUseVirtualFocus || isManagerFocused));

  // Scroll container ref for virtualization
  const scrollRef = useRef<HTMLDivElement>(null);

  // The virtualizer places options from the list's top, so it works in the
  // list's coordinates and the scroll offset is moved by the list's offset at
  // the DOM. Otherwise a scroll to an option it hasn't rendered stopped that
  // far short, and End from a search input left the last option clipped. Read
  // when the list scrolls, as a consumer's `listStyles` can move it.
  const listOffset = () => getListOffset(listRef.current, scrollRef.current);

  const focusedIndex = getRowIndex(itemsArray, focusedKey, shouldVirtualize);

  // Rows measure in each commit (`measureRow`). A measure that finds a new
  // height re-renders the list in the same task, and that commit only moves
  // rows, so it measures only the rows it mounts. Otherwise a row whose height
  // reads differently each time would re-render the list until React gives up
  // ("Maximum update depth exceeded"). The virtualizer's ResizeObserver still
  // sees a later change, and a row whose height changes in that same render,
  // from another update batched into it, waits for it a frame. `resizes`
  // counts those re-renders, and a commit whose count differs from the last
  // committed one is one of them.
  const [resizes, setResizes] = useState(0);
  const rowMeasure = useRef({
    isMeasuring: false,
    resizes: 0,
    committedResizes: 0,
    measured: new WeakSet<Element>(),
  });

  const rowVirtualizer = useVirtualizer({
    // The loading row is one more row after the options, placed and measured
    // like them.
    count: shouldVirtualize ? itemsArray.length + (isLoadingMore ? 1 : 0) : 0,
    getScrollElement: () => scrollRef.current,
    // Use the actual item key to ensure React properly reconciles DOM elements
    // when items are filtered, added, or removed. Without this, the virtualizer
    // uses index-based keys which causes DOM reuse issues and style leaking.
    // A new key function makes the virtualizer recompute positions from the
    // heights it has measured per key. ListBox isn't compiled (useVirtualizer),
    // so that is every render. Reading `itemsArray` keeps new items bringing a
    // new function should it ever compile. The row after the options is the
    // loading row, with a key of its own: an index could be an option's key
    // (ids 1…N), and two rows sharing a measured size re-measure each other.
    getItemKey: (index: number) => itemsArray[index]?.key ?? LOADING_ROW_KEY,
    estimateSize: (index: number) => {
      const currentItem: any = itemsArray[index];

      if (currentItem?.props?.description) {
        return SIZES.XL;
      }
      // An item's named size is its row's height; a custom one is measured.
      return SIZES[
        (SIZE_NAME_TO_KEY[currentItem?.props?.size] ??
          SIZE_NAME_TO_KEY[size]) as keyof typeof SIZES
      ];
    },
    // Options are moved by a transform here, so their margins space nothing.
    // The virtualizer takes pixels: `1` matches the `$item-gap` default.
    gap: listGap ?? 1,
    overscan: OVERSCAN,
    // The focused option, or the one `aria-activedescendant` names, stays
    // rendered while it is scrolled out of range, as React Aria's virtualizer
    // keeps it: unmounted, DOM focus would fall to the page and the active
    // descendant would name a missing id.
    rangeExtractor: (range) =>
      rangeWithRows(range, withRow(longestRows, focusedIndex)),
    // Above the list's top, the scroll element's top reads as the list's:
    // `scrollToFn` scrolls there for offset 0, and react-virtual re-checks
    // that it arrived.
    observeElementOffset: (instance, onOffset) =>
      observeElementOffset(instance, (offset, isScrolling) =>
        onOffset(Math.max(offset - listOffset(), 0), isScrolling),
      ),
    // The list's top is the scroll element's, so the margin above the first
    // option shows.
    scrollToFn: (offset, options, instance) =>
      elementScroll(
        offset > 0 ? offset + listOffset() : offset,
        options,
        instance,
      ),
    // Called in the same task as the re-render it schedules, so the count
    // goes up in that render.
    onChange: () => {
      if (rowMeasure.current.isMeasuring) {
        setResizes((count) => count + 1);
      }
    },
  });

  // Before the rows' layout effects, which read it.
  useInsertionEffect(() => {
    rowMeasure.current.resizes = resizes;
  });

  // Measures a row in the commit, before paint (see `rowMeasure`). Null lets
  // the virtualizer drop rows that left the DOM. It keeps its identity, so a
  // memoized option skips a render of the list.
  const measureRow = useCallback(
    (element: HTMLElement | null) => {
      const measure = rowMeasure.current;

      if (element) {
        if (
          measure.resizes !== measure.committedResizes &&
          measure.measured.has(element)
        ) {
          return;
        }

        measure.measured.add(element);
      }

      measure.isMeasuring = true;
      rowVirtualizer.measureElement(element);
      measure.isMeasuring = false;
    },
    [rowVirtualizer],
  );

  // A render of the list can resize a row that doesn't render, as a narrower
  // list wraps its label, so the list measures every row itself.
  useLayoutEffect(() => {
    if (shouldVirtualize) {
      listRef.current
        ?.querySelectorAll<HTMLElement>(':scope > [data-index]')
        .forEach(measureRow);
    }

    // After every measure: they compare against the last commit.
    rowMeasure.current.committedResizes = resizes;
  });

  // Whether the focused option is rendered only to keep it focused: out of
  // the range the virtualizer renders, and not one of the longest rows. Such
  // an option counts as unrendered for scrolling to it.
  const isFocusedKeptForFocus = () =>
    isOutOfRange(focusedIndex, longestRows, rowVirtualizer.range);

  // Brings the focused option into view. React-virtual repeats a scroll by
  // index until it lands, which would undo the scroll of a key pressed in
  // between (End, then Home). So that one waits.
  const indexScrollRef = useRef<'none' | 'running' | 'awaited'>('none');
  const scrollFocusedIntoView = useEvent(() => {
    const scrollElement = scrollRef.current;

    if (focusedKey == null || !scrollElement) return;

    if (indexScrollRef.current !== 'none') {
      indexScrollRef.current = 'awaited';

      return;
    }

    const isByIndex = scrollToOption(
      scrollElement,
      focusedKey,
      itemsArray,
      shouldVirtualize ? rowVirtualizer : null,
      isFocusedKeptForFocus(),
      () => {
        const isAwaited = indexScrollRef.current === 'awaited';

        indexScrollRef.current = 'none';
        // A click since then never moves the list.
        if (isAwaited && lastFocusSourceRef.current !== 'mouse') {
          scrollFocusedIntoView();
        }
      },
    );

    if (isByIndex) indexScrollRef.current = 'running';
  });

  // The list never narrows while mounted: not as virtual rows scroll in and
  // out, nor when a filter leaves only short options.
  const heldWidth = useHeldWidth(scrollRef);

  // The focused key and the options this effect last saw, to tell a move of
  // focus, and a page appended, from another change of the items. A list
  // that could load more once loads pages for good: a consumer may drop
  // `onLoadMore` with `hasMore` as the last page arrives.
  const lastFocusedKeyRef = useRef<Key | null>(null);
  const lastItemsRef = useRef<typeof itemsArray>([]);
  const loadsPagesRef = useRef(false);

  const reportFocusedKey = useEffectEvent(() =>
    onFocusedKeyChange?.(focusedKey),
  );

  // Keep the focused option visible. One the virtualizer hasn't rendered is
  // scrolled to by index, which renders it, when focus moves to it (End,
  // typeahead, the selected option on autofocus or Tab); new items alone
  // leave a list the user scrolled away from where it is. One already
  // rendered is scrolled to only for keyboard navigation, so a click never
  // moves the list, and, in a list that loads pages, not for a page appended
  // to the options. It is often still rendered when the viewer scrolls away
  // (a list with sections renders every option, a virtualized one its
  // longest rows), so every page would scroll back to it. A search that only
  // adds options after it looks like a page there too.
  useLayoutEffect(() => {
    const hasFocusMoved = focusedKey !== lastFocusedKeyRef.current;

    if (canLoadMore) loadsPagesRef.current = true;

    const isPageAppended =
      loadsPagesRef.current && isAppendedTo(itemsArray, lastItemsRef.current);

    lastFocusedKeyRef.current = focusedKey;
    lastItemsRef.current = itemsArray;

    if (hasFocusMoved) reportFocusedKey();

    if (focusedKey == null) return;

    const scrollElement = scrollRef.current;
    if (!scrollElement) return;

    const isKeptForFocus = isOutOfRange(
      focusedIndex,
      longestRows,
      rowVirtualizer.range,
    );

    if (getOptionElement(scrollElement, focusedKey) && !isKeptForFocus) {
      if (!hasFocusMoved && isPageAppended) return;

      // Only scroll on keyboard navigation
      if (lastFocusSourceRef.current !== 'keyboard') return;
    } else if (!hasFocusMoved) {
      return;
    }

    scrollFocusedIntoView();
  }, [
    focusedKey,
    itemsArray,
    shouldVirtualize,
    rowVirtualizer,
    canLoadMore,
    focusedIndex,
    longestRows,
    scrollFocusedIntoView,
  ]);

  // Shows the focused option after a navigation key. A key that moves focus
  // re-renders the list, and the effect above scrolls to the option; one that
  // lands on the option already focused, as Home on the first one after the
  // viewer scrolled away, changes nothing, so it scrolls here. The lists that
  // move focus from an input call it through `stateRef`.
  const scrollToFocusedOption = () => {
    if (listState.selectionManager.focusedKey === lastFocusedKeyRef.current) {
      scrollFocusedIntoView();
    }
  };

  // Expose the list state instance via the provided ref (if any)
  if (stateRef) {
    stateRef.current = {
      ...listState,
      lastFocusSourceRef,
      scrollToFocusedOption,
    };
  }

  // ----- Load more -----
  // An `IntersectionObserver` on a sentinel at the end of the list, as in
  // ItemTable: `rootMargin` says "this far before the end" directly, it costs
  // nothing per scroll, and a list too short to scroll has its sentinel in
  // range at once. Keyboard navigation loads too, since it scrolls the focused
  // option into view. An observer reports only a change of intersection, so it
  // is armed again when a page arrives: a list still too short fires again.
  const sentinelRef = useRef<HTMLLIElement>(null);
  const loadMore = useEffectEvent(() => onLoadMore?.());
  // The options as a value, those `filter` hides and those it shows. An option
  // added to a section leaves `itemsArray` as long as it was, and a search can
  // bring just as many others.
  const { collection } = listState;
  const loadedOptions = useMemo(() => {
    const shown = `${collection.size}:${collection.getLastKey()}`;

    return canLoadMore && unfiltered.filter
      ? `${getNodesValue(unfiltered.nodes)}/${shown}`
      : shown;
  }, [canLoadMore, collection, unfiltered]);
  const isLoadShown = props.isLoadingMore !== undefined;
  // The options were asked to continue: see `watchListEnd`.
  const isLoadMoreHeldRef = useRef(false);

  // Before the watch below, so it asks again as it is armed.
  useEffect(() => {
    isLoadMoreHeldRef.current = false;
  }, [canLoadMore, loadedOptions]);

  useEffect(() => {
    const scroller = scrollRef.current;
    const sentinel = sentinelRef.current;

    if (!canLoadMore || isLoadingMore || !scroller || !sentinel) return;

    return watchListEnd({
      scroller,
      sentinel,
      margin: loadMoreMargin,
      isHeldRef: isLoadMoreHeldRef,
      isLoadShown,
      onReach: () => loadMore(),
    });
  }, [
    canLoadMore,
    isLoadingMore,
    loadMoreMargin,
    loadedOptions,
    isLoadShown,
    // Its `ul` is another one, with another sentinel.
    isReorderable,
  ]);

  // The loading row makes the list longer by its own height, so a viewer who
  // had reached the end would find it just out of view. One that close to the
  // end follows it; one further up reads on undisturbed.
  const loadingRowRef = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const scrollElement = scrollRef.current;
    const row = loadingRowRef.current;

    if (!isLoadingMore || !scrollElement || !row) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollElement;
    const rowBlock = row.offsetHeight + (listGap ?? 1);

    if (scrollHeight - scrollTop - clientHeight <= rowBlock + 1) {
      scrollElement.scrollTop = scrollHeight;
    }
  }, [isLoadingMore, listGap]);

  // Merge React Aria listbox props with custom keyboard props so both sets of
  // event handlers (e.g. Arrow navigation *and* our Escape handler) are
  // preserved. `defaultFocus` goes first: its `onFocus` runs before React
  // Aria's.
  // `useListBox` takes no validation or read-only state, so the list would look
  // invalid or read-only without a screen reader ever hearing it.
  const mergedListBoxProps = mergeProps(
    defaultFocus.focusProps,
    listBoxProps,
    keyboardProps,
    listElementFocusProps,
    {
      'aria-invalid': isInvalid || undefined,
      'aria-readonly': isReadOnly || undefined,
    },
  );

  // React Aria keeps a disabled list a Tab stop while no option has focus.
  if (isDisabled) {
    delete mergedListBoxProps.tabIndex;
  }

  // A list with no options keeps its listbox, which ids from outside point at
  // (a search input's `aria-controls`, the label's `aria-labelledby`), and says
  // why it has none through its description: a listbox may hold only options
  // and groups. While it loads, that is its loading row and status instead of
  // the empty label.
  const emptyLabelId = `${listBoxProps.id}-empty`;
  const isTextEmptyLabel =
    typeof emptyLabel === 'string' || typeof emptyLabel === 'number';
  const loadingMoreLabelId = `${listBoxProps.id}-loading-more`;

  if (hasNoOptions) {
    mergedListBoxProps['aria-describedby'] = [
      mergedListBoxProps['aria-describedby'],
      isEmpty ? emptyLabelId : loadingMoreLabelId,
    ]
      .filter(Boolean)
      .join(' ');
  }

  // Ordered keys for DnD reordering
  const orderedKeys = useMemo(() => {
    if (!isReorderable) {
      return [];
    }

    return itemsArray
      .filter((i) => i.type === 'item')
      .map((i) => String(i.key));
  }, [isReorderable, itemsArray]);

  // With no option to take it, focus rests on the list itself, so the card
  // shows it.
  const isCardFocused = isFocused || (hasNoOptions && isListElementFocused);

  const mods = useMemo(
    () => ({
      ...getValidationMods({ isInvalid, isValid }),
      disabled: isDisabled,
      readonly: isReadOnly,
      focused: isCardFocused,
      header: !!header || hasSelectAll,
      footer: !!footer,
      selectAll: hasSelectAll,
      ...externalMods,
    }),
    [
      isInvalid,
      isValid,
      isDisabled,
      isReadOnly,
      isCardFocused,
      header,
      footer,
      hasSelectAll,
      externalMods,
    ],
  );

  const customizationProps = pickBaseCustomizationProps(props);
  const listGapTokens =
    listGap == null ? undefined : { '$list-gap': `${listGap}px` };

  const loadingMoreLabel = t('listBox.loadingMore', 'Loading more…');

  const loadMoreSentinel = canLoadMore ? (
    <LoadMoreSentinelElement
      ref={sentinelRef}
      qa="ListBoxLoadMoreSentinel"
      role="presentation"
      aria-hidden="true"
      mods={{ virtualized: shouldVirtualize, sections: hasSections }}
    />
  ) : null;

  // Virtualized, the loading row is the virtualizer's last row instead.
  const loadingMoreRow =
    isLoadingMore && !shouldVirtualize ? (
      <LoadingMoreRow
        rowRef={loadingRowRef}
        size={size}
        label={loadingMoreLabel}
      />
    ) : null;

  const listBoxField = (
    <ListBoxWrapperElement
      ref={ref}
      qa="ListBoxWrapper"
      mods={mods}
      styles={styles}
      data-shape={shape}
    >
      {header ? (
        <StyledHeader styles={headerStyles} data-size={size}>
          {header}
        </StyledHeader>
      ) : (
        <div role="presentation" />
      )}
      {hasSelectAll ? (
        <SelectAllOption
          label={selectAllLabel}
          isSelected={isAllSelected}
          isIndeterminate={isSomeSelected}
          isDisabled={isDisabled}
          isReadOnly={isReadOnly}
          isCheckable={isCheckable}
          size={size}
          allValueProps={allValueProps}
          focusProps={selectAllFocusProps}
          onClick={handleSelectAllClick}
        />
      ) : (
        <>
          <div role="presentation" />
          <div role="presentation" />
        </>
      )}
      {/* Scroll container wrapper */}
      <ListBoxScrollElement
        ref={scrollRef}
        mods={mods}
        tokens={{ '$list-held-width': `${heldWidth}px` }}
        {...focusProps}
      >
        {isReorderable ? (
          <DraggableListBox
            state={listState}
            listRef={listRef}
            orderedKeys={orderedKeys}
            onReorder={onReorder}
          >
            {(dragState, dropState, collectionProps) => (
              <ListElement
                {...customizationProps}
                qa={qa || 'ListBox'}
                {...mergeProps(
                  mergedListBoxProps,
                  withoutWholeListDropProps(collectionProps),
                )}
                ref={listRef}
                styles={listStyles}
                tokens={{ ...listGapTokens, ...customizationProps.tokens }}
                aria-disabled={isDisabled || undefined}
                mods={{ sections: false, empty: isEmpty, ...externalMods }}
                data-shape={shape}
                data-input-type="listbox"
              >
                {itemsArray
                  .filter((item) => item.type === 'item')
                  .map((item) => (
                    <DraggableOption
                      key={item.key}
                      size={size}
                      item={item}
                      state={listState}
                      styles={optionStyles}
                      highlight={optionHighlight}
                      isParentDisabled={isDisabled}
                      isReadOnly={isReadOnly}
                      isInvalid={isInvalid}
                      isValid={isValid}
                      focusOnHover={focusOnHover}
                      isListFocused={isListFocused}
                      isCheckable={isCheckable}
                      lastFocusSourceRef={lastFocusSourceRef}
                      dragState={dragState}
                      dropState={dropState}
                      onClick={handleOptionClick}
                      listId={listBoxProps.id!}
                      focus={getFocus(item.key)}
                    />
                  ))}
                {loadingMoreRow}
                {loadMoreSentinel}
              </ListElement>
            )}
          </DraggableListBox>
        ) : (
          <ListElement
            {...customizationProps}
            qa={qa || 'ListBox'}
            {...mergedListBoxProps}
            ref={listRef}
            styles={listStyles}
            tokens={{
              ...listGapTokens,
              ...customizationProps.tokens,
              '$list-virtual-height': shouldVirtualize
                ? `${rowVirtualizer.getTotalSize()}px`
                : undefined,
            }}
            aria-disabled={isDisabled || undefined}
            mods={{
              sections: hasSections,
              empty: isEmpty,
              ...externalMods,
              // The spacer and row positions follow the same virtualization state.
              virtualized: shouldVirtualize,
            }}
            data-shape={shape}
            data-input-type="listbox"
          >
            {shouldVirtualize
              ? rowVirtualizer.getVirtualItems().map((virtualItem) => {
                  const item = itemsArray[virtualItem.index];

                  // The row after the last option is the loading row.
                  if (!item) {
                    return (
                      <LoadingMoreRow
                        key={LOADING_ROW_KEY}
                        rowRef={loadingRowRef}
                        size={size}
                        label={loadingMoreLabel}
                        virtualRef={measureRow}
                        virtualOffset={virtualItem.start}
                        virtualIndex={virtualItem.index}
                      />
                    );
                  }

                  return (
                    <Option
                      key={item.key}
                      size={size}
                      item={item}
                      state={listState}
                      styles={optionStyles}
                      highlight={optionHighlight}
                      isParentDisabled={isDisabled}
                      isReadOnly={isReadOnly}
                      isInvalid={isInvalid}
                      isValid={isValid}
                      focusOnHover={focusOnHover}
                      isListFocused={isListFocused}
                      isCheckable={isCheckable}
                      // Measures the option's real height; the virtualizer adds the gap.
                      virtualRef={measureRow}
                      virtualOffset={virtualItem.start}
                      virtualIndex={virtualItem.index}
                      lastFocusSourceRef={lastFocusSourceRef}
                      onClick={handleOptionClick}
                      listId={listBoxProps.id!}
                      focus={getFocus(item.key)}
                    />
                  );
                })
              : (() => {
                  const renderedItems: ReactNode[] = [];
                  let isFirstSection = true;

                  for (const item of listState.collection) {
                    if (item.type === 'section') {
                      if (!isFirstSection) {
                        renderedItems.push(
                          // A listbox holds only options and groups.
                          <StyledDivider
                            key={`divider-${String(item.key)}`}
                            role="presentation"
                          />,
                        );
                      }

                      renderedItems.push(
                        <ListBoxSection
                          key={item.key}
                          item={item}
                          state={listState}
                          optionStyles={optionStyles}
                          optionHighlight={optionHighlight}
                          headingStyles={headingStyles}
                          sectionStyles={sectionStyles}
                          isParentDisabled={isDisabled}
                          isReadOnly={isReadOnly}
                          isInvalid={isInvalid}
                          isValid={isValid}
                          focusOnHover={focusOnHover}
                          isListFocused={isListFocused}
                          isCheckable={isCheckable}
                          size={size}
                          lastFocusSourceRef={lastFocusSourceRef}
                          onClick={handleOptionClick}
                          listId={listBoxProps.id!}
                          getFocus={getFocus}
                        />,
                      );

                      isFirstSection = false;
                    } else {
                      renderedItems.push(
                        <Option
                          key={item.key}
                          size={size}
                          item={item}
                          state={listState}
                          styles={optionStyles}
                          highlight={optionHighlight}
                          isParentDisabled={isDisabled}
                          isReadOnly={isReadOnly}
                          isInvalid={isInvalid}
                          isValid={isValid}
                          focusOnHover={focusOnHover}
                          isListFocused={isListFocused}
                          isCheckable={isCheckable}
                          lastFocusSourceRef={lastFocusSourceRef}
                          onClick={handleOptionClick}
                          listId={listBoxProps.id!}
                          focus={getFocus(item.key)}
                        />,
                      );
                    }
                  }

                  return renderedItems;
                })()}
            {loadingMoreRow}
            {loadMoreSentinel}
          </ListElement>
        )}
        {/* After the list, so Tab goes from it to a control in the label. */}
        {isEmpty && (
          <Item
            {...defaultFocus.emptyRowProps}
            id={emptyLabelId}
            // A text label is read as the listbox's description, so not a
            // second time as text. Any other may hold a control to reach.
            aria-hidden={isTextEmptyLabel || undefined}
            preset="t4"
            color="#dark-03"
            size={size}
            padding="(.5x - 1bw)"
            // Shown above it all the same: the first grid row takes the free
            // height of a taller list, and centers the label in it.
            order={-1}
            styles={EMPTY_ROW_STYLES}
          >
            {emptyLabel}
          </Item>
        )}
      </ListBoxScrollElement>
      {footer ? (
        <StyledFooter styles={footerStyles} data-size={size}>
          {footer}
        </StyledFooter>
      ) : (
        <div role="presentation" />
      )}
      {onLoadMore || isLoadingMore ? (
        // In place while the list has `onLoadMore`; `isLoadingMore` mounts it
        // too. A list with no options is described by it while it loads.
        <LoadingMoreStatus
          id={loadingMoreLabelId}
          label={loadingMoreLabel}
          isLoading={isLoadingMore}
        />
      ) : null}
    </ListBoxWrapperElement>
  );

  return wrapWithField<Omit<CubeListBoxProps<T>, 'children'>>(listBoxField, {
    ...props,
    ...fieldLayout.field,
    labelProps: mergeAriaProps(labelProps, props.labelProps),
  });
}) as unknown as (<T>(
  props: CubeListBoxProps<T> & { ref?: ForwardedRef<HTMLDivElement> },
) => ReactElement) & {
  Item: typeof CollectionItem;
  Section: typeof BaseSection;
};

/** `last` is the option the list returns to: it holds the Tab stop. */
type OptionFocus = 'none' | 'last' | 'focused';

interface OptionProps {
  /** The option's own part of the list's focus */
  focus: OptionFocus;
  /** The id of the list, which the option's own starts with */
  listId: string;
  size?: 'small' | 'medium' | 'large';
  item: any;
  state: ListState<any>;
  styles?: Styles;
  highlight?: string;
  isParentDisabled?: boolean;
  isReadOnly?: boolean;
  isInvalid?: boolean;
  isValid?: boolean;
  focusOnHover?: boolean;
  /** Whether the list has focus, so its focused option shows as focused */
  isListFocused?: boolean;
  isCheckable?: boolean;
  onClick?: (key: Key) => void;
  /** The option's offset from the list's top, in pixels, when virtualized */
  virtualOffset?: number;
  /** The list's row measure, called with the option each time it renders */
  virtualRef?: (element: HTMLElement | null) => void;
  /** Virtual index from react-virtual for data-index attribute */
  virtualIndex?: number;
  /** Ref to track the source of focus changes */
  lastFocusSourceRef?: MutableRefObject<'keyboard' | 'mouse' | 'other'>;
  /** From `DraggableOption`. When provided, enables drag-and-drop. */
  dragProps?: DOMAttributes<HTMLElement>;
  isDragging?: boolean;
  /** Whether a keyboard drag holds the option. */
  isLifted?: boolean;
  /** Drop state from DraggableCollection. When provided, renders drop indicators. */
  dropState?: DroppableCollectionState;
}

const Option = memo(function Option({
  size = 'medium',
  item,
  state,
  styles,
  highlight,
  isParentDisabled,
  isReadOnly,
  isInvalid,
  isValid,
  focusOnHover = false,
  isListFocused = false,
  isCheckable,
  onClick: onOptionClick,
  virtualOffset,
  virtualRef,
  virtualIndex,
  lastFocusSourceRef,
  focus,
  listId,
  dragProps,
  isDragging = false,
  isLifted = false,
  dropState,
}: OptionProps) {
  const localRef = useRef<HTMLLIElement>(null);
  // Only SearchComboBox's list follows a `SearchComboBox.Item`'s destination:
  // in a list that holds a value, it stays an ordinary option.
  const itemLink: ItemLinkData | undefined = useContext(ListBoxLinksContext)
    ? item.props?.[ITEM_LINK]
    : undefined;

  // Measure during the commit. After it, the browser can paint the option at
  // its estimated height first, overlapping the next one for a frame. The list
  // skips the measure in a commit that its own measure caused.
  useLayoutEffect(() => {
    virtualRef?.(localRef.current);
  });

  // The list keeps a disabled option focusable, so the selection manager no
  // longer reports it as disabled.
  const isDisabled = isParentDisabled || isItemDisabled(state, item.key);
  const isSelected = state.selectionManager.isSelected(item.key);

  const isDraggable = !!dragProps && !!dropState;

  const { hoverProps, isHovered } = useHover({
    isDisabled: isDisabled || isReadOnly,
  });

  // Only a disabled list is disabled for React Aria, which would drop focus
  // from the option. `Item` keeps a disabled option inert, and a pointer does
  // not focus it.
  const { optionProps, isPressed, labelProps, descriptionProps } = useOption(
    {
      key: item.key,
      isDisabled: isParentDisabled,
      isSelected,
      shouldSelectOnPressUp: true,
      shouldFocusOnHover: focusOnHover && !isDisabled,
    },
    state,
    localRef,
  );

  const isFocused = !isParentDisabled && isListFocused && focus !== 'none';

  // Filter out service props - all remaining props can be passed to Item
  // An option takes no inline `style` from its item.
  const {
    style: _itemStyle,
    tokens: itemTokens,
    ...filteredItemProps
  } = filterSelectionItemProps(filterCollectionItemProps(item.props));

  // Determine icon: drag handle > checkbox > user icon > default
  const effectiveIcon = useMemo(() => {
    if (isDraggable) {
      if (!filteredItemProps.icon || isHovered) {
        return <GripVerticalIcon size={14} />;
      }
    }

    if (
      !isCheckable ||
      state.selectionManager.selectionMode !== 'multiple' ||
      filteredItemProps.icon
    ) {
      return (
        filteredItemProps.icon ??
        (state.selectionManager.selectionMode !== 'multiple' ? null : undefined)
      );
    }

    return renderCheckboxIcon({
      isSelected,
      isDisabled,
      isReadOnly,
      isFocused,
      isHovered,
      isInvalid,
      isValid,
    });
  }, [
    isDraggable,
    isCheckable,
    state.selectionManager.selectionMode,
    isSelected,
    isDisabled,
    isReadOnly,
    isFocused,
    isHovered,
    isInvalid,
    isValid,
    filteredItemProps.icon,
  ]);

  // Side-effects layered on top of React Aria's own onClick. The underlying
  // React Aria onClick is already chained via mergeProps below, so this handler
  // must NOT call optionProps.onClick again — re-invoking it would trigger
  // usePress's virtual-click branch and double-fire onPress (and toggle
  // selection twice in multiple mode).
  const runOptionExtras = (target: EventTarget | null) => {
    if (lastFocusSourceRef) {
      lastFocusSourceRef.current = 'mouse';
    }

    state.selectionManager.setFocusedKey(item.key);

    if (!onOptionClick) {
      return;
    }

    // In checkable multiple mode, suppress the callback when the click landed
    // inside the checkbox wrapper — that area is reserved for toggle-only
    // behaviour (React Aria still handles the toggle via the chained onClick).
    if (isCheckable && state.selectionManager.selectionMode === 'multiple') {
      const clickTarget = target as HTMLElement;
      const checkboxElement = localRef.current?.querySelector(
        '[data-element="CheckboxWrapper"]',
      );

      if (
        checkboxElement &&
        (checkboxElement === clickTarget ||
          checkboxElement.contains(clickTarget))
      ) {
        return;
      }
    }

    onOptionClick(item.key);
  };

  const handleOptionExtras = (e: MouseEvent) => runOptionExtras(e.target);

  // A mouse press picks the option it started on, even if the list moved
  // under the pointer before the release. The browser then sends the click to
  // a common ancestor, so the press runs the click's side effects itself.
  const originPress = useOptionOriginPress({
    key: item.key,
    ref: localRef,
    manager: state.selectionManager,
    isDisabled,
    onSettle: runOptionExtras,
  });

  // Filter out React Aria props that shouldn't reach the DOM
  const {
    onKeyDown,
    onKeyUp,
    onPointerUp,
    tabIndex,
    'aria-selected': ariaSelected,
    'aria-disabled': ariaDisabled,
    role,
    ...filteredOptionProps
  } = filterSelectionItemProps(optionProps);

  const theme = getValidationTheme(
    'default' as const,
    { isInvalid, isValid },
    { includeValid: true },
  );

  const optionElementProps = {
    ref: localRef,
    'data-key': String(item.key),
    ...mergeProps(
      {
        ...filteredOptionProps,
        // React Aria files the list's id under `state`, where a new one doesn't
        // reach a skipped option.
        id: getListBoxOptionId(listId, item.key),
      },
      hoverProps,
      filteredItemProps,
      {
        onClick: handleOptionExtras,
        onKeyDown,
        onKeyUp,
        onPointerDown: originPress.onPointerDown,
        onPointerUp: originPress.wrapPointerUp(onPointerUp),
        tabIndex,
        'aria-selected': ariaSelected,
        'aria-disabled': isDisabled || ariaDisabled,
        role,
      },
      dragProps,
    ),
    theme,
    tokens: {
      ...itemTokens,
      '$option-virtual-offset':
        virtualOffset == null ? undefined : `${virtualOffset}px`,
    },
    // An item's own `size` wins over the list's, for that row only.
    'data-size': filteredItemProps.size ?? size,
    'data-index': virtualIndex,
    size: filteredItemProps.size ?? size,
    display: isDraggable ? ('grid' as const) : undefined,
    isSelected,
    isDisabled,
    icon: effectiveIcon,
    highlight,
    labelProps,
    descriptionProps,
    styles: mergeStyles(styles, filteredItemProps.styles),
    defaultTooltipPlacement: 'right' as const,
    mods: {
      listboxitem: true,
      focused: isFocused,
      pressed: isPressed && !isReadOnly,
      readonly: isReadOnly,
      dragging: isDragging,
      lifted: isLifted,
      draggable: isDraggable,
      gripIcon: isDraggable && (!filteredItemProps.icon || isHovered),
      valid: isSelected && !!isValid && !isInvalid,
      invalid: isSelected && !!isInvalid,
      checkable: isCheckable,
      hovered: isHovered,
      all: false, // This will be set to true for SelectAllOption
      virtual: virtualOffset != null,
    },
    children: item.rendered,
  };
  const listBoxItem = itemLink ? (
    <ListBoxLinkOption {...optionElementProps} link={itemLink} />
  ) : (
    <ListBoxItem {...optionElementProps} />
  );

  if (!isDraggable || !dropState) {
    return listBoxItem;
  }

  return (
    <>
      <ListBoxDropIndicator
        target={{ type: 'item', key: item.key, dropPosition: 'before' }}
        dropState={dropState}
      />
      {listBoxItem}
      <ListBoxDropIndicator
        target={{ type: 'item', key: item.key, dropPosition: 'after' }}
        dropState={dropState}
      />
    </>
  );
});

/**
 * An option of a list that reorders. Apart, so the options of any other list
 * don't call `useDraggableItem`: it subscribes its caller to the page's input
 * modality, which sets state in every option on every key.
 */
const DraggableOption = memo(function DraggableOption({
  dragState,
  ...props
}: Omit<OptionProps, 'dragProps' | 'isDragging' | 'isLifted'> & {
  dragState: DraggableCollectionState;
}) {
  const { key } = props.item;
  const { dragProps } = useDraggableItem({ key }, dragState);

  return (
    <Option
      {...props}
      dragProps={dragProps as DOMAttributes<HTMLElement>}
      isDragging={dragState.isDragging(key)}
      isLifted={isItemLifted(dragState, key)}
    />
  );
});

/**
 * A `SearchComboBox` suggestion with a destination. Its row is an anchor, so
 * the browser's own link gestures open it: a modified or middle click, the
 * context menu. The option's semantics move onto that anchor. A plain press
 * still picks the option, and the field's commit follows the link.
 */
function ListBoxLinkOption({
  link,
  ...props
}: ComponentProps<typeof ListBoxItem> & { link: ItemLinkData }) {
  const { href } = useItemLink(link, link.navigationOptions);
  const optionProps: Record<string, any> = {};
  const rowProps: Record<string, any> = {};

  for (const [key, value] of Object.entries(props)) {
    if (
      (key.startsWith('aria-') && key !== 'aria-hidden') ||
      key === 'id' ||
      key === 'role'
    )
      optionProps[key] = value;
    else rowProps[key] = value;
  }

  const { onPointerDown, onPointerUp } = useModifiedLinkPress<HTMLElement>(
    true,
    rowProps.onPointerDown,
    rowProps.onPointerUp,
  );

  return (
    <ListBoxLinkItem
      {...rowProps}
      {...{
        onPointerDown,
        onPointerUp,
        onClick: (event: ReactMouseEvent<HTMLElement>) => {
          // The press picked the option and its commit followed the link: the
          // anchor's own default would open it a second time.
          if (event.button === 0 && !hasLinkModifier(event))
            event.preventDefault();
          rowProps.onClick?.(event);
        },
      }}
      role="none"
      nativeLinkProps={{
        href: props.isDisabled ? undefined : href,
        target: link.target,
        rel: link.rel,
        download: link.download,
        ping: link.ping,
        referrerPolicy: link.referrerPolicy,
        hrefLang: link.hrefLang,
        tabIndex: -1,
        'aria-hidden': true,
        role: 'none',
        // The search field keeps focus.
        onMouseDown: (event) => event.preventDefault(),
      }}
      nativeMenuItemProps={{
        ...optionProps,
        // The search field keeps focus and points at the option.
        tabIndex: -1,
        'data-menu-native-primary': '',
      }}
    />
  );
}

/**
 * The row after the last option while more options load. Not an option, so a
 * viewer can neither focus nor select it, and hidden from assistive tech: the
 * list's status region announces the loading instead.
 */
function LoadingMoreRow({
  size,
  label,
  rowRef,
  virtualRef,
  virtualOffset,
  virtualIndex,
}: {
  size: 'small' | 'medium' | 'large';
  label: string;
  rowRef: RefObject<HTMLLIElement | null>;
  /** The list's row measure, as for an option */
  virtualRef?: (element: HTMLElement | null) => void;
  /** The row's offset from the list's top, in pixels, when virtualized */
  virtualOffset?: number;
  virtualIndex?: number;
}) {
  // Measured during the commit, as an option is.
  useLayoutEffect(() => {
    virtualRef?.(rowRef.current);
  });

  return (
    <ListBoxItem
      ref={rowRef}
      qa="ListBoxLoadingMore"
      aria-hidden="true"
      data-size={size}
      data-index={virtualIndex}
      size={size}
      preset="t4"
      color="#surface-text-soft-2"
      icon={<LoadingIcon />}
      tokens={{
        '$option-virtual-offset':
          virtualOffset == null ? undefined : `${virtualOffset}px`,
      }}
      mods={{ virtual: virtualOffset != null }}
    >
      {label}
    </ListBoxItem>
  );
}

/**
 * Tells screen readers that more options are loading. Filled while they load,
 * and empty otherwise rather than gone: a live region announces a change of its
 * text, and one inserted already filled is unreliable. Outside the listbox,
 * which may hold only options and groups.
 */
function LoadingMoreStatus({
  id,
  label,
  isLoading,
}: {
  id: string;
  label: string;
  isLoading: boolean;
}) {
  return (
    <VisuallyHidden>
      <span id={id} role="status">
        {isLoading ? label : ''}
      </span>
    </VisuallyHidden>
  );
}

// =============================================================================
// Drop Indicator for DnD reordering
// =============================================================================

function ListBoxDropIndicator({
  target,
  dropState,
}: {
  target: DropTarget;
  dropState: DroppableCollectionState;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const { dropIndicatorProps, isHidden, isDropTarget } = useDropIndicator(
    { target },
    dropState,
    ref,
  );

  if (isHidden) {
    return null;
  }

  return (
    <ListBoxDropIndicatorElement
      ref={ref}
      role="option"
      {...dropIndicatorProps}
      mods={{ 'drop-indicator': true, 'drop-target': isDropTarget }}
    >
      <div data-element="Indicator" />
    </ListBoxDropIndicatorElement>
  );
}

interface ListBoxSectionProps<T> {
  getFocus: (key: Key) => OptionFocus;
  listId: string;
  item: any;
  state: any;
  optionStyles?: Styles;
  optionHighlight?: string;
  headingStyles?: Styles;
  sectionStyles?: Styles;
  isParentDisabled?: boolean;
  isReadOnly?: boolean;
  isInvalid?: boolean;
  isValid?: boolean;
  focusOnHover?: boolean;
  isListFocused?: boolean;
  isCheckable?: boolean;
  onClick?: (key: Key) => void;
  size?: 'small' | 'medium' | 'large';
  lastFocusSourceRef?: MutableRefObject<'keyboard' | 'mouse' | 'other'>;
}

function ListBoxSection<T>(props: ListBoxSectionProps<T>) {
  const {
    item,
    state,
    optionStyles,
    optionHighlight,
    headingStyles,
    sectionStyles,
    isParentDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    focusOnHover,
    isListFocused,
    isCheckable,
    onClick: onOptionClick,
    lastFocusSourceRef,
    getFocus,
    listId,
  } = props;
  const heading = item.rendered;

  const { itemProps, headingProps, groupProps } = useListBoxSection({
    heading,
    'aria-label': item['aria-label'],
  });

  return (
    <SectionWrapperElement {...itemProps} styles={sectionStyles}>
      {heading && (
        <StyledSectionHeading
          {...headingProps}
          size={props.size}
          styles={headingStyles}
        >
          {heading}
        </StyledSectionHeading>
      )}
      <SectionListElement {...groupProps}>
        {[...item.childNodes]
          .filter((node: any) => state.collection.getItem(node.key))
          .map((node: any) => (
            <Option
              key={node.key}
              size={props.size}
              item={node}
              state={state}
              styles={optionStyles}
              highlight={optionHighlight}
              isParentDisabled={isParentDisabled}
              isReadOnly={isReadOnly}
              isInvalid={isInvalid}
              isValid={isValid}
              focusOnHover={focusOnHover}
              isListFocused={isListFocused}
              isCheckable={isCheckable}
              lastFocusSourceRef={lastFocusSourceRef}
              onClick={onOptionClick}
              listId={listId}
              focus={getFocus(node.key)}
            />
          ))}
      </SectionListElement>
    </SectionWrapperElement>
  );
}

type SectionComponent = typeof BaseSection;

const ListBoxSectionComponent = Object.assign(BaseSection, {
  displayName: 'Section',
}) as SectionComponent;

ListBox.Item = CollectionItem;

ListBox.Section = ListBoxSectionComponent;
