import { IconMinus } from '@tabler/icons-react';
import {
  BaseProps,
  CONTAINER_STYLES,
  ContainerStyleProps,
  mergeStyles,
  Mods,
  Styles,
  tasty,
  useGlobalStyles,
} from '@tenphi/tasty';
import {
  AnchorHTMLAttributes,
  ForwardedRef,
  forwardRef,
  ForwardRefExoticComponent,
  HTMLAttributes,
  isValidElement,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  PropsWithoutRef,
  ReactNode,
  Ref,
  RefAttributes,
  RefObject,
} from 'react';
import { PositionProps } from 'react-aria';
import { useHotkeys } from 'react-hotkeys-hook';

import { useAutoTooltip } from '../../hooks/use-auto-tooltip';
import { useWarn } from '../../hooks/use-warn';
import { CheckIcon } from '../../icons/CheckIcon';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { wrapIcon } from '../../icons/wrap-icon';
import { ItemActionProvider } from '../../providers/ItemActionContext';
import {
  ITEM_VARIANTS,
  ItemVariant,
  resolveItemVariant,
} from '../../themes/item-themes';
import {
  getDisabledElementProps,
  omitActivationEventProps,
} from '../../utils/disabled-props';
import { highlightText } from '../../utils/highlight-text';
import { mergeProps } from '../../utils/merge-props';
import {
  DynamicIcon,
  ResolvedIcon,
  resolveIcon,
} from '../../utils/resolve-icon';
import { CubeHotKeysProps, HotKeys } from '../HotKeys/HotKeys';
import { IconSwitch } from '../IconSwitch/IconSwitch';
import { ItemAction } from '../ItemAction/ItemAction';
import { ItemCloseAction } from '../ItemAction/ItemCloseAction';
import { ItemBadge } from '../ItemBadge/ItemBadge';
import {
  mergeTooltipFocusProps,
  splitTooltipTriggerProps,
  TooltipFocusProps,
} from '../Tooltip/split-trigger-props';
import { CubeTooltipProviderProps } from '../Tooltip/TooltipProvider';

import type { Props } from '../../types/props';

const ITEM_SIZE_VALUES = [
  'xsmall',
  'small',
  'medium',
  'large',
  'xlarge',
  'inline',
] as const;

/** Known modifiers for Item component */
export type ItemMods = Mods<{
  'has-icon'?: boolean;
  'has-start-content'?: boolean;
  'has-end-content'?: boolean;
  'has-right-icon'?: boolean;
  'has-label'?: boolean;
  'has-prefix'?: boolean;
  'has-suffix'?: boolean;
  'has-description'?: boolean;
  'wrap-description'?: boolean;
  'has-actions'?: boolean;
  'has-actions-content'?: boolean;
  'has-pinned-actions'?: boolean;
  'actions-below'?: boolean;
  'auto-hide-actions'?: boolean;
  'preserve-actions-space'?: boolean;
  'actions-replace-suffix'?: boolean;
  'suffix-placement'?: string;
  checkmark?: boolean;
  disabled?: boolean;
  selected?: boolean;
  indeterminate?: boolean;
  loading?: boolean;
  size?: string;
  description?: string;
  type?: string;
  theme?: string;
  shape?: string;
}>;

export interface CubeItemProps extends BaseProps, ContainerStyleProps {
  icon?: DynamicIcon<ItemMods> | 'checkmark';
  rightIcon?: DynamicIcon<ItemMods>;
  prefix?: ReactNode;
  suffix?: ReactNode;
  description?: ReactNode;
  descriptionPlacement?: 'inline' | 'block';
  /**
   * Whether a long description wraps onto more lines instead of ending in an ellipsis.
   * @default true for `type="card"` and `type="header"`, false otherwise
   */
  wrapDescription?: boolean;
  /**
   * When true, the item is rendered inside a wrapper element to separate the actions from the item.
   * @default false
   */
  insideWrapper?: boolean;
  /**
   * Whether the item is selected.
   * @default false
   */
  isSelected?: boolean;
  /**
   * Actions to render inline or placeholder mode for ItemButton wrapper.
   * - ReactNode: renders actions inline as part of the grid layout
   * - true: placeholder mode for ItemButton (enables --actions-width calculation)
   */
  actions?: ReactNode | true;
  /**
   * Where the `actions` run sits:
   * - `end` - In a column at the end of the item, beside the label and description
   * - `below` - In a row of its own below the label and description, aligned with the label
   *
   * Ignored with `autoHideActions` and inside a wrapper (`insideWrapper`).
   * @default "end"
   */
  actionsPlacement?: 'end' | 'below';
  /**
   * When the `actions` run moves below the label and description, as
   * `actionsPlacement="below"` does from JavaScript:
   * - `true` - On `@mobile`, a viewport narrower than 920px
   * - a string - Any state or condition, such as `'@media(w < 600px)'` or
   *   `'@(panel, w < 480px)'`. A container condition needs that container
   *   around the item.
   *
   * The switch is CSS only, so the item does not re-render. `pinnedActions`
   * stay at the end either way. Ignored with `autoHideActions` and inside a
   * wrapper (`insideWrapper`).
   */
  actionsBelowState?: boolean | string;
  /**
   * Controls that stay at the end of the item's first row even when the
   * `actions` move below, such as `Item.CloseAction` or a menu trigger. In the
   * `end` placement they follow the actions.
   */
  pinnedActions?: ReactNode;
  /**
   * When true, actions are hidden by default and shown only on hover, focus, or focus-within.
   * A device without hover (a touch screen) shows them at rest.
   * `hiddenActionsSpace` decides how the row makes room for them.
   */
  autoHideActions?: boolean;
  /**
   * How auto-hidden actions get their space. Only applies when `autoHideActions` is true.
   * - `collapse`: hidden actions take no width; shown, they narrow the label.
   * - `preserve`: hidden actions keep their width; only their opacity changes.
   * - `suffix`: hidden actions take no width; shown, they take the suffix's place
   *   and the suffix fades out. The suffix slot also holds the `hotkeys` hint and a
   *   loading icon in it; with the slot empty, or on a device without hover, it
   *   works as `collapse`. Plain `Item` only: `ItemButton` does not support it.
   * @default "collapse"
   */
  hiddenActionsSpace?: 'collapse' | 'preserve' | 'suffix';
  /**
   * Where the suffix sits.
   * - `end`: at the end of the row, next to the actions; the label takes the free space.
   * - `after-label`: right after the label, and the free space goes after the suffix.
   *   When space runs short, the label still truncates first.
   * @default "end"
   */
  suffixPlacement?: 'end' | 'after-label';
  /**
   * When true and insideWrapper is true, this controls the visibility of the actions.
   * @default false
   */
  showActions?: boolean;
  /**
   * When true and insideWrapper is true, the width reserved for the actions
   * run changes without animating. The wrapper sets it while it publishes the
   * first width it measures: on mount, once a closed container opens, or
   * after its run is replaced.
   * @default false
   */
  skipActionsWidthTransition?: boolean;
  /**
   * When true, preserves the actions width when hidden (only changes opacity).
   * Only applies when autoHideActions is true. `hiddenActionsSpace` wins when both are set.
   * @deprecated Use `hiddenActionsSpace="preserve"`.
   * @default false
   */
  preserveActionsSpace?: boolean;
  /**
   * When true, disables focus on action buttons by setting tabIndex={-1}.
   * @default false
   */
  disableActionsFocus?: boolean;
  size?:
    | 'xsmall'
    | 'small'
    | 'medium'
    | 'large'
    | 'xlarge'
    | 'inline'
    | number
    | (string & {});
  type?:
    | 'item'
    | 'header'
    | 'primary'
    | 'outline'
    | 'outline-2'
    | 'clear'
    | 'link'
    | 'card'
    | (string & {});
  theme?:
    | 'default'
    | 'danger'
    | 'success'
    | 'special'
    | 'warning'
    | 'note'
    | 'current'
    | (string & {});
  /** Keyboard shortcut that triggers the element when pressed */
  hotkeys?: string;
  /**
   * Tooltip content and configuration:
   * - string: simple tooltip text
   * - true: auto tooltip on overflow (shows whichever of the label and a string
   *   description is truncated)
   * - object: advanced configuration with optional auto property
   */
  tooltip?:
    | string
    | boolean
    | (Omit<CubeTooltipProviderProps, 'children'> & { auto?: boolean });
  /**
   * HTML button type to avoid implicit form submission when used as `as="button"`.
   * Kept separate from visual `type` prop.
   */
  htmlType?: 'button' | 'submit' | 'reset';
  labelProps?: Props;
  descriptionProps?: Props;
  keyboardShortcutProps?: Props;
  /**
   * The slot which the loading icon should replace in loading state.
   * - "auto": Smart selection - prefers icon if present, then rightIcon, fallback to icon
   * - Specific slot names: Always use that slot
   * @default "auto"
   */
  loadingSlot?: 'auto' | 'icon' | 'rightIcon' | 'prefix' | 'suffix';
  /**
   * When true, shows loading state by replacing the specified slot with LoadingIcon
   * and makes the component disabled.
   */
  isLoading?: boolean;
  /**
   * Shape of the item's border radius.
   * - `card` - Card shape with larger border radius (`1cr`)
   * - `button` - Button shape with default border radius (default)
   * - `sharp` - Sharp corners with no border radius (`0`)
   * - `pill` - Pill shape with fully rounded ends (`round`)
   * @default "button"
   */
  shape?: 'card' | 'button' | 'sharp' | 'pill';
  /**
   * @private
   * Default tooltip placement for the item. `right` is for an item of a list:
   * its tooltip opens below the item on mobile, or when neither side has room.
   * @default "top"
   */
  defaultTooltipPlacement?: PositionProps['placement'];
  /**
   * @private
   * Keeps the item focusable while it is disabled. A composite widget whose
   * arrow keys reach a disabled item, as WAI-ARIA tabs and toolbars do, sets it
   * on its items: the item is then marked `aria-disabled` and kept inert, as it
   * is while it shows a tooltip, instead of taking the native `disabled`
   * attribute, which would drop it from focus.
   */
  keepFocusWhenDisabled?: boolean;
  /**
   * @private
   * The native `disabled` attribute, which `useAction` forwards through
   * `ItemButton`. Treated as an alias of `isDisabled` so that the item stays
   * the only place deciding how the disabled state reaches the DOM.
   */
  disabled?: boolean;
  /**
   * @private
   * Rendered inside the item's element but outside every slot, before them.
   * For a node that has to live in the element without being part of what it
   * shows — the visually hidden native input a button radio lays over itself.
   * Passing such a node as `children` instead would make it part of the label:
   * the auto tooltip and `highlight` only work on a string label, and
   * `has-label` would render an empty, padded `Label` next to a lone icon.
   *
   * As a function it renders the element that takes focus, and receives the
   * tooltip's focus-side trigger props to put on it (see
   * `splitTooltipTriggerProps`): focus lands on that input, not on the item,
   * so on the item they would never open the tooltip from the keyboard. It
   * also learns whether the tooltip can open, which decides whether a
   * disabled input has to keep its focus (see `getDisabledElementProps`).
   */
  hiddenContent?:
    | ReactNode
    | ((
        tooltipFocusProps: TooltipFocusProps,
        isTooltipActive: boolean,
      ) => ReactNode);
  /**
   * Ref to access the label element directly
   */
  labelRef?: Ref<HTMLElement>;
  /**
   * Heading level for the Label element when type="header" or type="card".
   * Changes the Label's HTML tag to the corresponding heading (h1-h6).
   * @default 3
   */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * String to highlight within children.
   * Only works when children is a plain string.
   */
  highlight?: string;
  /**
   * Whether highlight matching is case-sensitive.
   * @default false
   */
  highlightCaseSensitive?: boolean;
  /**
   * Custom styles for highlighted text.
   */
  highlightStyles?: Styles;
  /**
   * Variant of the item.
   */
  variant?: ItemVariant;
}

/**
 * The props that lay the actions out in the item's own grid. A wrapper whose
 * item is a button with its actions run beside it (`ItemButton`, a tab, a
 * picker trigger) omits them: the run can't move below, and a pinned zone
 * inside the button would nest buttons.
 */
export type ItemGridActionsProps =
  'actionsPlacement' | 'actionsBelowState' | 'pinnedActions';

// The checkmark slot's indeterminate state, drawn like `CheckIcon`.
const MinusIcon = wrapIcon('MinusIcon', <IconMinus />);

const DEFAULT_ICON_STYLES: Styles = {
  $: '>',
  display: 'grid',
  placeItems: 'center',
  placeContent: 'stretch',
  aspectRatio: '$icon-slot-ratio',
  width: '$icon-slot-min-width $icon-slot-width initial',
  opacity: {
    '': 1,
    'checkmark & selected': 1,
    'checkmark & !selected': 0,
    'checkmark & !selected & hovered': 0.4,
    'checkmark & indeterminate': 1,
  },
};

// Shared by the two action zones, `Actions` and `PinnedActions`: a row of
// action buttons as tall as the item's own slot, its buttons centered in it.
const ACTIONS_ZONE_STYLES: Styles = {
  $: '>',
  display: 'flex',
  gap: '$item-gap',
  placeItems: 'center',
  placeSelf: 'stretch',
  boxSizing: 'border-box',
  height: 'min ($size - 2bw)',

  // Size for the action buttons: 24px from a medium row up, WCAG 2.2's
  // minimum target size.
  '$action-size': 'min(max($min-action-size, ($size - 1x)), 3x)',
  // Side padding for the button
  '$side-padding': '(($size - $action-size - 2bw) / 2)',
};

/**
 * @private
 * What a chip built on `Item` (`Badge`, `Tag`) keeps at the inline size, where
 * a plain item is flush: it has a surface, so its content must not touch the
 * edge. A slot's property takes the value `Item` gives it at the other sizes.
 */
export const INLINE_CHIP_STYLES: Styles = {
  // oxlint-disable-next-line tasty/require-default-state -- extends `Item`'s map, whose other sizes stay
  height: { 'size=inline': '(1lh + 2bw)' },
  // oxlint-disable-next-line tasty/require-default-state -- extends `Item`'s map, whose other sizes stay
  width: { 'size=inline': 'min (1lh + 2bw)' },
  verticalAlign: 'baseline',
  // oxlint-disable-next-line tasty/require-default-state -- extends `Item`'s map, whose other sizes stay
  '$inline-padding': {
    'size=inline': 'max($min-inline-padding, $inline-compensation)',
  },
  '$item-border-width': '1bw',
  '$icon-slot-width': '($size - 2bw)',
  '$icon-slot-min-width': 'auto',
  '$icon-slot-ratio': '1 / 1',
  '$icon-gap': '0px',
  '$min-action-size': '(2x + 2bw)',
};

/**
 * Keeps a press on an action from also pressing the element that hosts it.
 * Also used by the table header's actions, which sit outside its `Item`.
 */
export const ACTIONS_EVENT_HANDLERS = {
  onClick: (e: MouseEvent) => e.stopPropagation(),
  onPointerDown: (e: PointerEvent) => e.stopPropagation(),
  // A menu item runs on a mouse release it was not pressed on, so a press can
  // start on its trigger and end on it: such a release from an action must not
  // reach the row. Any other release must reach the document, where React Aria
  // ends a touch press; without it a tap on an action ends as a miss.
  onPointerUp: (e: PointerEvent) => {
    if (e.pointerType === 'mouse') e.stopPropagation();
  },
  onMouseDown: (e: MouseEvent) => e.stopPropagation(),
  onMouseUp: (e: MouseEvent) => e.stopPropagation(),
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.stopPropagation();
    }
  },
};

const ItemElement = tasty({
  as: 'div',
  styles: {
    '@native-row': 'menu-native-row',
    '@interacted':
      'active | :hover | :focus | :focus-within | :has([data-pressed])',
    // When auto-hidden actions show. A device without hover shows them at rest:
    // nothing could reveal them there, since a tap runs the row.
    '@actions-revealed':
      '(@interacted & !inside-wrapper) | (inside-wrapper & actions-shown) | @media(hover: none)',
    // A plain Item's auto-hidden actions while they are hidden.
    '@actions-collapsed':
      'auto-hide-actions & !preserve-actions-space & !inside-wrapper & !@actions-revealed',
    // The `actions` run on a row of its own below the label and description
    // (only when there is a run: pinned controls alone never move).
    // `actionsBelowState` widens it with a condition of the caller's, which can
    // be a container query: so only sub-elements read it (an item inside its
    // own container sees that container only from them), and every map that
    // reads it keeps its base value as a `_` floor or emits nothing by default.
    '@actions-below': 'has-actions-content & actions-below',
    // Shown auto-hidden actions that take the suffix's place
    // (`hiddenActionsSpace="suffix"`). Hidden, they collapse as above. Never
    // with `@actions-below`, which auto-hidden actions don't take.
    // Nor on a device without hover: actions always on show would hide the
    // suffix for good, so there they sit beside it.
    '@actions-replace-suffix': 'actions-replace-suffix & !@media(hover: none)',
    '@actions-in-suffix': '@actions-replace-suffix & @interacted',
    // An `after-label` suffix on the label's line, above an inline description
    // that runs under both (see `gridTemplate`).
    '@suffix-on-label-line':
      'suffix-placement=after-label & description=inline & has-label',

    display: 'inline-grid',
    flow: 'column dense',
    gap: 0,
    outline: 0,
    placeItems: 'stretch',
    placeContent: 'stretch',
    // `pinned` is the last column: the `PinnedActions` zone keeps it when the
    // `actions` run moves below. Empty, it is 0px wide.
    gridTemplate: {
      '': '"icon prefix label suffix rightIcon actions pinned" auto "icon prefix label suffix rightIcon actions pinned" auto / max-content max-content $label-column $suffix-column max-content max-content max-content',
      'description=inline':
        '"icon prefix description suffix rightIcon actions pinned" auto / max-content max-content $label-column $suffix-column max-content max-content max-content',
      'description=inline & has-label':
        '"icon prefix label suffix rightIcon actions pinned" auto "icon prefix description suffix rightIcon actions pinned" auto / max-content max-content $label-column $suffix-column max-content max-content max-content',
      // An `after-label` suffix stays on the label's line, and the description
      // runs under both: in the label's column alone, a longer description
      // would widen that column and push the suffix away from the label.
      '@suffix-on-label-line':
        '"icon prefix label suffix rightIcon actions pinned" auto "icon prefix description description rightIcon actions pinned" auto / max-content max-content $label-column $suffix-column max-content max-content max-content',
      'description=block':
        '"icon prefix label suffix rightIcon actions pinned" auto "description description description description description description description" auto / max-content max-content $label-column $suffix-column max-content max-content max-content',
    },
    // The label and suffix tracks. By default the label takes the free space,
    // so the suffix sits at the end, next to the actions. An `after-label`
    // suffix follows the label and the free space goes after it: the label
    // track stops at its text but still gives way first when space runs short.
    // The suffix track's floor is the suffix's own width (`Suffix.width`), not
    // a `max-content` minimum: that would also take the full text of a
    // description spanning the track, which then overflows a narrow row.
    '$label-column': {
      _: '1sf',
      'suffix-placement=after-label': 'minmax(0, max-content)',
    },
    '$suffix-column': {
      _: 'max-content',
      'suffix-placement=after-label': '1fr',
    },
    // Prevent items from shrinking inside vertical flex layouts (Menu, ListBox, etc)
    flexShrink: {
      '': 'initial',
      'menuitem | listboxitem': 0,
    },
    position: 'relative',
    padding: {
      '': 0,
      'type=card': '.5x',
    },
    margin: 0,
    radius: {
      '': true,
      'shape=card': '1cr',
      'shape=button': true,
      'shape=sharp': '0',
      'shape=pill': 'round',
    },
    height: {
      '': 'min $size',
      'size=inline': 'min 1lh',
    },
    // An inline item one line tall sits on the line of the text around it, as
    // `TextItem` does. On the baseline, an icon would push it off that line.
    verticalAlign: { _: 'baseline', 'size=inline': 'bottom' },
    width: {
      '': 'min $size',
      // An actions run is end content just like a right icon — a trigger that
      // puts its caret in the run instead of the `rightIcon` slot must keep the
      // same minimum as one that does not. Only for a SIBLING run: an in-grid
      // one is laid out by this element's own columns, which already sized the
      // row before the run existed, and widening it there would push a tab's or
      // a tag's border out past its content.
      'has-icon & (has-right-icon | (has-actions & inside-wrapper))':
        'min ($size * 2)',
      'size=inline': 'min 0',
    },
    // The `*.item` variants leave the border to this one.
    border: '$item-border-width #clear',
    fill: {
      '': '#dark.0',
      'hovered | focused': '#dark.03',
      selected: '#dark.09',
      'selected & (hovered | focused)': '#dark.12',
      pressed: '#dark.09',
      disabled: '#clear',
    },
    color: {
      '': '#dark-02',
      hovered: '#dark-02',
      pressed: '#dark',
      disabled: '#disabled-surface-text',
    },
    preset: {
      '': 't3',
      '!type=item': 't3m',
      'size=xsmall': 't4',
      'size=xlarge': 't2',
      'size=inline': 'inherit',
      '!type=item & (size=medium | size=small | size=large)': 't3m',
      '!type=item & size=xlarge': 't2m',
      '(type=header | type=card) & (size=xsmall | size=small | size=medium)':
        'h6',
      '(type=header | type=card) & size=large': 'h5',
      '(type=header | type=card) & size=xlarge': 'h4',
    },
    recipe: 'reset button',
    transition: 'theme',
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- every variant sets its own whole `outline` and would drop an offset folded into one here
    outlineOffset: '$outline-offset',
    cursor: {
      '': 'inherit',
      ':is(a)': 'pointer',
      ':is(button) | listboxitem | menuitem': '$pointer',
      disabled: 'not-allowed',
    },
    // A pressable item's label is not text to select. React Aria blocks
    // selection only while the item itself is pressed, so a double-click
    // beside it (a list's padding) highlighted the label as the nearest word.
    // A static item stays selectable.
    userSelect: {
      '': false,
      ':is(a, button, label) | listboxitem | menuitem': 'none',
    },

    $size: {
      '': '$size-md',
      'size=xsmall': '$size-xs',
      'size=small': '$size-sm',
      'size=medium': '$size-md',
      'size=large': '$size-lg',
      'size=xlarge': '$size-xl',
      'size=inline': '(1lh + 2bw)',
    },
    // The inline size is flush: it sits in a table cell or a line of text, so
    // its content starts where the text around it does. Its values are here,
    // and the slots read them. A `size=inline` key in a slot's own map would
    // add CSS rules to every item, whatever its size. For the same reason the
    // values of the other sizes are `_` floors, not `''` defaults.
    '$inline-padding': {
      _: 'max($min-inline-padding, (($size - 1lh - 2bw) / 2 + $inline-compensation))',
      // Not a plain `0px`: Tasty would register the property as a length, and
      // `1lh` above would then resolve on the item, not on the slot that reads
      // it, whose line can be shorter (a description's).
      'size=inline': '0x',
    },
    '$item-border-width': { _: '1bw', 'size=inline': '0px' },
    // A square as tall as the row, or at the inline size a slot that fits the icon.
    '$icon-slot-width': { _: '($size - 2bw)', 'size=inline': 'max-content' },
    // The slot is never narrower than the icon size: an SVG with no width of
    // its own would take 0px.
    '$icon-slot-min-width': { _: 'auto', 'size=inline': '$icon-size' },
    '$icon-slot-ratio': { _: '1 / 1', 'size=inline': 'auto' },
    // Between an icon and the label. The square slot spaces the other sizes.
    '$icon-gap': { _: '0px', 'size=inline & has-label': '.5x' },
    // The smallest action button. The inline size has no room around a button,
    // so the button is 24px itself, WCAG 2.2's minimum target size.
    '$min-action-size': { _: '(2x + 2bw)', 'size=inline': '3x' },
    '$block-padding': {
      '': '.5x',
      'size=xsmall | size=small': '.25x',
      'size=inline': 0,
    },
    '$inline-compensation': '.5x',
    '$min-inline-padding': '(1x - 1bw)',

    // Gap between the `Prefix` / `Suffix` slots and the `Label`. Zero by
    // default because most prefix and suffix content is a box that already
    // carries its own presence — a checkbox, a kbd chip, a badge — and a gap
    // on top of that reads as too much. A BARE GLYPH is the case that needs
    // one: it sits flush against the label, where the same glyph in the `Icon`
    // slot looks spaced because that slot centres it in a `$size` square.
    //
    // Set it at the call site for those:
    //   <Item styles={{ '$prefix-gap': '1x' }} prefix={<MemberIcon />}>
    //
    // An `after-label` suffix gets one by default: it sits right after the
    // label's text, with no free space between them to keep them apart.
    '$prefix-gap': 0,
    '$suffix-gap': { _: 0, 'suffix-placement=after-label': '1x' },

    '$label-padding-left': {
      '': '$inline-padding',
      'has-start-content': '0',
    },
    '$label-padding-right': {
      '': '$inline-padding',
      'has-end-content': '0',
      // Restore padding when actions are hidden AND no other visible end content
      '@actions-collapsed & !has-suffix & !has-right-icon & !has-pinned-actions':
        '$inline-padding',
      'inside-wrapper & !has-suffix & !has-right-icon & !has-pinned-actions & !preserve-actions-space & !@actions-revealed':
        '$inline-padding',
    },
    '$label-padding-bottom': {
      '': '$block-padding',
      'description=inline': '0',
    },
    '$description-padding-left': {
      '': '$inline-padding',
      'has-start-content': 0,
      'description=block': '($inline-padding - $inline-compensation + 1bw)',
      'description=block & !has-start-content': '$inline-padding',
    },
    // The suffix's end padding. Dropped next to a right icon, and next to a
    // sibling run, which already carries `$side-padding` on both sides: the
    // suffix must not add the inline padding on top of it. Same restriction as
    // the minimum width above: only while the run is shown or keeps its space,
    // since a hidden run is 0px wide and the suffix keeps its own end padding
    // then, as the label does (`$label-padding-right`).
    '$suffix-padding-right': {
      '': '$inline-padding',
      'has-right-icon | (has-actions & inside-wrapper & (@actions-revealed | preserve-actions-space))': 0,
    },
    '$description-padding-right': {
      '': '$inline-padding',
      'has-end-content': 0,
      'description=block': '($inline-padding - $inline-compensation + 1bw)',
      'description=block & !has-end-content': '$inline-padding',
      // Under a suffix on the label's line, the description runs under the
      // suffix to the row's end, so it ends where the suffix's text does.
      '@suffix-on-label-line': '$suffix-padding-right',
    },
    '$description-padding-bottom': {
      '': 0,
      'has-label & description=inline': '$block-padding',
      'has-label & description=block':
        'max($block-padding, (($size - 4x) / 2) + $block-padding)',
    },

    Icon: mergeStyles(DEFAULT_ICON_STYLES, {
      gridArea: 'icon',
      margin: '$icon-gap right',
      // A native row's Icon, Label and Description are aria-hidden copies of
      // the primary link that keep the slot layout. Presses pass through them
      // to the primary anchor, so it is the hit target wherever the text runs.
      pointerEvents: { '': undefined, '@native-row': 'none' },
    }),

    RightIcon: mergeStyles(DEFAULT_ICON_STYLES, {
      gridArea: 'rightIcon',
      margin: '$icon-gap left',
    }),

    Label: {
      $: '>',
      margin: 0,
      zIndex: { '': undefined, '@native-row': 1 },
      pointerEvents: { '': undefined, '@native-row': 'none' },
      gridArea: 'label',
      display: 'block',
      placeSelf: 'center start',
      boxSizing: 'border-box',
      placeContent: 'stretch',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      width: '0 100%',
      preset: 'inherit',
      transition: 'padding',
      padding:
        '$block-padding $label-padding-right $label-padding-bottom $label-padding-left',
      // The actions below leave the row's end free: take back the end padding
      // they made the label drop, unless other end content still sits there.
      '$label-padding-right': {
        '': undefined,
        '@actions-below & !has-suffix & !has-right-icon & !has-pinned-actions':
          '$inline-padding',
      },
    },

    Description: {
      $: '>',
      gridArea: 'description',
      pointerEvents: { '': undefined, '@native-row': 'none' },
      preset: {
        '': 't4',
        'type=card | type=header': 't3',
      },
      placeSelf: 'center start',
      boxSizing: 'border-box',
      color: 'inherit',
      opacity: {
        '': 0.75,
        'type=card | type=header': 1,
      },
      overflow: 'hidden',
      whiteSpace: {
        '': 'nowrap',
        'wrap-description': 'normal',
      },
      textOverflow: 'ellipsis',
      width: 'initial 100% 100%',
      textAlign: 'left',
      padding:
        '0 $description-padding-right $description-padding-bottom $description-padding-left',
      // As on `Label`.
      '$description-padding-right': {
        '': undefined,
        '@actions-below & !has-suffix & !has-right-icon & !has-pinned-actions':
          '$inline-padding',
      },
      // Its end padding can change as actions show or hide; it moves with
      // them, as the label's and the suffix's do.
      transition: 'padding',
    },

    Prefix: {
      $: '>',
      display: 'grid',
      flow: 'column',
      placeItems: 'center',
      placeContent: 'stretch',
      gridArea: 'prefix',
      zIndex: { '': undefined, '@native-row': 1 },
      pointerEvents: { '': undefined, '@native-row': 'none' },
      // The trailing value is `$prefix-gap` (see the token above): the grid
      // supplies no gap and `Label` drops its own left padding for any start
      // content, so a bare prefix glyph would otherwise sit flush against the
      // label. The leading value is the item's gutter, yielding to the icon
      // slot when one is present.
      padding: {
        '': '0 $prefix-gap 0 $inline-padding',
        'has-icon': '$prefix-gap right',
      },
    },

    Suffix: {
      $: '>',
      display: 'grid',
      flow: 'column',
      // On the label's line alone, the label's text sits at the line's end
      // (its bottom padding goes to the description), so the suffix's does too.
      placeItems: { '': 'center', '@suffix-on-label-line': 'end center' },
      placeContent: 'stretch',
      gridArea: 'suffix',
      zIndex: { '': undefined, '@native-row': 1 },
      // A suffix faded out under the actions that took its place no longer
      // responds either: the pointer there reaches the row.
      pointerEvents: {
        '': undefined,
        '@native-row': 'none',
        '@actions-in-suffix': 'none',
      },
      // Mirror of `Prefix`: the leading value is `$suffix-gap`, the trailing
      // one `$suffix-padding-right`.
      padding: '0 $suffix-padding-right 0 $suffix-gap',
      // An `after-label` suffix starts its track, right after the label, and
      // the rest of the track is the row's free space.
      placeSelf: {
        '': undefined,
        'suffix-placement=after-label': 'stretch start',
      },
      // The floor of an `after-label` suffix's track (`$suffix-column`): the
      // label gives way first, never the suffix.
      width: {
        '': undefined,
        'suffix-placement=after-label': 'min max-content',
      },
      // Shown actions that take the suffix's place cover it, so it fades out
      // as they fade in.
      opacity: { '': undefined, '@actions-in-suffix': 0 },
      // The run's reserved width animates as it appears; so does this.
      transition: 'padding, opacity',
    },

    Actions: mergeStyles(ACTIONS_ZONE_STYLES, {
      zIndex: { '': undefined, '@native-row': 1 },
      pointerEvents: { '': undefined, '@native-row': 'none' },
      gridArea: {
        _: 'actions',
        // Actions that take the suffix's place live in its cell, at its end,
        // where the row's end content sits. Hidden ones stay there too:
        // collapsed and clipped (`@actions-collapsed`), they take no width and
        // no hit area, and hiding them never sends them back to a column of
        // their own, which would narrow the label for the length of their
        // width transition.
        '@actions-replace-suffix': 'suffix',
        // Below, the run takes a row of its own under every other slot, from
        // the label's column (the description's, when that spans the row) to
        // the end.
        '@actions-below': '3 / 3 / auto / -1',
        '@actions-below & description=block': '3 / 1 / auto / -1',
      },
      placeSelf: { '': 'stretch', '@actions-replace-suffix': 'stretch end' },
      // Below, the run starts where the text does and wraps onto more lines.
      placeContent: { _: 'end', '@actions-below': 'center start' },
      flow: { '': undefined, '@actions-below': 'row wrap' },
      height: {
        _: 'min ($size - 2bw)',
        // Below, the row hugs its buttons: a slot-tall row would center them
        // in space above that pushes them away from the text they belong to.
        // The item's rhythm comes back as padding below (see `padding`).
        '@actions-below': 'min 0',
        // Actions in the suffix's cell on the label's line alone take that
        // line's height: a row's would stretch the line, and the row, taller.
        '@actions-replace-suffix & @suffix-on-label-line': 'auto',
      },
      padding: {
        _: '0 $side-padding',
        // Inside a wrapper this column is a PLACEHOLDER: the run itself is a
        // sibling that carries its own side padding, and `--actions-width`
        // already includes it. Repeating it here is at best a no-op — the column
        // is `border-box` and that wide — and at worst wrong: an EMPTY run
        // publishes a width of 0, and the padding would still reserve
        // `2 * $side-padding` for nothing, pushing a right icon inwards.
        'inside-wrapper': 0,
        // Hidden auto-hide actions collapse to zero width, as documented: the
        // label already restores its own end padding (`$label-padding-right`).
        '@actions-collapsed': 0,
        // Lined up with the text above: the label's start, or the start of a
        // description that spans the row. Twice the block padding below, as a
        // button has no line spacing to lend the bottom edge.
        '@actions-below':
          '0 $inline-padding (2 * $block-padding) $label-padding-left',
        '@actions-below & description=block':
          '0 $inline-padding (2 * $block-padding) $description-padding-left',
      },
      // A hidden action is invisible but would still spill over the label
      // and catch a tap there (a touch screen has no hover to reveal it first).
      // `clip` removes that hit area and keeps the action focusable, so
      // `:focus-within` still reveals it; unlike `hidden`, it never scrolls.
      overflow: {
        '': undefined,
        '@actions-collapsed': 'clip',
      },
      width: {
        '': 'fixed ($actions-width, 0px)',
        'has-actions-content & !auto-hide-actions':
          'max calc-size(max-content, size)',
        'has-actions-content & auto-hide-actions & !preserve-actions-space':
          'max 0px',
        'has-actions-content & auto-hide-actions & !preserve-actions-space & @actions-revealed':
          'max calc-size(max-content, size)',
        'has-actions-content & auto-hide-actions & preserve-actions-space':
          'max calc-size(max-content, size)',
      },
      opacity: {
        // A floor, so the hidden state stays outside `@media`: jsdom skips those
        // rules, and a hidden action must read as invisible there.
        _: 0,
        // `100%` on purpose: states with the same value share one rule, and
        // jsdom before 27 drops that one, as it can't read a `:not()` in a
        // selector list. Always-shown actions would then read as invisible.
        '!auto-hide-actions': 1,
        'auto-hide-actions & @actions-revealed': '100%',
      },
      transition: {
        '': 'width $transition ease-out, opacity $transition ease-out, padding $transition ease-out',
        // The wrapper's first measurement lands here with no width transition,
        // so the row starts at its reserved width instead of growing into it.
        'skip-actions-width-transition':
          'opacity $transition ease-out, padding $transition ease-out',
      },
      interpolateSize: 'allow-keywords',
    }),

    // Controls that keep the row's end when the `actions` run moves below.
    // Menu rows, the only native rows, take none (see `MenuItem`), so unlike
    // `Actions` it has no native-row handling.
    PinnedActions: mergeStyles(ACTIONS_ZONE_STYLES, {
      gridArea: 'pinned',
      placeContent: 'end',
      // With the actions below, the text can run to several lines: the zone
      // keeps the top corner, its controls on the label's first line, rather
      // than centering on the whole text.
      placeSelf: { _: 'stretch', '@actions-below': 'start stretch' },
      height: { _: 'min ($size - 2bw)', '@actions-below': 'min 0' },
      // Next to a run at the end, the run's own end padding already separates
      // the two, so this one drops its start padding.
      padding: {
        _: '0 $side-padding',
        'has-actions-content': '$side-padding right',
        '@actions-collapsed': '0 $side-padding',
        // Actions that take the suffix's place are never at the end, shown or
        // hidden: keeping both paddings keeps the row still as they show.
        '@actions-replace-suffix': '0 $side-padding',
        '@actions-below': '$block-padding top, $side-padding left right',
      },
    }),
  },
  variants: {
    ...ITEM_VARIANTS,
    // ItemCard's palette stays local so consumer directives reach this owner.
    'default.item-card': mergeStyles(ITEM_VARIANTS['default.card'], {
      fill: '#surface',
      border: '#border',
    }),
  },
  styleProps: CONTAINER_STYLES,
});

// Valid type+theme combinations. `current` is a theme like any other here: it
// has a flavour for every type, so it is listed wherever `default` is.
const STANDARD_THEMES = [
  'default',
  'success',
  'danger',
  'warning',
  'note',
  'special',
  'current',
];
const CARD_THEMES = [
  'default',
  'success',
  'danger',
  'warning',
  'note',
  'current',
];
const HEADER_THEMES = ['default'];

/**
 * Warns about prop combinations the item does not support: a theme its type
 * has no flavour for, and the icons or loading state the "link" type cannot
 * show.
 */
function useItemPropWarnings({
  type,
  theme,
  icon,
  rightIcon,
  isLoading,
}: {
  type: string;
  theme: string;
  icon: CubeItemProps['icon'];
  rightIcon: CubeItemProps['rightIcon'];
  isLoading: boolean;
}) {
  const isInvalidCombination =
    (type === 'header' && !HEADER_THEMES.includes(theme)) ||
    (type === 'card' && !CARD_THEMES.includes(theme)) ||
    (!['header', 'card'].includes(type) && !STANDARD_THEMES.includes(theme));

  useWarn(isInvalidCombination, {
    key: ['Item', 'invalid-type-theme', type, theme],
    args: [
      `Item: Invalid type+theme combination. type="${type}" does not support theme="${theme}".` +
        (type === 'header'
          ? ' The "header" type only supports theme: default.'
          : type === 'card'
            ? ' The "card" type only supports themes: default, success, danger, warning, note, current.'
            : ' Standard types support themes: default, success, danger, warning, note, special, current.'),
    ],
  });

  // Warn if link type is used with icons or loading state
  const hasLinkWithIcons = type === 'link' && (icon || rightIcon);
  const hasLinkWithLoading = type === 'link' && isLoading;
  const hasLinkRestrictions = hasLinkWithIcons || hasLinkWithLoading;

  const linkRestrictionMessages: string[] = [];
  if (hasLinkWithIcons) {
    linkRestrictionMessages.push('icons (`icon` or `rightIcon` props)');
  }
  if (hasLinkWithLoading) {
    linkRestrictionMessages.push('loading state (`isLoading` prop)');
  }

  useWarn(hasLinkRestrictions, {
    key: ['Item', 'link-restrictions'],
    args: [
      `Item: The "link" type does not support ${linkRestrictionMessages.join(' or ')}. Remove these props when using type="link".`,
    ],
  });
}

/**
 * Splits `size` between the two ways the element takes it. A named size sets
 * the `size` mod, which picks the matching `$size` in the styles; any other
 * value (a number of pixels or a custom length) sets the `$size` token itself.
 */
function resolveItemSize(size: NonNullable<CubeItemProps['size']>): {
  sizeMod?: string;
  sizeToken?: string;
} {
  if (typeof size === 'number') return { sizeToken: `${size}px` };

  if ((ITEM_SIZE_VALUES as readonly string[]).includes(size)) {
    return { sizeMod: size };
  }

  return { sizeToken: size };
}

/**
 * The slot the loading icon replaces, or `undefined` when the item is not
 * loading. Auto logic: prefer icon if present, then rightIcon, fallback to
 * icon.
 */
function resolveLoadingSlot(
  loadingSlot: NonNullable<CubeItemProps['loadingSlot']>,
  isLoading: boolean,
  icon: ResolvedIcon,
  rightIcon: ResolvedIcon,
) {
  if (!isLoading) return undefined;
  if (loadingSlot !== 'auto') return loadingSlot;

  return rightIcon.hasSlot && !icon.hasSlot ? 'rightIcon' : 'icon';
}

/** What an icon slot renders, and the key its `IconSwitch` transitions on. */
interface IconSlot {
  hasSlot: boolean;
  content: ReactNode;
  key: string;
}

/** A stable key for icon transitions, based on the icon type. */
function getIconKey(icon: ReactNode) {
  if (isValidElement(icon)) {
    return (
      (icon.type as any)?.displayName || (icon.type as any)?.name || 'icon'
    );
  }

  return icon ? 'icon' : 'empty';
}

/**
 * Applies the loading state to an icon slot. The slot renders when it has an
 * icon or an empty slot was asked for, or when the loading state targets it:
 * the loading icon then replaces the icon.
 */
function resolveIconSlot(icon: ResolvedIcon, isLoadingSlot: boolean): IconSlot {
  if (isLoadingSlot) {
    return { hasSlot: true, content: <LoadingIcon />, key: 'loading' };
  }

  return {
    hasSlot: icon.hasSlot,
    content: icon.content,
    key: getIconKey(icon.content),
  };
}

/**
 * Which HotKeys flavour the shortcut hint wears. `inherit` paints the hint's
 * glyphs and rim from `currentcolor`, so it tracks whatever the row labels
 * itself with; `primary` pins the hint to `#white`; `default` is a neutral
 * `#dark.65` chip built for a page-colored row.
 *
 * The whole `current` theme wants `inherit`: every flavour there derives its
 * label from the inherited color, and a fixed hint cannot follow that. The
 * neutral `#dark.65`-on-`#dark.04` chip all but vanishes on a dark overlay,
 * which is exactly where this theme is meant to be used.
 *
 * `current.primary` is included despite painting its label with
 * `-webkit-text-fill-color` rather than `color`. The hint renders inside the
 * `Suffix` slot, and `CURRENT_PRIMARY_STYLES` recolors that slot to the label
 * color — so `currentcolor` there is the LABEL, not the fill. An earlier
 * version of this comment claimed the opposite and sent it to `primary`, which
 * put a `#white` hint on a light fill (measured cr 2.17 on a `#note` container
 * in dark mode).
 */
function getHotkeysType(theme: string, type: string): CubeHotKeysProps['type'] {
  if (theme === 'current') return 'inherit';

  return type === 'primary' ? 'primary' : 'default';
}

/** Registers `hotkeys` as a global shortcut that clicks the item. */
function useHotkeyClick<T extends HTMLElement>(
  hotkeys: string | undefined,
  isDisabled: boolean,
  ref: ForwardedRef<T>,
) {
  useHotkeys(
    typeof hotkeys === 'string' ? hotkeys.toLowerCase() : '',
    () => {
      if (!hotkeys) return;
      if (isDisabled) return;
      // Simulate a click on the element so all existing handlers run
      if (ref && typeof ref === 'object' && ref.current) {
        (ref.current as HTMLElement).click();
      }
    },
    {
      enableOnContentEditable: true,
      enabled: !!hotkeys,
      preventDefault: true,
      enableOnFormTags: true,
    },
    [hotkeys, isDisabled],
  );
}

/**
 * Highlights matches of `highlight` in a plain-string label or description.
 * Any other content is returned as is.
 */
function highlightContent(
  content: ReactNode,
  highlight: string | undefined,
  caseSensitive: boolean,
  highlightStyles: Styles | undefined,
): ReactNode {
  return typeof content === 'string' && highlight
    ? highlightText(content, highlight, caseSensitive, highlightStyles)
    : content;
}

export interface ItemWithNativeLinksProps extends CubeItemProps {
  nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>;
  nativeMenuItemProps?: AnchorHTMLAttributes<HTMLAnchorElement> & {
    'data-menu-native-primary'?: string;
    'data-key'?: string;
    'data-collection'?: string;
  };
  nativeRowRef?: (element: HTMLAnchorElement | null) => void;
  nativeLabelReferenceId?: string;
  onInlineFocus?: HTMLAttributes<HTMLDivElement>['onFocus'];
  onNativeLinkElement?: (element: HTMLAnchorElement | null) => void;
  onNativeElement?: (element: HTMLElement | null) => void;
}

// Native defaults stay beneath the owning Item's slot styles and their resets.
const NativeItemLink = tasty({
  as: 'a',
  styles: {
    display: 'block',
    color: 'inherit',
    textDecoration: 'none',
    outline: 0,
    zIndex: {
      '': 'auto',
      'row-native-cell': 1,
    },
  },
});

const NATIVE_ROW_TARGET_STYLES: Styles = {
  position: 'absolute',
  inset: '($native-row-inset, 0)',
  width: '($native-row-width, auto)',
  height: '($native-row-height, auto)',
  clipPath: '($native-row-clip, none)',
  zIndex: 0,
};

// A zero-specificity default restores controls inside pointer-transparent
// slots. Consumer styles win even when their class was injected earlier.
const NATIVE_ROW_CONTROL_SELECTOR =
  ':where([data-menu-native-row]) :where([data-element=Prefix],[data-element=Suffix],[data-element=Actions]) :where(a[href],button,input,select,textarea,label[for],label:has(button,input,select,textarea),[tabindex],[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],[role="button"],[role="checkbox"],[role="switch"],[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[role="radio"],[role="textbox"],[role="combobox"],[role="slider"],[role="spinbutton"],[role="link"])';
const NATIVE_ROW_CONTROL_STYLES: Styles = { pointerEvents: 'auto' };

const HOTKEYS_STYLES: Styles = { padding: '1x left', opacity: 1 };
const DISABLED_HOTKEYS_STYLES: Styles = { padding: '1x left', opacity: 0.5 };

const Item = <T extends HTMLElement = HTMLDivElement>(
  props: ItemWithNativeLinksProps,
  ref: ForwardedRef<T>,
) => {
  let {
    children,
    size = 'medium',
    type = 'item',
    theme = 'default',
    mods,
    icon: iconProp,
    rightIcon: rightIconProp,
    prefix,
    suffix,
    description,
    descriptionPlacement,
    wrapDescription,
    labelProps,
    descriptionProps,
    keyboardShortcutProps,
    styles,
    htmlType,
    isSelected,
    hotkeys,
    tooltip = true,
    isDisabled,
    // `useAction` (through `ItemButton`) hands the native attribute down as
    // well. Fold it into the disabled state so this component stays the only
    // place deciding how that state reaches the DOM.
    disabled: nativeDisabledProp,
    style,
    loadingSlot = 'auto',
    isLoading = false,
    actions,
    actionsPlacement = 'end',
    actionsBelowState,
    pinnedActions,
    autoHideActions = false,
    hiddenActionsSpace,
    preserveActionsSpace = false,
    suffixPlacement = 'end',
    disableActionsFocus = false,
    shape,
    defaultTooltipPlacement = 'top',
    keepFocusWhenDisabled = false,
    level = 3,
    highlight,
    highlightCaseSensitive = false,
    highlightStyles,
    insideWrapper = false,
    showActions = false,
    skipActionsWidthTransition = false,
    hiddenContent,
    // Destructured so it reaches the label, not the element's DOM attributes.
    labelRef: labelRefProp,
    nativeLinkProps,
    nativeMenuItemProps,
    nativeRowRef,
    nativeLabelReferenceId,
    onInlineFocus,
    onNativeLinkElement,
    onNativeElement,
    tokens,
    ...rest
  } = props;

  useGlobalStyles(
    NATIVE_ROW_CONTROL_SELECTOR,
    nativeMenuItemProps ? NATIVE_ROW_CONTROL_STYLES : undefined,
  );

  // Determine if Label will be rendered
  const hasLabel = !!(children || labelProps);

  // Set default descriptionPlacement based on type
  // For card/header types, use 'block' only when Label is rendered
  const finalDescriptionPlacement =
    descriptionPlacement ??
    ((type === 'card' || type === 'header') && hasLabel ? 'block' : 'inline');

  // Set default shape based on type
  const finalShape = shape ?? (type === 'card' ? 'card' : 'button');

  const isDisabledProp = isDisabled ?? (nativeDisabledProp || undefined);

  // Loading state makes the component disabled
  const finalIsDisabled =
    isDisabledProp === true || (isLoading && isDisabledProp !== false);

  useItemPropWarnings({
    type,
    theme,
    icon: iconProp,
    rightIcon: rightIconProp,
    isLoading,
  });

  // Determine if we should show a checkmark instead of icon
  const hasCheckmark = iconProp === 'checkmark';

  const { sizeMod, sizeToken } = resolveItemSize(size);
  // Built outside `renderItemElement`: read inside that closure, `sizeToken`
  // kept React Compiler from memoizing the mods, slots and hotkeys before it.
  const finalTokens = { ...tokens, ...(sizeToken ? { $size: sizeToken } : {}) };

  // Base mods for icon resolution (without icon-dependent mods)
  const baseMods: ItemMods = {
    disabled: finalIsDisabled,
    selected: isSelected === true,
    loading: isLoading,
    ...(sizeMod !== undefined && { size: sizeMod }),
    type,
    theme,
    shape: finalShape,
    ...mods,
  };

  // Resolve dynamic icon props (skip resolution for 'checkmark' special value)
  const resolvedIcon = hasCheckmark
    ? { content: null, hasSlot: true }
    : resolveIcon(iconProp as DynamicIcon<ItemMods>, baseMods);

  const resolvedRightIcon = resolveIcon(rightIconProp, baseMods);

  // Determine which slot to use for loading
  const loadingTarget = resolveLoadingSlot(
    loadingSlot,
    isLoading,
    resolvedIcon,
    resolvedRightIcon,
  );

  // Apply loading state to appropriate slots. The checkmark keeps the icon
  // slot even when the loading state targets it. An `indeterminate` item (a
  // menu's `isIndeterminate`) draws a dash there instead of the tick.
  const iconSlot: IconSlot = hasCheckmark
    ? {
        hasSlot: true,
        content: baseMods.indeterminate ? <MinusIcon /> : <CheckIcon />,
        key: 'checkmark',
      }
    : resolveIconSlot(resolvedIcon, loadingTarget === 'icon');
  const rightIconSlot = resolveIconSlot(
    resolvedRightIcon,
    loadingTarget === 'rightIcon',
  );

  const showDescription =
    !!description ||
    Object.keys(descriptionProps ?? {}).some((key) => key !== 'id');

  const finalPrefix = loadingTarget === 'prefix' ? <LoadingIcon /> : prefix;

  // Build final suffix: loading icon, custom suffix, or HotKeys hint
  const finalSuffix =
    loadingTarget === 'suffix' ? (
      <LoadingIcon />
    ) : (
      (suffix ??
      (hotkeys ? (
        <HotKeys
          {...(keyboardShortcutProps as any)}
          type={getHotkeysType(theme, type)}
          styles={finalIsDisabled ? DISABLED_HOTKEYS_STYLES : HOTKEYS_STYLES}
        >
          {hotkeys}
        </HotKeys>
      ) : undefined))
    );

  // Register global hotkey if provided
  useHotkeyClick(hotkeys, finalIsDisabled, ref);

  // The run moves below only from the grid: a wrapper's run is a sibling of
  // the item, and auto-hidden actions would leave an empty row behind.
  const canMoveActions = !insideWrapper && !autoHideActions;
  // `true` moves the actions on `@mobile`. An item that never moves them keeps
  // the very styles it had, so its CSS is unchanged.
  const actionsBelowCondition = canMoveActions
    ? actionsBelowState === true
      ? '@mobile'
      : actionsBelowState || undefined
    : undefined;
  const finalStyles = actionsBelowCondition
    ? {
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the public `actionsBelowState` condition, which the item's own maps read as `@actions-below`
        '@actions-below': `has-actions-content & (actions-below | (${actionsBelowCondition}))`,
        // oxlint-disable-next-line tasty/no-style-spread -- forwards the caller's public `styles` after the condition, so they still win
        ...styles,
      }
    : styles;

  // `preserveActionsSpace` is the deprecated spelling of `"preserve"`.
  const finalHiddenActionsSpace =
    hiddenActionsSpace ?? (preserveActionsSpace ? 'preserve' : 'collapse');

  const finalMods: ItemMods = {
    ...baseMods,
    'has-icon': iconSlot.hasSlot,
    'has-start-content': !!(iconSlot.hasSlot || finalPrefix),
    'has-end-content': !!(
      rightIconSlot.hasSlot ||
      finalSuffix ||
      actions ||
      pinnedActions
    ),
    'has-right-icon': rightIconSlot.hasSlot,
    'has-label': hasLabel,
    'has-prefix': !!finalPrefix,
    'has-suffix': !!finalSuffix,
    'has-description': showDescription,
    'wrap-description':
      showDescription &&
      (wrapDescription ?? (type === 'card' || type === 'header')),
    'has-actions': !!actions,
    'has-actions-content': !!(actions && actions !== true),
    'has-pinned-actions': !!pinnedActions,
    'actions-below': canMoveActions && actionsPlacement === 'below',
    'menu-native-row': !!nativeMenuItemProps,
    'auto-hide-actions': autoHideActions === true,
    'preserve-actions-space': finalHiddenActionsSpace === 'preserve',
    // Only on the in-grid path: a wrapper's actions are a sibling run at the
    // row's end, which cannot move into the suffix's cell.
    'actions-replace-suffix':
      autoHideActions === true &&
      finalHiddenActionsSpace === 'suffix' &&
      !!finalSuffix &&
      !!(actions && actions !== true) &&
      !insideWrapper,
    'suffix-placement': finalSuffix ? suffixPlacement : undefined,
    'inside-wrapper': insideWrapper,
    'actions-shown': showActions && insideWrapper,
    'skip-actions-width-transition':
      skipActionsWidthTransition && insideWrapper,
    checkmark: hasCheckmark,
    description: showDescription ? finalDescriptionPlacement : 'none',
  };
  const nativeCellMods = {
    'row-native-cell': finalMods['menu-native-row'],
  };

  const {
    labelProps: finalLabelProps,
    labelRef,
    descriptionRef,
    renderWithTooltip,
    isTooltipActive,
    isAutoTooltipEnabled,
  } = useAutoTooltip({
    tooltip,
    children,
    // The description truncates exactly like the label, so it is measured with
    // it and shown in the same tooltip. Raw, not highlighted: the tooltip shows
    // plain text.
    description,
    labelProps,
    labelRef: labelRefProp,
    // The hook owns the description's ref, so one passed in `descriptionProps`
    // is handed to it rather than lost under the spread below.
    descriptionRef: (descriptionProps as { ref?: Ref<HTMLElement> } | undefined)
      ?.ref,
    isControlDisabled: finalIsDisabled,
  });

  // A disabled item still has to be able to show its tooltip — that is usually
  // where the reason for being unavailable is written. The native `disabled`
  // attribute would make the browser drop the hover that opens it, so when a
  // tooltip is present the item is marked `aria-disabled` and kept inert
  // instead. Only the caller's tooltip counts, as in `Button`: the automatic
  // one turns on with the layout, and would make the item a Tab stop only
  // while its label is cut off.
  const hasOwnTooltip = isTooltipActive && !isAutoTooltipEnabled;
  const { isNativelyDisabled, inertProps } = getDisabledElementProps({
    isDisabled: finalIsDisabled,
    keepEvents: hasOwnTooltip || keepFocusWhenDisabled,
    as: (rest as { as?: string }).as,
  });

  // Process children and description with highlight if applicable
  const processedChildren = highlightContent(
    children,
    highlight,
    highlightCaseSensitive,
    highlightStyles,
  );
  const processedDescription = highlightContent(
    description,
    highlight,
    highlightCaseSensitive,
    highlightStyles,
  );

  // Render function that creates the item element
  const renderItemElement = (
    tooltipTriggerProps?: HTMLAttributes<HTMLElement>,
    tooltipRef?: RefObject<HTMLElement>,
  ) => {
    const { pointerProps: elementTooltipProps, focusProps: tooltipFocusProps } =
      typeof hiddenContent === 'function' || nativeMenuItemProps
        ? splitTooltipTriggerProps(tooltipTriggerProps)
        : { pointerProps: tooltipTriggerProps, focusProps: undefined };

    // Use callback ref to merge multiple refs without calling hooks
    const handleRef = (element: HTMLElement | null) => {
      onNativeElement?.(element);
      // Set the component's forwarded ref
      if (typeof ref === 'function') {
        ref(element as T | null);
      } else if (ref) {
        (ref as any).current = element;
      }
      // Set the tooltip ref if provided
      if (tooltipRef) {
        (tooltipRef as any).current = element;
      }
    };

    return (
      <ItemElement
        ref={handleRef}
        // Shared with `ItemButton`, which repeats this lookup on the wrapper that
        // carries the row color to actions rendered outside the row.
        variant={
          theme && type
            ? type === 'card' && theme === 'default' && mods?.['item-card']
              ? 'default.item-card'
              : resolveItemVariant(theme, type)
            : undefined
        }
        disabled={isNativelyDisabled}
        aria-disabled={finalIsDisabled}
        // A row that reports `aria-pressed` is a toggle button, where
        // `aria-selected` is not a valid state and screen readers ignore it.
        // Nor is it on a `<label>`, such as a button or tabs `Radio`, whose
        // native input already carries the checked state.
        aria-selected={
          rest['aria-pressed'] != null || rest.as === 'label'
            ? undefined
            : isSelected
        }
        mods={finalMods}
        styles={finalStyles}
        tokens={finalTokens}
        type={htmlType as any}
        {...mergeProps(
          mergeTooltipFocusProps(
            // Natively disabled too: the attribute does not stop the React Aria
            // press a caller such as `Select` attaches (`omitActivationEventProps`).
            finalIsDisabled ? omitActivationEventProps(rest) : rest,
            elementTooltipProps,
          ),
          inertProps,
        )}
        {...(nativeMenuItemProps
          ? { 'aria-disabled': undefined, 'aria-selected': undefined }
          : null)}
        // oxlint-disable-next-line tasty/no-style-prop -- forwards the consumer's public `style` prop
        style={style}
      >
        {nativeMenuItemProps ? (
          <NativeItemLink
            {...mergeTooltipFocusProps(
              mergeProps(nativeLinkProps, nativeMenuItemProps),
              tooltipFocusProps,
            )}
            ref={nativeRowRef}
            styles={NATIVE_ROW_TARGET_STYLES}
            // Block gaps space visible slots, not this out-of-flow target.
            // oxlint-disable-next-line tasty/no-style-prop -- the block parent's `gap` margin (`> *:not(:last-child)`) outranks any style of this element's own
            style={{ margin: 0 }}
            aria-hidden={nativeMenuItemProps['aria-hidden']}
            data-menu-native-link=""
            data-menu-native-hit-area=""
          />
        ) : null}
        {typeof hiddenContent === 'function'
          ? hiddenContent(tooltipFocusProps ?? {}, isTooltipActive)
          : hiddenContent}
        {iconSlot.hasSlot &&
          (nativeLinkProps ? (
            <NativeItemLink
              mods={nativeCellMods}
              data-element="Icon"
              {...nativeLinkProps}
              aria-hidden={true}
              data-menu-native-link=""
            >
              <IconSwitch noWrapper contentKey={iconSlot.key}>
                {iconSlot.content}
              </IconSwitch>
            </NativeItemLink>
          ) : (
            <div data-element="Icon">
              <IconSwitch noWrapper contentKey={iconSlot.key}>
                {iconSlot.content}
              </IconSwitch>
            </div>
          ))}
        {finalPrefix && (
          <div
            data-element="Prefix"
            {...(nativeMenuItemProps ? ACTIONS_EVENT_HANDLERS : null)}
          >
            {finalPrefix}
          </div>
        )}
        {children || labelProps
          ? (() => {
              const LabelTag =
                type === 'header' || type === 'card'
                  ? (`h${level}` as const)
                  : 'div';
              if (nativeLinkProps && LabelTag !== 'div') {
                // Preserve the heading's semantics, typography and label ref.
                return (
                  <LabelTag
                    data-element="Label"
                    {...finalLabelProps}
                    id={nativeLabelReferenceId ?? finalLabelProps.id}
                    aria-labelledby={
                      finalLabelProps['aria-labelledby'] ??
                      (nativeMenuItemProps &&
                      finalLabelProps['aria-label'] == null
                        ? `${nativeLabelReferenceId}-content`
                        : undefined)
                    }
                    ref={(element: HTMLElement | null) => {
                      labelRef(element);
                    }}
                  >
                    <NativeItemLink
                      mods={nativeCellMods}
                      {...nativeLinkProps}
                      id={
                        nativeMenuItemProps
                          ? `${nativeLabelReferenceId}-content`
                          : undefined
                      }
                      aria-hidden={nativeMenuItemProps ? true : undefined}
                      display="inline"
                      data-menu-native-link=""
                    >
                      {processedChildren}
                    </NativeItemLink>
                  </LabelTag>
                );
              }
              if (nativeLinkProps) {
                return (
                  <NativeItemLink
                    mods={nativeCellMods}
                    data-element="Label"
                    {...nativeLinkProps}
                    {...finalLabelProps}
                    id={nativeLabelReferenceId ?? finalLabelProps.id}
                    data-menu-native-link=""
                    ref={(element: HTMLAnchorElement | null) => {
                      labelRef(element);
                    }}
                  >
                    {processedChildren}
                  </NativeItemLink>
                );
              }
              return (
                <LabelTag
                  data-element="Label"
                  {...finalLabelProps}
                  ref={labelRef}
                >
                  {processedChildren}
                </LabelTag>
              );
            })()
          : null}
        {showDescription ? (
          nativeLinkProps ? (
            <NativeItemLink
              mods={nativeCellMods}
              data-element="Description"
              {...nativeLinkProps}
              {...descriptionProps}
              data-menu-native-link=""
              ref={(element: HTMLAnchorElement | null) => {
                descriptionRef(element);
              }}
            >
              {processedDescription}
            </NativeItemLink>
          ) : (
            <div
              data-element="Description"
              {...descriptionProps}
              ref={descriptionRef}
            >
              {processedDescription}
            </div>
          )
        ) : null}
        {finalSuffix && (
          <div
            data-element="Suffix"
            {...(nativeMenuItemProps ? ACTIONS_EVENT_HANDLERS : null)}
          >
            {finalSuffix}
          </div>
        )}
        {rightIconSlot.hasSlot && (
          <div data-element="RightIcon">
            <IconSwitch noWrapper contentKey={rightIconSlot.key}>
              {rightIconSlot.content}
            </IconSwitch>
          </div>
        )}
        {actions && (
          <div
            data-element="Actions"
            onFocus={onInlineFocus}
            // The handlers keep a press on an action from also pressing the
            // row. The `true` placeholder has no actions to protect: it only
            // reserves the sibling run's width, under that run's caret, so
            // stopping presses there kept the caret from opening the trigger.
            {...(actions !== true ? ACTIONS_EVENT_HANDLERS : null)}
          >
            {actions !== true ? (
              <ItemActionProvider
                type={type}
                theme={theme}
                disableActionsFocus={disableActionsFocus}
                menuItemAction={!!nativeMenuItemProps}
                isDisabled={finalIsDisabled}
              >
                {actions}
              </ItemActionProvider>
            ) : null}
          </div>
        )}
        {pinnedActions ? (
          <div data-element="PinnedActions" {...ACTIONS_EVENT_HANDLERS}>
            <ItemActionProvider
              type={type}
              theme={theme}
              disableActionsFocus={disableActionsFocus}
              isDisabled={finalIsDisabled}
            >
              {pinnedActions}
            </ItemActionProvider>
          </div>
        ) : null}
      </ItemElement>
    );
  };

  return renderWithTooltip(
    renderItemElement,
    defaultTooltipPlacement,
    defaultTooltipPlacement === 'right',
  );
};

const _Item = Object.assign(forwardRef<HTMLElement, CubeItemProps>(Item), {
  Action: ItemAction,
  Badge: ItemBadge,
  CloseAction: ItemCloseAction,
});

/** @private Preserves Item layout around native menu targets. */
export const ItemWithNativeSlots = _Item as typeof _Item &
  ForwardRefExoticComponent<
    PropsWithoutRef<ItemWithNativeLinksProps> & RefAttributes<HTMLElement>
  >;

export { _Item as Item };

/**
 * @deprecated Use `Item` instead. This export will be removed in a future version.
 */
export { _Item as ItemBase };
export type { CubeItemProps as CubeItemBaseProps };
