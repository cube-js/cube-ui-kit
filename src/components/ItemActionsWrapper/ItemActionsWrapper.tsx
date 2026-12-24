import { ClearPressResponder } from '@react-aria/interactions';
import { mergeStyles, Mods, Styles, tasty } from '@tenphi/tasty';
import {
  HTMLAttributes,
  ReactNode,
  Ref,
  RefObject,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useFocusWithin, useHover } from 'react-aria';
import { flushSync } from 'react-dom';

import { ItemActionProvider } from '../../providers/ItemActionContext';
import {
  ITEM_RESTING_COLOR_VARIANTS,
  resolveItemVariant,
  ROW_STATE_ALIASES,
} from '../../themes/item-themes';
import { DisplayTransition } from '../DisplayTransition/DisplayTransition';
import { CubeItemProps } from '../Item/Item';

/**
 * The sibling-actions layout shared by `ItemButton` and the field triggers
 * (`Select` / `Picker` / `FilterPicker`).
 *
 * A row's actions cannot live inside the row when the row is itself a button:
 * that nests a `<button>` in a `<button>`, and a press on an action activates
 * the row. So the run is rendered as a SIBLING, laid over the row's trailing
 * end, and the row reserves the space for it through `--actions-width` — which
 * this file measures — and `Item`'s own `actions` placeholder column.
 *
 * The run is pointer-transparent; only its children take presses. That is what
 * lets a picker put its non-interactive caret in the run and still have a click
 * on the caret reach the trigger underneath, and it stops the run's padding and
 * inter-action gaps from swallowing presses meant for the row.
 *
 * Being a sibling also puts the run OUTSIDE the row for anything that asks
 * "did this press land on my trigger?" — an overlay opened by the row would
 * read a press on its own actions as a press outside and dismiss itself,
 * swallowing that press on the way. The run therefore marks itself with
 * `data-trigger-action`, which `isOwnActionsPress` resolves back to the row it
 * belongs to. See `actions-run.ts`.
 */
const ItemActionsWrapperElement = tasty({
  // Actions default to the `current` type, which paints from the inherited
  // `currentcolor` — but they are rendered as a SIBLING of the row here, not
  // inside it, so without this they would inherit the page color instead of the
  // row's. Harmless on the default theme (the two match) and plainly wrong on
  // any other: a `special` row would hand its actions the page's dark text to
  // tint with, on a dark purple surface. The variant carries the row's resting
  // color down so `currentcolor` means the same thing it does inside an `Item`.
  variants: ITEM_RESTING_COLOR_VARIANTS,
  // `ROW_STATE_ALIASES`: the row is the wrapper's own child, so the wrapper can
  // read the one interaction the row expresses as a COLOR change rather than a
  // fill change. Without it the label darkened under the finger while the caret
  // and the actions laid over the same row — which paint from the color this
  // element hands down — stayed at their resting tint. The variants restate it,
  // because that is where the colors keyed on it live.
  styles: mergeStyles(ROW_STATE_ALIASES, {
    // The one layout the row does not want its actions centred in. A block
    // description stacks under the label and can make the row arbitrarily tall;
    // there the actions belong in the first line, beside the label, which is
    // what anchoring them to a `$size`-tall box at the top achieves. Every other
    // row — including one with an INLINE description — is a single band, and
    // centring is both what it wants and what survives a caller overriding the
    // height. Read off the row rather than plumbed through as a prop, because
    // `Item` is what decides the placement and it defaults by type.
    '@block-description': ':has(> [data-description="block"])',
    // Auto-hidden actions while they are hidden. Never on a device without
    // hover, which shows them at rest: nothing could reveal them there, since a
    // tap runs the row.
    '@actions-hidden': '!actions-shown & !@media(hover: none)',
    // Read by `$actions-width`: whether hidden actions keep their width.
    '$actions-at-rest': { '': 0, '@media(hover: none)': 1 },

    display: 'grid',
    position: 'relative',
    placeContent: 'stretch',
    placeItems: 'stretch',

    $size: {
      '': '$size-md',
      'size=xsmall': '$size-xs',
      'size=small': '$size-sm',
      'size=medium': '$size-md',
      'size=large': '$size-lg',
      'size=xlarge': '$size-xl',
    },

    Actions: {
      $: '>',
      position: 'absolute',
      // Both insets set, so the run's BOX spans the row and `placeItems: center`
      // puts the actions on its centre line. What sits in the box does not grow
      // with it — every child is a fixed `$action-size`, which is capped so a
      // large row does not get oversized buttons. Logical, so the run sits at
      // the row's inline end in right-to-left text too.
      blockInset: {
        '': '1bw',
        'type=card': '(1bw + .5x)',
        '@block-description': '1bw auto',
        'type=card & @block-description': '(1bw + .5x) auto',
      },
      inlineInset: {
        '': 'auto 1bw',
        'type=card': 'auto (1bw + .5x)',
      },
      display: 'flex',
      gap: '$item-gap',
      placeItems: 'center',
      placeContent: 'center end',

      // The run lies OVER the row. Left opaque, its padding and the gaps between
      // its actions eat presses that belong to the row behind it, and a
      // non-interactive control inside it (a picker's caret) could never reach
      // its own trigger. The run itself is therefore transparent to the pointer
      // and its children opt back in — see `ActionsChild` — so a child that
      // wants to stay transparent, like that caret, only has to say so.
      pointerEvents: 'none',

      padding: '0 $side-padding',
      // Only where the run is top-anchored: there the box has no bottom to
      // measure from, so `$size` is what gives it one. Everywhere else the two
      // insets decide the height, and this floor would force the box back to
      // `$size` and re-anchor it at the top.
      height: {
        '': 'min 0',
        '@block-description': 'min ($size - 2bw)',
      },
      opacity: {
        // The hidden and shown states stay outside `@media`, whose rules jsdom
        // skips, so a test there sees both.
        _: 0,
        '!actions-shown & @media(hover: none)': 1,
        'actions-shown': 1,
      },
      // The run slides in as it fades, but only where it was taking no space to
      // begin with. Where the space is reserved the run has a fixed place in the
      // layout, and sliding it would read as the actions drifting rather than
      // appearing.
      translate: {
        '': '0 0',
        '@actions-hidden & !preserve-actions-space': '.5x 0',
        '@actions-hidden & !preserve-actions-space & :dir(rtl)': '-.5x 0',
      },
      transition: 'theme, translate',

      // The actions' own floor: they must not inherit an inline item's.
      '$min-action-size': '(2x + 2bw)',
      // Size for the action buttons: 24px from a medium row up, WCAG 2.2's
      // minimum target size.
      '$action-size': 'min(max($min-action-size, ($size - 1x)), 3x)',
      // Side padding for the button
      '$side-padding': '(($size - $action-size - 2bw) / 2)',
    },

    // Whatever a caller put in the run: interactive again, so the transparency
    // above applies only to the space BETWEEN and AROUND the actions. `*`
    // because the run's content is the caller's — there is no element name to
    // key on. A child that is not interactive says so with
    // `data-pointer-transparent` (an `ItemBadge` with no tooltip), and a press
    // on it reaches the row behind it.
    ActionsChild: {
      $: '>Actions>*',
      pointerEvents: {
        '': 'none',
        // Apart from the shown state below, so that one stays outside `@media`:
        // jsdom skips those rules, and a shown action must take a click there.
        '!@own(pointer-transparent) & !actions-shown & @media(hover: none)':
          'auto',
        '!@own(pointer-transparent) & actions-shown': 'auto',
      },
    },

    // A non-interactive box in the run, the same size as an action so it lines
    // up with one. `$side-padding + $action-size / 2` collapses to
    // `($size - 2bw) / 2` — the centre of `Item`'s own `rightIcon` square — so a
    // caret moved out of that slot and into the run does not move on screen.
    ActionIcon: {
      $: '>Actions>',
      display: 'grid',
      placeItems: 'center',
      placeContent: 'center',
      flexShrink: 0,
      width: '$action-size',
      height: '$action-size',
      // The run's children are interactive by default; this one is not, and a
      // press on it belongs to the row underneath.
      pointerEvents: 'none',
      // `--icon-size` comes from the preset, and the run is outside the row that
      // sets one — so the box restates the ladder `Item` uses. The `m` weights a
      // non-`item` type picks carry the same icon size as their plain
      // counterparts, so weight is not a factor here.
      preset: {
        '': 't3',
        'size=xsmall': 't4',
        'size=xlarge': 't2',
      },
    },
  }),
});

/**
 * A non-interactive box inside an actions run — a dropdown caret, a loading
 * spinner. It occupies an action's footprint so the run stays evenly spaced,
 * and it lets presses through to the row behind it.
 */
export function ItemActionIcon(props: { children: ReactNode }) {
  return <div data-element="ActionIcon">{props.children}</div>;
}

/**
 * The width the row reserves for the run, or `null` while the run has no box.
 *
 * `isFirst` says the width is where the row STARTS rather than a change to it:
 * the first one since the run last had no box — on mount, or once a closed
 * container opens — or since it was last observed (an `<Activity>` hide, a run
 * swapped for another element). The ref carries that across measurements.
 */
function measureActionsWidth(
  el: HTMLElement,
  isUnmeasuredRef: RefObject<boolean>,
): { width: number; isFirst: boolean } | null {
  const width = el.offsetWidth;

  // Under a `display: none` ancestor — a closed panel or tray — the run reads 0
  // wide. That is not its width, and publishing it would only have to be undone
  // when the container opens. `offsetWidth` is checked first so a test setup
  // that mocks it still measures: jsdom has no client rects at all.
  if (!width && !el.getClientRects().length) {
    isUnmeasuredRef.current = true;

    return null;
  }

  const isFirst = isUnmeasuredRef.current;

  isUnmeasuredRef.current = false;

  // An empty run still has the container's side padding, which would reserve
  // space inside the row for nothing. Nothing rendered means nothing to
  // reserve.
  return { width: el.childElementCount ? width : 0, isFirst };
}

/**
 * Measures one run, and returns what publishing the new width takes, if
 * anything changed.
 */
type MeasureRun = () => (() => void) | undefined;

/**
 * One observer for every run on the page, so runs that resize together arrive
 * in one delivery. A closed panel full of rows that opens is then measured in
 * one layout and published in one commit, not a forced layout and a commit per
 * row. It exists only while something is observed, so a test that swaps the
 * global `ResizeObserver` between cases gets its own.
 */
let runObserver: ResizeObserver | null = null;
const measureRunByElement = new Map<Element, MeasureRun>();

function publishRunWidths(entries: ResizeObserverEntry[]) {
  // Every run is read before any is published: a publish writes to the DOM,
  // and the next read would have to lay the page out again.
  const publishes: (() => void)[] = [];

  for (const entry of entries) {
    const publish = measureRunByElement.get(entry.target)?.();

    if (publish) publishes.push(publish);
  }

  if (!publishes.length) return;

  // Synchronous, because observers run just before paint: a scheduled render
  // would paint one frame with the actions over the label. When that commit
  // resizes another observed element no deeper than the run (an auto-width tab
  // grows by its actions, or a run holding another row's run grows once the
  // inner one publishes), the browser delivers that one a frame late and
  // reports "ResizeObserver loop completed with undelivered notifications".
  // That is benign, and error trackers such as Sentry drop it by default. The
  // outer run of such a pair is corrected in this same commit, by its layout
  // effect, so the first frame still shows its final width.
  flushSync(() => {
    for (const publish of publishes) publish();
  });
}

/** Starts observing a run, and returns what stops it. */
function observeRun(el: HTMLElement, measure: MeasureRun) {
  runObserver ??= new ResizeObserver(publishRunWidths);
  measureRunByElement.set(el, measure);
  // `offsetWidth` is the border box, so the run's padding counts too.
  runObserver.observe(el, { box: 'border-box' });

  return () => {
    measureRunByElement.delete(el);

    if (measureRunByElement.size) {
      runObserver?.unobserve(el);
    } else {
      runObserver?.disconnect();
      runObserver = null;
    }
  };
}

export interface ItemActionsWrapperProps {
  /**
   * The row or trigger the actions are laid over. Receives the resolved
   * visibility so it can reserve space for the run while it is shown, and
   * whether the reserved width must jump rather than animate (`Item`'s
   * `skipActionsWidthTransition`).
   */
  children: (state: {
    showActions: boolean;
    skipActionsWidthTransition: boolean;
  }) => ReactNode;
  /**
   * The run's content. Rendering the wrapper with an empty run is supported —
   * it publishes a width of 0 and costs one entry in a shared size observer —
   * which is how a trigger keeps its markup stable across states that do and
   * do not have trailing controls.
   */
  actions?: ReactNode;
  type?: string;
  theme?: string;
  /** `Item`'s size token, or a pixel number. */
  size?: CubeItemProps['size'];
  isDisabled?: boolean;
  disableActionsFocus?: boolean;
  /**
   * Hide the actions until the row is hovered, focused, or holds a pressed
   * control. A device without hover shows them at rest.
   * @default false
   */
  autoHideActions?: boolean;
  /**
   * Keep the run's width reserved while it is hidden, so the row does not
   * change size as the actions come and go. Only meaningful with
   * `autoHideActions`.
   *
   * It also keeps the run MOUNTED rather than transitioning it in and out:
   * an unmounted run cannot be measured, so a row that starts hidden would
   * have nothing to reserve.
   * @default false
   */
  preserveActionsSpace?: boolean;
  /** Extra modifiers for the wrapper, merged after the ones it derives itself. */
  mods?: Mods;
  /** Styles for the wrapper element — the one that is the row's layout box. */
  styles?: Styles;
  /** Extra props spread on the run's container, e.g. event handlers. */
  actionsProps?: HTMLAttributes<HTMLDivElement>;
  /** The wrapper element: the row's layout box, around the row and its run. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Wraps a row in the sibling-actions layout and publishes `--actions-width` so
 * the row can reserve the space the run covers.
 */
export function ItemActionsWrapper(props: ItemActionsWrapperProps) {
  const {
    children,
    actions,
    type = 'item',
    theme = 'default',
    size = 'medium',
    isDisabled,
    disableActionsFocus,
    autoHideActions = false,
    preserveActionsSpace = false,
    mods,
    styles,
    actionsProps,
    ref,
  } = props;

  const actionsRef = useRef<HTMLDivElement>(null);
  const [actionsWidth, setActionsWidth] = useState(0);
  const [areActionsVisible, setAreActionsVisible] = useState(false);
  const [skipWidthTransition, setSkipWidthTransition] = useState(false);
  const isUnmeasuredRef = useRef(true);
  // `DisplayTransition` renders the run as a different element from the plain
  // branch, so this is what the observer below follows.
  const isTransitionedRun = autoHideActions && !preserveActionsSpace;

  useLayoutEffect(() => {
    const el = actionsRef.current;

    if (!el) return;

    const measured = measureActionsWidth(el, isUnmeasuredRef);

    if (measured && measured.width !== actionsWidth) {
      // A first width is where the row starts, not a change to it. The
      // `offsetWidth` read has already resolved the row at 0px, so publishing
      // with the transition on made every trigger grow by its caret as it
      // appeared — and a click in that window sized FilterPicker's popover from
      // a half-grown trigger. A run that changes later still slides.
      if (measured.isFirst) setSkipWidthTransition(true);
      setActionsWidth(measured.width);
    } else if (skipWidthTransition) {
      // This pass's read resolved the row at its final width with the
      // transition off, so turning it back on animates nothing.
      setSkipWidthTransition(false);
    }
  }, [actions, areActionsVisible, actionsWidth, skipWidthTransition]);

  // The effect above measures when the wrapper renders. A run can change size
  // without that: most often a row mounted inside a closed panel, whose run had
  // no box until the panel opened. The observer catches those, and publishes
  // them with every other run that resized alongside (`publishRunWidths`).
  const onActionsResize = useEffectEvent((el: HTMLElement) => {
    const measured = measureActionsWidth(el, isUnmeasuredRef);

    if (!measured || measured.width === actionsWidth) return;

    return () => {
      if (measured.isFirst) setSkipWidthTransition(true);
      setActionsWidth(measured.width);
    };
  });

  useLayoutEffect(() => {
    const el = actionsRef.current;

    // Skipped where there is none, as the kit's other guarded observers are.
    // Test setups stub it regardless: `Item`'s auto-tooltip needs one.
    if (!el || typeof ResizeObserver === 'undefined') return;

    const stopObserving = observeRun(el, () => onActionsResize(el));

    return () => {
      stopObserving();
      // The next width is a fresh start. An `<Activity>` that hides this row
      // stops observing it before the run can be seen losing its box, so what
      // the run does next goes unseen; a swapped run is a new element, so it
      // starts afresh even on a visible row.
      isUnmeasuredRef.current = true;
    };
  }, [isTransitionedRun]);

  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [hasPressed, setHasPressed] = useState(false);
  const { hoverProps, isHovered } = useHover({});
  const { focusWithinProps } = useFocusWithin({
    onFocusWithinChange: setIsFocusWithin,
  });

  // Watch for data-pressed attribute on any descendant element
  useLayoutEffect(() => {
    const actionsEl = actionsRef.current;

    if (!actionsEl || !autoHideActions) return;

    const checkPressed = () => {
      setHasPressed(actionsEl.querySelector('[data-pressed]') !== null);
    };

    const observer = new MutationObserver(checkPressed);

    observer.observe(actionsEl, {
      attributes: true,
      attributeFilter: ['data-pressed'],
      subtree: true,
    });

    checkPressed();

    return () => observer.disconnect();
  }, [areActionsVisible, autoHideActions]);

  const shouldShowActions =
    isHovered || isFocusWithin || hasPressed || !autoHideActions;

  // `disabled` is on the wrapper so its variant can paint the row's DISABLED
  // label color, not just the resting one. Actions default to the `current` type
  // and suppress their own fade when the disabled state is inherited — on the
  // grounds that the host already faded the color they paint from — so without
  // this the wrapper would hand them a full-strength color and a disabled button
  // would sit next to full-strength actions. See `ITEM_RESTING_COLOR_VARIANTS`.
  const finalMods = {
    ...mods,
    ...(shouldShowActions ? { 'actions-shown': true } : null),
    ...(preserveActionsSpace ? { 'preserve-actions-space': true } : null),
    disabled: isDisabled,
  };

  return (
    <ItemActionsWrapperElement
      ref={ref}
      {...hoverProps}
      // The same resolver `Item` uses, so the wrapper cannot land on a
      // different variant than the row it wraps.
      variant={resolveItemVariant(theme, type)}
      data-size={size}
      data-type={type}
      data-theme={theme}
      mods={finalMods}
      styles={styles}
      tokens={{
        '$actions-width':
          areActionsVisible || !autoHideActions || preserveActionsSpace
            ? `${actionsWidth}px`
            : `($actions-at-rest * ${actionsWidth}px)`,
        ...(typeof size === 'number' && { $size: `${size}px` }),
      }}
    >
      {children({
        showActions: shouldShowActions,
        skipActionsWidthTransition: skipWidthTransition,
      })}
      {/*
        The run is rendered under whatever press context the row sits in, and a
        `PressResponder` in that context reaches EVERY `usePress` below it — so
        an `ItemButton` / `TabButton` / picker trigger inside a `DialogTrigger`
        or a `MenuTrigger` handed its own actions the trigger's `onPress`, and
        pressing one toggled the overlay on top of running the action. The run
        belongs to the row, not to whatever opened around it: it clears the
        context so each action answers only to its own handler.
      */}
      <ClearPressResponder>
        <ItemActionProvider
          type={type}
          theme={theme}
          disableActionsFocus={disableActionsFocus}
          isDisabled={isDisabled}
        >
          {isTransitionedRun ? (
            <DisplayTransition
              exposeUnmounted
              isShown={shouldShowActions}
              onPhaseChange={(phase) => {
                setAreActionsVisible(phase !== 'unmounted');
              }}
            >
              {({ ref: transitionRef }) => {
                return (
                  <div
                    {...focusWithinProps}
                    {...actionsProps}
                    ref={(node: any) => {
                      actionsRef.current = node;
                      transitionRef(node);
                    }}
                    data-element="Actions"
                    data-trigger-action=""
                  >
                    {actions}
                  </div>
                );
              }}
            </DisplayTransition>
          ) : (
            <div
              ref={actionsRef}
              {...actionsProps}
              data-element="Actions"
              data-trigger-action=""
            >
              {actions}
            </div>
          )}
        </ItemActionProvider>
      </ClearPressResponder>
    </ItemActionsWrapperElement>
  );
}
