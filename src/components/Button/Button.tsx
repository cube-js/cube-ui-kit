import { FocusableRef, PressEvent } from '@react-types/shared';
import {
  CONTAINER_STYLES,
  mergeStyles,
  Mods,
  Styles,
  tasty,
  TEXT_STYLES,
} from '@tenphi/tasty';
import {
  Children,
  forwardRef,
  HTMLAttributes,
  isValidElement,
  ReactNode,
  RefObject,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Placement } from 'react-aria';

import { useAction } from '../../hooks/use-action';
import { useAutoTooltip } from '../../hooks/use-auto-tooltip';
import { useEvent } from '../../hooks/use-event';
import { useIsFirstRender } from '../../hooks/use-is-first-render';
import { useDismissParentPopover } from '../../hooks/use-popover-sync';
import { useWarn } from '../../hooks/use-warn';
import { LoadingIcon } from '../../icons/LoadingIcon';
import {
  CURRENT_CLEAR_STYLES,
  CURRENT_LINK_STYLES,
  CURRENT_OUTLINE_2_STYLES,
  CURRENT_OUTLINE_STYLES,
  CURRENT_PRIMARY_STYLES,
  DANGER_CLEAR_STYLES,
  DANGER_LINK_STYLES,
  DANGER_OUTLINE_2_STYLES,
  DANGER_OUTLINE_STYLES,
  DANGER_PRIMARY_STYLES,
  DEFAULT_CLEAR_STYLES,
  DEFAULT_LINK_STYLES,
  DEFAULT_OUTLINE_2_STYLES,
  DEFAULT_OUTLINE_STYLES,
  DEFAULT_PRIMARY_STYLES,
  NOTE_CLEAR_STYLES,
  NOTE_LINK_STYLES,
  NOTE_OUTLINE_2_STYLES,
  NOTE_OUTLINE_STYLES,
  NOTE_PRIMARY_STYLES,
  SPECIAL_CLEAR_STYLES,
  SPECIAL_LINK_STYLES,
  SPECIAL_OUTLINE_STYLES,
  SPECIAL_PRIMARY_STYLES,
  SUCCESS_CLEAR_STYLES,
  SUCCESS_LINK_STYLES,
  SUCCESS_OUTLINE_2_STYLES,
  SUCCESS_OUTLINE_STYLES,
  SUCCESS_PRIMARY_STYLES,
  WARNING_CLEAR_STYLES,
  WARNING_LINK_STYLES,
  WARNING_OUTLINE_2_STYLES,
  WARNING_OUTLINE_STYLES,
  WARNING_PRIMARY_STYLES,
} from '../../themes/item-themes';
import { getDisabledElementProps } from '../../utils/disabled-props';
import { mergeProps } from '../../utils/merge-props';
import { DynamicIcon, resolveIcon } from '../../utils/resolve-icon';
import { extractStyles } from '../../utils/styles';
import { CubeActionProps } from '../Action/Action';
import { useButtonSplitContext } from '../ButtonSplit/ButtonSplitContext';
import { DisplayTransition } from '../DisplayTransition/DisplayTransition';
import { IconSwitch } from '../IconSwitch/IconSwitch';
import { mergeTooltipFocusProps } from '../Tooltip/split-trigger-props';
import { CubeTooltipProviderProps } from '../Tooltip/TooltipProvider';

import { AutoCollapseObserver } from './AutoCollapseObserver';

const BUTTON_SIZE_VALUES = [
  'xsmall',
  'small',
  'medium',
  'large',
  'xlarge',
  'inline',
] as const;

/** Known modifiers for Button component */
export type ButtonMods = Mods<{
  pressed?: boolean;
  loading?: boolean;
  selected?: boolean;
  'has-icons'?: boolean;
  'has-icon'?: boolean;
  'has-right-icon'?: boolean;
  'single-icon'?: boolean;
  'text-only'?: boolean;
  'raw-children'?: boolean;
  /**
   * Collapsed by `isCollapsed` or `autoCollapse`; `collapseState` collapses
   * through CSS instead.
   */
  collapsed?: boolean;
  /** What a collapsing button collapses to: its icon, or its `shortLabel`. */
  collapse?: 'icon' | 'label';
}>;

export interface CubeButtonProps extends CubeActionProps {
  icon?: DynamicIcon<ButtonMods>;
  rightIcon?: DynamicIcon<ButtonMods>;
  isLoading?: boolean;
  isSelected?: boolean;
  type?:
    | 'primary'
    | 'danger'
    | 'link'
    | 'clear'
    | 'outline'
    | 'outline-2'
    | (string & {});
  theme?:
    | 'default'
    | 'danger'
    | 'success'
    | 'warning'
    | 'note'
    | 'special'
    | 'current'
    | (string & {});
  size?:
    | 'xsmall'
    | 'small'
    | 'medium'
    | 'large'
    | 'xlarge'
    | 'inline'
    | number
    | (string & {});
  /**
   * Corner shape, named as on `Item`:
   * - `button` - The button radius (`1r`, default)
   * - `card` - The card radius (`1cr`), for a button laid out as a card
   * - `sharp` - Square corners, for a button that fills a row or cell edge to edge
   * - `pill` - Fully rounded ends (`round`); a single-icon button becomes a circle
   *
   * A `link` button and the joined edges inside a `Button.Split` keep their own radius.
   */
  shape?: 'button' | 'card' | 'sharp' | 'pill';
  /**
   * When the button collapses, so it fits a narrow window or container:
   * - `true` - On `@mobile`, a viewport narrower than 920px
   * - a string - Any state or condition, such as `'@compact'`,
   *   `'@(page, w < 864px)'` or `'@media(w < 600px)'`. A container condition
   *   needs that container around the button.
   *
   * Collapsed, a button with an icon shows only the icon: its label stays its
   * accessible name and shows as its tooltip. A `shortLabel` replaces the label
   * instead. The button collapses when any of `collapseState`, `isCollapsed`
   * and `autoCollapse` says so.
   */
  collapseState?: boolean | string;
  /**
   * Collapses the button from JavaScript, as `collapseState` does from CSS.
   */
  isCollapsed?: boolean;
  /**
   * Collapses the button when the row it sits in, its parent element, can't
   * fit every child at full width, and expands it when the row can. It
   * follows the real width of the labels, so it holds in every locale. The
   * row's width has to come from its own container: a row as wide as its
   * content always fits.
   */
  autoCollapse?: boolean;
  /**
   * The label shown while the button is collapsed, beside its icon if it has
   * one. Without it, a collapsed button shows only its icon.
   */
  shortLabel?: ReactNode;
  /**
   * Tooltip content and configuration:
   * - string: simple tooltip text
   * - true: auto tooltip on overflow (shows children as tooltip when truncated)
   * - object: advanced configuration with optional auto property
   */
  tooltip?:
    | string
    | boolean
    | (Omit<CubeTooltipProviderProps, 'children'> & { auto?: boolean });
  /**
   * @private
   * Default tooltip placement for the button.
   * @default "top"
   */
  defaultTooltipPlacement?: Placement;
}

export type ButtonVariant =
  // The `current` theme mixes every color from the inherited `currentcolor`
  // instead of a brand ramp — see the CURRENT THEME section of `item-themes`.
  | 'current.primary'
  | 'current.outline'
  | 'current.outline-2'
  | 'current.clear'
  | 'current.link'
  | 'default.primary'
  | 'default.outline'
  | 'default.outline-2'
  | 'default.clear'
  | 'default.link'
  | 'danger.primary'
  | 'danger.outline'
  | 'danger.outline-2'
  | 'danger.clear'
  | 'danger.link'
  | 'success.primary'
  | 'success.outline'
  | 'success.outline-2'
  | 'success.clear'
  | 'success.link'
  | 'warning.primary'
  | 'warning.outline'
  | 'warning.outline-2'
  | 'warning.clear'
  | 'warning.link'
  | 'note.primary'
  | 'note.outline'
  | 'note.outline-2'
  | 'note.clear'
  | 'note.link'
  | 'special.primary'
  | 'special.outline'
  | 'special.clear'
  | 'special.link';

const STYLE_PROPS = [...CONTAINER_STYLES, ...TEXT_STYLES];

const DEFAULT_ICON_STYLES: Styles = {
  $: '>',
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  placeContent: 'center',
  placeSelf: 'stretch',
  // overflow: 'hidden',
  width: 'fixed ($size - 2bw)',
  height: 'fixed ($size - 2bw)',
  pointerEvents: 'none',
  transition: 'theme, width, height, translate',
};

export const DEFAULT_BUTTON_STYLES: Styles = {
  recipe: 'reset button',
  display: 'inline-grid',
  flow: 'column dense',
  gap: 0,
  placeItems: {
    '': 'stretch',
    'raw-children': 'center stretch',
  },
  placeContent: 'center',
  position: 'relative',
  preset: {
    '': 't3m',
    'size=xsmall': 't4',
    'size=xlarge': 't2m',
    'type=link': 'strong',
  },
  outlineOffset: '$outline-offset',
  padding: {
    '': 0,
    'raw-children & !has-icons':
      '$block-padding $inline-padding $block-padding $inline-padding',
    'type=link': '0',
  },
  // `collapseState` can make `@collapsed` a container query, which is unknown
  // outside its container. A `''` default is negated by the states above it and
  // would vanish with that query, so every map that reads `@collapsed` sets its
  // base value as a `_` floor instead.
  '@collapsed': 'collapsed',
  width: {
    _: 'min $size',
    'has-icon & has-right-icon': 'min ($size * 2 - 2bw)',
    'single-icon': 'fixed $size',
    'collapse=icon & @collapsed & !has-right-icon': 'fixed $size',
    'type=link': 'min 1ch',
  },
  height: {
    '': 'fixed $size',
    'type=link': 'initial',
  },
  whiteSpace: 'nowrap',
  // A button's label is not text to select, as on a native button: a
  // double-click beside it no longer highlights it, and copying a sentence
  // around it leaves the label out. A link keeps its words in that sentence.
  // The `-webkit-` twin is for Safari before 27.3 and iOS Safari.
  userSelect: {
    '': 'none',
    'type=link': false,
  },
  '-webkit-user-select': {
    '': 'none',
    'type=link': false,
  },
  radius: {
    '': true,
    'shape=card': '1cr',
    'shape=sharp': 0,
    'shape=pill': 'round',
    'type=link & !focused': 0,
    '@parent(button-split, >) & !:last-child': '1r left',
    '@parent(button-split, >) & !:first-child': '1r right',
    '@parent(button-split, >) & !:first-child & !:last-child': 0,
  },
  margin: {
    '': 0,
    // Outline halves overlap so their borders merge into one line. Primary halves
    // have no visible border, so a real gap divides them instead and shows
    // whatever is behind the split.
    '@parent(button-split, >) & !:first-child & (type=outline | type=outline-2)':
      '-1bw left',
    '@parent(button-split, >) & !:first-child & type=primary': '1bw left',
  },
  // A raised outline or primary button. In a split, the split casts one shadow
  // for both halves (`JOINED_SHADOW_STYLES`): one per half would break at the
  // seam.
  shadow: {
    '': false,
    'type=outline | type=outline-2': '$button-shadow',
    'type=primary': '$button-primary-shadow',
    '@parent(button-split, >)': false,
  },
  // oxlint-disable-next-line tasty/require-default-state -- outside a ButtonSplit the button sets no z-index, so the consumer's stacking applies
  zIndex: {
    '@parent(button-split, >) & :hover': 1,
    '@parent(button-split, >) & :focus-visible': 2,
  },
  transition: 'theme, grid-template, padding',
  verticalAlign: 'bottom',

  $size: {
    '': '$size-md',
    'size=xsmall': '$size-xs',
    'size=small': '$size-sm',
    'size=medium': '$size-md',
    'size=large': '$size-lg',
    'size=xlarge': '$size-xl',
    'size=inline': '(1lh + 2bw)',
  },
  '$inline-padding': {
    '': 'max($min-inline-padding, (($size - 1lh - 2bw) / 2 + $inline-compensation))',
  },
  '$block-padding': {
    '': '.5x',
    'size=xsmall | size=small': '.25x',
  },
  '$inline-compensation': '.5x',
  '$min-inline-padding': '(1x - 1bw)',
  '$left-padding': {
    '': '$inline-padding',
    'is-icon-shown': '0px',
  },
  '$right-padding': {
    '': '$inline-padding',
    'is-right-icon-shown': '0px',
  },

  // Icon sub-element (recommended format)
  Icon: mergeStyles(DEFAULT_ICON_STYLES, {
    width: {
      '': 'fixed 0px',
      'is-icon-shown': 'fixed ($size - 2bw)',
    },
    opacity: {
      '': 0,
      'is-icon-shown': 1,
    },
    translate: {
      '': '($size * 1 / 4) 0',
      'is-icon-shown': '0 0',
    },
  }),

  // RightIcon sub-element (recommended format)
  RightIcon: mergeStyles(DEFAULT_ICON_STYLES, {
    width: {
      '': 'fixed 0px',
      'is-right-icon-shown': 'fixed ($size - 2bw)',
    },
    opacity: {
      '': 0,
      'is-right-icon-shown': 1,
    },
    translate: {
      '': '($size * -1 / 4) 0',
      'is-right-icon-shown': '0 0',
    },
  }),

  // Label sub-element (recommended format)
  Label: {
    $: '>',
    display: 'block',
    placeSelf: 'center stretch',
    boxSizing: 'border-box',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    width: {
      _: '0 100%',
      // Out of sight but still the button's accessible name, and cut off, so
      // the automatic tooltip shows it.
      'collapse=icon & @collapsed': 'fixed 0px',
    },
    textAlign: 'center',
    transition: 'theme, padding',
    padding: {
      _: '$block-padding $right-padding $block-padding $left-padding',
      'type=link': '0',
      'collapse=icon & @collapsed': 0,
    },
  },

  // The label and its `shortLabel`, rendered inside `Label` only when a
  // `shortLabel` is given. The hidden one leaves the accessible name.
  FullLabel: {
    $: '> Label >',
    hide: { '': false, '@collapsed': true },
  },
  ShortLabel: {
    $: '> Label >',
    // oxlint-disable-next-line tasty/prefer-hide -- hidden by a floor that holds where `@collapsed` is unknown; `hide: false` emits no `display` to show it over that floor
    display: { _: 'none', '@collapsed': 'inline' },
  },
} as const;

const ButtonElement = tasty({
  qa: 'Button',
  styles: DEFAULT_BUTTON_STYLES,
  variants: {
    // Current theme — colors mixed from the inherited `currentcolor`
    'current.primary': CURRENT_PRIMARY_STYLES,
    'current.outline': CURRENT_OUTLINE_STYLES,
    'current.outline-2': CURRENT_OUTLINE_2_STYLES,
    'current.clear': CURRENT_CLEAR_STYLES,
    'current.link': CURRENT_LINK_STYLES,

    // Default theme
    'default.primary': DEFAULT_PRIMARY_STYLES,
    'default.outline': DEFAULT_OUTLINE_STYLES,
    'default.outline-2': DEFAULT_OUTLINE_2_STYLES,
    'default.clear': DEFAULT_CLEAR_STYLES,
    'default.link': DEFAULT_LINK_STYLES,

    // Danger theme
    'danger.primary': DANGER_PRIMARY_STYLES,
    'danger.outline': DANGER_OUTLINE_STYLES,
    'danger.outline-2': DANGER_OUTLINE_2_STYLES,
    'danger.clear': DANGER_CLEAR_STYLES,
    'danger.link': DANGER_LINK_STYLES,

    // Success theme
    'success.primary': SUCCESS_PRIMARY_STYLES,
    'success.outline': SUCCESS_OUTLINE_STYLES,
    'success.outline-2': SUCCESS_OUTLINE_2_STYLES,
    'success.clear': SUCCESS_CLEAR_STYLES,
    'success.link': SUCCESS_LINK_STYLES,

    // Warning theme
    'warning.primary': WARNING_PRIMARY_STYLES,
    'warning.outline': WARNING_OUTLINE_STYLES,
    'warning.outline-2': WARNING_OUTLINE_2_STYLES,
    'warning.clear': WARNING_CLEAR_STYLES,
    'warning.link': WARNING_LINK_STYLES,

    // Note theme
    'note.primary': NOTE_PRIMARY_STYLES,
    'note.outline': NOTE_OUTLINE_STYLES,
    'note.outline-2': NOTE_OUTLINE_2_STYLES,
    'note.clear': NOTE_CLEAR_STYLES,
    'note.link': NOTE_LINK_STYLES,

    // Special theme
    'special.primary': SPECIAL_PRIMARY_STYLES,
    'special.outline': SPECIAL_OUTLINE_STYLES,
    'special.clear': SPECIAL_CLEAR_STYLES,
    'special.link': SPECIAL_LINK_STYLES,
  },
});

export const Button = forwardRef(function Button(
  allProps: CubeButtonProps,
  ref: FocusableRef<HTMLElement>,
) {
  const splitContext = useButtonSplitContext();

  let {
    type,
    size: sizeProp,
    shape,
    label,
    children,
    theme = splitContext?.theme ?? 'default',
    icon: iconProp,
    rightIcon: rightIconProp,
    mods,
    download,
    tooltip = true,
    defaultTooltipPlacement = 'top',
    onPress: userOnPress,
    tokens,
    collapseState,
    isCollapsed,
    autoCollapse,
    shortLabel,
    ...props
  } = allProps;

  type = type ?? splitContext?.type;
  const size =
    sizeProp ?? splitContext?.size ?? (type === 'link' ? 'inline' : 'medium');

  const isExplicitlyDisabled = splitContext?.isDisabled || props.isDisabled;
  const isDisabled = isExplicitlyDisabled || props.isLoading;
  const isLoading = props.isLoading;
  const isSelected = props.isSelected;

  // Default: pressing a Button inside an open popover closes that popover.
  // Opt-outs (handled inline below):
  //   - `data-popover-trigger` (auto, applied by MenuTrigger/DialogTrigger
  //     type='popover' so triggers don't dismiss the popover they live in)
  //   - `data-popover-keep` on self or any ancestor (manual opt-out for
  //     toggles, custom inline editors, etc.)
  //   - `data-popover-keep-on-press` on self or any ancestor: the same opt-out
  //     for presses only. Unlike `data-popover-keep`, it does not stop a click
  //     in the subtree from closing a nested popover (a field's listbox).
  // Modals/trays don't subscribe at all, so this is a no-op there.
  const dismissParentPopover = useDismissParentPopover();
  const buttonElementRef = useRef<HTMLElement | null>(null);

  const wrappedOnPress = useEvent((e: PressEvent) => {
    userOnPress?.(e);
    const el = buttonElementRef.current;
    if (!el) return;
    if (el.hasAttribute('data-popover-trigger')) return;
    if (el.closest('[data-popover-keep], [data-popover-keep-on-press]')) {
      return;
    }
    dismissParentPopover(el);
  });

  const { actionProps, isPressed } = useAction(
    {
      ...allProps,
      isDisabled,
      onPress: wrappedOnPress,
      ...(label ? { label } : {}),
    },
    ref,
  );

  // `true` collapses on `@mobile`. A button that never collapses keeps the very
  // styles it had, so its CSS is unchanged.
  const collapseCondition =
    collapseState === true ? '@mobile' : collapseState || undefined;
  const ownStyles = extractStyles(props, STYLE_PROPS);
  const styles = collapseCondition
    ? // oxlint-disable-next-line tasty/no-runtime-styles-mutation, tasty/no-style-spread -- the call site names the condition, and the Button's own maps read it as `@collapsed`; a caller's `styles` still win
      { '@collapsed': `collapsed | (${collapseCondition})`, ...ownStyles }
    : ownStyles;
  const isDisabledElement = actionProps.isDisabled;

  delete actionProps.isDisabled;

  // Base mods for icon resolution (without icon-dependent mods)
  const baseMods = useMemo<ButtonMods>(
    () => ({
      pressed: isPressed && !isDisabled,
      loading: isLoading,
      selected: isSelected,
      ...mods,
    }),
    [isPressed, isDisabled, isLoading, isSelected, mods],
  );

  // Resolve dynamic icon props
  const resolvedIcon = useMemo(
    () => resolveIcon(iconProp, baseMods),
    [iconProp, baseMods],
  );
  const resolvedRightIcon = useMemo(
    () => resolveIcon(rightIconProp, baseMods),
    [rightIconProp, baseMods],
  );

  const hasLeftSlot = resolvedIcon.hasSlot;
  const hasRightSlot = resolvedRightIcon.hasSlot;

  const icon: ReactNode = resolvedIcon.content;
  const rightIcon: ReactNode = resolvedRightIcon.content;

  // Generate stable keys for icon transitions based on icon type
  const iconKey = isLoading
    ? 'loading'
    : isValidElement(icon)
      ? (icon.type as any)?.displayName || (icon.type as any)?.name || 'icon'
      : icon
        ? 'icon'
        : 'empty';

  const rightIconKey = isValidElement(rightIcon)
    ? (rightIcon.type as any)?.displayName ||
      (rightIcon.type as any)?.name ||
      'icon'
    : rightIcon
      ? 'icon'
      : 'empty';

  children = children || hasLeftSlot || hasRightSlot ? children : label;

  const specifiedLabel =
    label ?? props['aria-label'] ?? props['aria-labelledby'];

  // Warn about accessibility issues when button has no accessible label
  useWarn(!children && hasLeftSlot && !specifiedLabel, {
    key: ['button-icon-no-label', hasLeftSlot],
    args: [
      'accessibility issue:',
      'If you provide `icon` property for a Button and do not provide any children then you should specify the `aria-label` property to make sure the Button element stays accessible.',
    ],
  });

  useWarn(!children && !hasLeftSlot && !specifiedLabel, {
    key: ['button-no-content-no-label', hasLeftSlot],
    args: [
      'accessibility issue:',
      'If you provide no children for a Button then you should specify the `aria-label` property to make sure the Button element stays accessible.',
    ],
  });

  if (!children && !specifiedLabel) {
    label = 'Unnamed'; // fix to avoid warning in production
  }

  const hasLeftIcon = !!(hasLeftSlot || isLoading);
  const hasChildren = children != null;
  const singleIcon = !!(
    ((hasLeftIcon && !hasRightSlot) || (hasRightSlot && !hasLeftIcon)) &&
    !hasChildren
  );

  const hasIcons = hasLeftIcon || hasRightSlot;
  const rawChildren = !!(
    hasChildren &&
    typeof children !== 'string' &&
    !Children.toArray(children).some((child) => typeof child === 'string')
  );

  // What a collapsing button collapses to: its `shortLabel`, or else its icon.
  // Raw children have no `Label` to hide or swap.
  const isCollapsible =
    !!collapseCondition || isCollapsed != null || !!autoCollapse;
  // Set by `AutoCollapseObserver`, which only `autoCollapse` mounts.
  const [isAutoCollapsed, setIsAutoCollapsed] = useState(false);
  const isCollapsedByJs = !!isCollapsed || (!!autoCollapse && isAutoCollapsed);
  const collapse: ButtonMods['collapse'] =
    !isCollapsible || !hasChildren || rawChildren
      ? undefined
      : shortLabel != null
        ? 'label'
        : hasLeftSlot
          ? 'icon'
          : undefined;

  useWarn(isCollapsible && hasChildren && !collapse, {
    key: ['button-nothing-to-collapse', rawChildren],
    args: [
      'Button:',
      rawChildren
        ? '`collapseState`, `isCollapsed` and `autoCollapse` collapse only a text label; this button renders raw children.'
        : '`collapseState`, `isCollapsed` or `autoCollapse` has nothing to collapse. Give the button an `icon` to collapse to, or a `shortLabel`.',
    ],
  });

  const [isIconShown, setIsIconShown] = useState(hasLeftIcon);
  const [isRightIconShown, setIsRightIconShown] = useState(hasRightSlot);
  const isFirstRender = useIsFirstRender();

  const modifiers = useMemo<ButtonMods>(
    () => ({
      ...baseMods,
      'has-icons': hasIcons,
      'has-icon': hasLeftIcon,
      'is-icon-shown': isIconShown,
      'has-right-icon': hasRightSlot,
      'is-right-icon-shown': isRightIconShown,
      'single-icon': singleIcon,
      'text-only': !!(hasChildren && typeof children === 'string' && !hasIcons),
      'raw-children': rawChildren,
      'has-content': children != null,
      collapsed: isCollapsedByJs,
      collapse,
    }),
    [
      baseMods,
      children,
      hasLeftIcon,
      hasRightSlot,
      singleIcon,
      hasIcons,
      hasChildren,
      rawChildren,
      isIconShown,
      isRightIconShown,
      isCollapsedByJs,
      collapse,
    ],
  );

  const {
    labelProps: finalLabelProps,
    labelRef,
    renderWithTooltip,
    isTooltipActive,
    isAutoTooltipEnabled,
    isOverflowed,
  } = useAutoTooltip({
    tooltip,
    children,
    labelProps: undefined,
  });

  // A tooltip the caller wrote, as opposed to the automatic one that shows a
  // label cut off by the layout.
  const hasOwnTooltip = isTooltipActive && !isAutoTooltipEnabled;
  // Loading without being disabled: busy, but not unavailable.
  const isOnlyLoading = !!isLoading && !isExplicitlyDisabled;

  // A disabled button still has to be able to show its tooltip — that is
  // usually where the reason for being unavailable is written. The native
  // `disabled` attribute would make the browser drop the hover that opens it,
  // so when a tooltip is present the button is marked `aria-disabled` and kept
  // inert instead. Only the caller's tooltip counts: the automatic one turns
  // on with the layout, and would make the button a Tab stop only while its
  // label is cut off.
  //
  // A button that is only loading keeps the focus it has, so a keyboard press
  // that starts the work does not drop it to the page, but Tab skips it, as it
  // would a disabled one, unless the caller's tooltip is there to be read. One
  // that is also `isDisabled` stays natively disabled: `SubmitButton` sets both
  // while a submission runs, and the frozen legacy Form contract pins that
  // button as `disabled`.
  //
  // The attribute is skipped for links too, where it is not valid markup and
  // `aria-disabled` is the only thing announcing the state.
  //
  // `useAction` already gives a disabled button no activation handlers, a
  // `MenuTrigger`'s `onKeyDown` included.
  const { isNativelyDisabled, inertProps } = getDisabledElementProps({
    isDisabled: isDisabledElement,
    keepEvents: hasOwnTooltip || isOnlyLoading,
    as: typeof actionProps.as === 'string' ? actionProps.as : undefined,
  });

  // Render function that creates the button element
  const renderButtonElement = (
    tooltipTriggerProps?: HTMLAttributes<HTMLElement>,
    tooltipRef?: RefObject<HTMLElement>,
  ): ReactNode => {
    // Use callback ref to merge multiple refs without calling hooks
    const handleRef = (element: HTMLElement | null) => {
      // Set the component's forwarded ref from useAction
      const domRef = actionProps.ref as any;
      if (typeof domRef === 'function') {
        domRef(element);
      } else if (domRef) {
        domRef.current = element;
      }
      // Set the tooltip ref if provided
      if (tooltipRef) {
        (tooltipRef as any).current = element;
      }
      // Track the rendered DOM node so the dismiss wrapper around `onPress`
      // can read it synchronously without coupling to `useAction`'s ref shape.
      buttonElementRef.current = element;
    };

    // Determine if size is custom (number or unrecognized string)
    const isCustomSize =
      typeof size === 'number' ||
      (size != null &&
        !(BUTTON_SIZE_VALUES as readonly string[]).includes(size));
    const sizeTokenValue =
      typeof size === 'number' ? `${size}px` : isCustomSize ? size : undefined;

    // The `special` theme has no `outline-2` variant (it paints over
    // `#special-surface`, not `#surface-2`/`#surface-3`); fall back to
    // `outline` so the button still renders.
    const effectiveType =
      theme === 'special' && type === 'outline-2' ? 'outline' : type;

    // `isSelected` is a toggle state, so mirror it into `aria-pressed` — the
    // behaviour Button.docs.mdx has always described. An explicit
    // `aria-pressed` from the call site still wins.
    //
    // Skipped when the button renders as a link (`to`), where `aria-pressed` is
    // not a valid attribute, and when the call site sets its own `role` — a
    // button acting as a tab or an option needs `aria-selected`/`aria-current`
    // instead, and only the call site knows which.
    //
    // Applied *after* the spread: react-aria's `useButton` always returns an
    // `aria-pressed` key (undefined when the caller passed none), so anything
    // set before the spread is overwritten by it.
    const ariaPressed =
      allProps['aria-pressed'] ??
      (isSelected != null && actionProps.as !== 'a' && allProps.role == null
        ? isSelected
        : undefined);

    return (
      <ButtonElement
        download={download}
        aria-busy={isLoading || undefined}
        // The tooltip joins the button's own description rather than
        // replacing it while open.
        {...mergeProps(
          mergeTooltipFocusProps(actionProps, tooltipTriggerProps),
          inertProps,
        )}
        {...(isOnlyLoading && !hasOwnTooltip ? { tabIndex: -1 } : null)}
        aria-pressed={ariaPressed}
        ref={handleRef}
        mods={{ ...actionProps.mods, ...modifiers }}
        disabled={isNativelyDisabled}
        variant={`${theme}.${effectiveType ?? 'outline'}` as ButtonVariant}
        data-theme={theme}
        data-type={effectiveType ?? 'outline'}
        data-size={size}
        data-shape={shape === 'button' ? undefined : shape}
        data-popover-dismiss=""
        styles={styles}
        tokens={{
          ...tokens,
          ...(sizeTokenValue ? { $size: sizeTokenValue } : {}),
        }}
      >
        <DisplayTransition
          isShown={hasLeftIcon}
          animateOnMount={!isFirstRender}
          onToggle={setIsIconShown}
        >
          {({ ref }) => (
            <div ref={ref} data-element="Icon" aria-hidden="true">
              <IconSwitch noWrapper contentKey={iconKey}>
                {isLoading ? <LoadingIcon /> : icon}
              </IconSwitch>
            </div>
          )}
        </DisplayTransition>
        {hasChildren &&
          (rawChildren ? (
            children
          ) : (
            <div data-element="Label" {...finalLabelProps} ref={labelRef}>
              {collapse === 'label' ? (
                <>
                  <span data-element="FullLabel">{children}</span>
                  <span data-element="ShortLabel">{shortLabel}</span>
                </>
              ) : (
                children
              )}
            </div>
          ))}
        <DisplayTransition
          isShown={hasRightSlot}
          animateOnMount={!isFirstRender}
          onToggle={setIsRightIconShown}
        >
          {({ ref }) => (
            <div ref={ref} data-element="RightIcon" aria-hidden="true">
              <IconSwitch noWrapper contentKey={rightIconKey}>
                {rightIcon}
              </IconSwitch>
            </div>
          )}
        </DisplayTransition>
        {autoCollapse ? (
          <AutoCollapseObserver
            targetRef={buttonElementRef}
            contentKey={[
              typeof children === 'string' ? children : '',
              typeof shortLabel === 'string' ? shortLabel : '',
              size,
              collapse,
              hasLeftSlot,
              hasRightSlot,
              isLoading,
              isCollapsed,
              collapseCondition,
            ].join('|')}
            isLabelCut={isOverflowed}
            onChange={setIsAutoCollapsed}
          />
        ) : null}
      </ButtonElement>
    );
  };

  return renderWithTooltip(renderButtonElement, defaultTooltipPlacement);
});
