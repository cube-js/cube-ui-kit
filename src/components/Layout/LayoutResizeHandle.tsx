import { BasePropsWithoutChildren, Styles, tasty, Tokens } from '@tenphi/tasty';
import {
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { useFocusRing, useHover, useMove } from 'react-aria';

import { useDebouncedValue } from '../../hooks/use-debounced-value';
import { mergeProps } from '../../utils/merge-props';
import { Tooltip } from '../Tooltip/Tooltip';
import { useTooltipTriggerBinding } from '../Tooltip/TooltipTrigger';

import { getOppositeSide } from './utils';

import type { Side } from './LayoutContext';

/**
 * The resize handle of `Layout.Panel` and `Layout.Pane`.
 *
 * Its owner keeps the handle's box: size, position and transforms, with
 * `$handle-edge-inset` in its styles. Inside that box the handle draws the
 * edge: a hairline at `$handle-edge-inset` from its `anchor` side. While the
 * handle is in use the line widens to both sides of that hairline, or only
 * into the box where it is drawn inside it. The grip and the touch area
 * centre on the hairline. Nothing outside the handle moves.
 */
const ResizeHandleElement = tasty({
  styles: {
    position: 'absolute',
    padding: 0,
    boxSizing: 'border-box',
    touchAction: 'none',
    radius: true,
    // At a limit the edge can move one way only, and the cursor says which.
    cursor: {
      '': 'row-resize',
      horizontal: 'col-resize',
      '(limit=min & side=left) | (limit=max & side=right)': 'e-resize',
      '(limit=max & side=left) | (limit=min & side=right)': 'w-resize',
      '(limit=min & side=top) | (limit=max & side=bottom)': 's-resize',
      '(limit=max & side=top) | (limit=min & side=bottom)': 'n-resize',
    },
    // Keyboard focus shows the edge as hover and drag do, with the line in
    // use: a ring round the handle's box, the browser's included, would sit
    // off the line.
    outline: 0,
    transition: 'theme',

    // Where the hairline starts, from the anchor side. The owner sets it.
    '$handle-edge-inset': '0px',
    // The line while the handle is in use: a pixel wider than the hairline,
    // half on each side, so it stays centred on it in whole device pixels:
    // 1.5px over a .5px hairline, 2px over a 1px border.
    '$handle-line-size': '(1bw + 1px)',

    // The edge. A hairline at rest, where the box has no border of its own to
    // show it; a wider marker line while the handle is in use.
    Line: {
      position: 'absolute',
      inset: {
        '': '0 auto 0 $line-inset',
        'anchor=right': '0 $line-inset 0 auto',
        'anchor=top': '$line-inset 0 auto 0',
        'anchor=bottom': 'auto 0 $line-inset 0',
      },
      // In use, the line widens to both sides of the hairline. Drawn inside
      // the box, it widens into the box only, as an item beyond the box paints
      // over anything past it.
      '$line-inset': {
        '': '$handle-edge-inset',
        '(hovered | drag | focused) & !inward':
          '($handle-edge-inset - ($handle-line-size - 1bw) / 2)',
      },
      width: {
        '': 'auto',
        horizontal: '1bw',
        'horizontal & (hovered | drag | focused)': '$handle-line-size',
      },
      height: {
        '': '1bw',
        'hovered | drag | focused': '$handle-line-size',
        horizontal: 'auto',
      },
      fill: {
        '': '#clear',
        'edge-line': '#border',
        'hovered | drag | focused': '#purple',
      },
      transition: {
        '': 'theme',
        drag: 'none',
      },
    },

    // A capsule on the line where nothing can hover (touch screens), as there
    // is no hover to reveal the edge before a drag.
    Grip: {
      position: 'absolute',
      hide: {
        '': true,
        '@media(hover: none)': false,
      },
      inset: {
        '': '50% auto auto $grip-inset',
        'anchor=right': '50% $grip-inset auto auto',
        'anchor=top': '$grip-inset auto auto 50%',
        'anchor=bottom': 'auto auto $grip-inset 50%',
      },
      transform: {
        '': 'translate(-50%, 0)',
        horizontal: 'translate(0, -50%)',
      },
      width: {
        '': '$grip-length',
        horizontal: '$grip-size',
      },
      height: {
        '': '$grip-size',
        horizontal: '$grip-length',
      },
      radius: 'round',
      fill: {
        '': '#dark-03',
        drag: '#purple',
      },
      // Device pixels, so the capsule stays crisp: its thickness and length,
      // a little larger while dragging.
      '$grip-size': {
        '': '4px',
        drag: '6px',
      },
      '$grip-length': {
        '': '24px',
        drag: '28px',
      },
      // Centred on the hairline, which the line stays centred on as it
      // widens; kept inside the box where the line is drawn inside it, as an
      // item beyond the box paints over anything past it.
      '$grip-inset': {
        '': '($handle-edge-inset + (1bw - $grip-size) / 2)',
        inward: '$handle-edge-inset',
      },
    },

    // A finger is less precise than a mouse pointer, so a coarse pointer gets
    // a wider target on the line, without moving the handle.
    TouchArea: {
      position: 'absolute',
      hide: {
        '': true,
        '@media(pointer: coarse)': false,
      },
      inset: {
        '': '0 auto 0 $touch-inset',
        'anchor=right': '0 $touch-inset 0 auto',
        'anchor=top': '$touch-inset 0 auto 0',
        'anchor=bottom': 'auto 0 $touch-inset 0',
      },
      width: {
        '': 'auto',
        horizontal: '$touch-size',
      },
      height: {
        '': '$touch-size',
        horizontal: 'auto',
      },
      // Device pixels: a touch target's size is a physical one.
      '$touch-size': '20px',
      // Centred on the hairline, or inside the box as the grip is.
      '$touch-inset': {
        '': '($handle-edge-inset + (1bw - $touch-size) / 2)',
        inward: '$handle-edge-inset',
      },
    },

    // The point the hint points at: where the pointer rests on the handle, as
    // a tall edge would otherwise centre it far from the pointer.
    HintAnchor: {
      position: 'absolute',
      top: '$handle-hint-y',
      left: '$handle-hint-x',
      width: 0,
      height: 0,
      pointerEvents: 'none',
    },
  },
});

type Limit = 'min' | 'max';

// How long a mouse rests on the handle before its hint shows: longer than a
// tooltip's, as the pointer passes over an edge on its way to drag it.
const HINT_DELAY = 600;

export interface LayoutResizeHandleProps {
  /** The side of the handle the resized box is on. */
  side: Side;
  /**
   * The side of the handle the edge line keeps to; it thickens away from it.
   * The owner's styles set the line's distance from it, `$handle-edge-inset`.
   * Opposite `side`, the line is drawn inside the box, and so are the grip
   * and the touch target.
   */
  anchor: Side;
  /** Draw the edge at rest. Off where the box shows its own border there. */
  hasEdgeLine?: boolean;
  label: string;
  /** The id of the resized element. */
  controls?: string;
  /** The current size in pixels. */
  size: number;
  isDragging?: boolean;
  /** The smallest size in pixels, when it is known. */
  minSize?: number;
  /** The largest size in pixels, when it is known. */
  maxSize?: number;
  /**
   * The box collapses when dragged past its minimum, so the minimum is no
   * limit: the cursor keeps both directions there.
   */
  isCollapsible?: boolean;
  /**
   * The top of the value range where there is no `maxSize`, such as the room
   * the owner measured: a screen reader reads a missing maximum as 100. It
   * bounds only the range, which still holds the size.
   */
  valueMax?: number;
  moveProps: ReturnType<typeof useMove>['moveProps'];
  /** Home and End: resize to the smallest or the largest size. */
  onJump?: (limit: Limit) => void;
  /** A press on the handle, before any move: a mouse button or a finger. */
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onDoubleClick?: () => void;
  /**
   * How to use the handle, one gesture per line. Shown beside the pointer,
   * away from `side`, once a mouse rests on the handle, until it presses or
   * leaves.
   */
  hint?: string;
  onHoverChange?: (isHovered: boolean) => void;
  /** Whether the handle has keyboard focus. */
  onFocusChange?: (isFocusVisible: boolean) => void;
  qa?: string;
  /** The handle's box: size, position and transforms. */
  styles?: Styles;
  mods?: BasePropsWithoutChildren['mods'];
  tokens?: Tokens;
  'data-element'?: string;
}

export function LayoutResizeHandle(props: LayoutResizeHandleProps) {
  const {
    side,
    anchor,
    hasEdgeLine = false,
    label,
    controls,
    size,
    isDragging = false,
    minSize,
    maxSize,
    valueMax,
    isCollapsible = false,
    moveProps,
    onJump,
    onPointerDown: onOwnerPointerDown,
    onClick,
    onDoubleClick,
    hint,
    onHoverChange,
    onFocusChange,
    qa,
    styles,
    mods,
    tokens,
    'data-element': dataElement,
  } = props;
  const isHorizontal = side === 'left' || side === 'right';
  // The hint: shown once a mouse rests on the handle, beside the pointer,
  // until it presses or leaves. Touch has no hover, so it shows none. It is
  // not the handle's description: it names pointer gestures only.
  // Typed as `TooltipTrigger` types its own: filled before the hint can open.
  const hintAnchorRef = useRef<HTMLDivElement>(null!);
  const pointerAtRef = useRef({ x: 0, y: 0 });
  const [hintAt, setHintAt] = useState({ x: 0, y: 0 });
  const [isHintOpen, setIsHintOpen] = useState(false);
  // Pressed, or dismissed with Escape, since the pointer came: no hint until
  // it leaves with no button down. A drag leaves with the button down, as
  // a fast one leaves the handle before it catches up with the pointer.
  const [isHintDismissed, setIsHintDismissed] = useState(false);
  const { hoverProps, isHovered } = useHover({
    onHoverChange(isHovering) {
      if (!isHovering) setIsHintOpen(false);

      onHoverChange?.(isHovering);
    },
  });
  const { focusProps, isFocusVisible } = useFocusRing();
  const localIsHovered = useDebouncedValue(isHovered, 150);

  // Keyboard focus only: a pointer that focuses the handle to drag it does
  // not count.
  const notifyFocusChange = useEffectEvent((isVisible: boolean) =>
    onFocusChange?.(isVisible),
  );

  useEffect(() => {
    notifyFocusChange(isFocusVisible);
  }, [isFocusVisible]);

  // A box squeezed to no more than its minimum cannot move either way.
  const isFixed = minSize != null && maxSize != null && maxSize <= minSize;
  const rangeMax = isFixed ? minSize : maxSize;
  // The size drawn is held within the limits even while the stored one is
  // not, as CSS clamps it, where the minimum wins.
  const value = Math.round(
    Math.max(minSize ?? 0, Math.min(rangeMax ?? Infinity, size)),
  );
  const limit: Limit | undefined = isFixed
    ? undefined
    : !isCollapsible && minSize != null && value <= minSize
      ? 'min'
      : maxSize != null && value >= maxSize
        ? 'max'
        : undefined;

  useEffect(() => {
    if (!hint || !isHovered || isHintDismissed || isDragging) return;

    const timer = setTimeout(() => {
      // Where the pointer rests, as a tall edge would otherwise centre the
      // hint far from it.
      setHintAt(pointerAtRef.current);
      setIsHintOpen(true);
    }, HINT_DELAY);

    return () => clearTimeout(timer);
  }, [hint, isHovered, isHintDismissed, isDragging]);

  const { renderTooltip } = useTooltipTriggerBinding(
    {
      isOpen:
        !!hint && isHintOpen && isHovered && !isHintDismissed && !isDragging,
      // Escape closes an open tooltip: the hint goes until the pointer comes
      // again, or it would take every Escape on the page while it shows.
      onOpenChange(isOpen) {
        if (isOpen) return;

        setIsHintOpen(false);
        setIsHintDismissed(true);
      },
      targetRef: hintAnchorRef,
    },
    <Tooltip>{hint ?? ''}</Tooltip>,
  );

  const onPointerLeave = (event: PointerEvent<HTMLElement>) => {
    if (event.buttons === 0) setIsHintDismissed(false);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!hint) return;

    const rect = event.currentTarget.getBoundingClientRect();

    pointerAtRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    onOwnerPointerDown?.(event);

    if (!hint) return;

    setIsHintOpen(false);
    setIsHintDismissed(true);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target: Limit | undefined =
      event.key === 'Home' && minSize != null
        ? 'min'
        : event.key === 'End' && maxSize != null
          ? 'max'
          : undefined;

    if (!target || !onJump) return;

    event.preventDefault();
    onJump(target);
  };

  return (
    <ResizeHandleElement
      qa={qa}
      data-element={dataElement}
      styles={styles}
      tokens={{
        ...tokens,
        '$handle-hint-x': `${hintAt.x}px`,
        '$handle-hint-y': `${hintAt.y}px`,
      }}
      {...mergeProps(
        hoverProps,
        // `mergeProps` chains handlers: `useMove` handles the arrow keys in
        // its own `onKeyDown`, which a plain prop would replace.
        focusProps,
        moveProps,
        {
          mods: {
            side,
            anchor,
            inward: anchor !== side,
            horizontal: isHorizontal,
            drag: isDragging,
            hovered: localIsHovered,
            focused: isFocusVisible,
            'edge-line': hasEdgeLine,
            limit,
            ...mods,
          },
          tabIndex: 0,
          role: 'separator',
          'aria-orientation': isHorizontal ? 'vertical' : 'horizontal',
          'aria-label': label,
          'aria-controls': controls,
          'aria-valuenow': value,
          // No box is smaller than nothing.
          'aria-valuemin': minSize ?? 0,
          'aria-valuemax':
            rangeMax ??
            (valueMax == null ? undefined : Math.max(valueMax, value)),
          onKeyDown,
          onPointerDown,
          onPointerLeave,
          onClick,
          onDoubleClick,
        },
      )}
      // Not merged above: none of those hooks handles it, and it writes a
      // ref, which the compiler reads a merge in render as touching.
      onPointerMove={onPointerMove}
      // Also when the handle moves under a resting pointer, as a keyboard
      // resize does: the pointer is then over it with no move of its own.
      onPointerOver={onPointerMove}
    >
      <div data-element="TouchArea" />
      <div data-element="Line" />
      <div data-element="Grip" />
      {hint ? (
        <>
          <div ref={hintAnchorRef} data-element="HintAnchor" />
          {/* Away from the resized box, over the space it would give up. */}
          {renderTooltip(getOppositeSide(side))}
        </>
      ) : null}
    </ResizeHandleElement>
  );
}
