import { useRef } from 'react';
import { useMove } from 'react-aria';

import { useEvent } from '../../hooks/use-event';
import { mergeProps } from '../../utils/merge-props';

import { measureColumnContent } from './use-content-widths';

import type { CubeResolvedColumn } from './types';

export interface ColumnResizerProps<T> {
  column: CubeResolvedColumn<T>;
  label: string;
  /** Live during the drag, so the column follows the pointer. */
  onResize: (columnKey: string, width: number) => void;
  /** Once, when the drag or key press finishes. For persistence and callbacks. */
  onResizeEnd: (columnKey: string) => void;
}

/**
 * The grab handle on a column's trailing edge.
 *
 * `useMove` rather than raw pointer events: it normalises pointer, touch and
 * **keyboard** into one stream, so arrow keys resize without any extra work —
 * an affordance ag-grid never gave Cloud. The same hook drives `ResizablePanel`,
 * so the interaction model matches. A double-click, or Enter, fits the column
 * to its content.
 */
export function ColumnResizer<T>(props: ColumnResizerProps<T>) {
  const { column, label, onResize, onResizeEnd } = props;

  // The width the drag started from. Deltas are relative to it, so a slow drag
  // does not accumulate rounding the way summing per-move widths would.
  const startWidthRef = useRef(0);
  const widthRef = useRef(0);
  const currentWidth = column.width ?? column.minWidth;
  // What Home reaches and assistive tech reads as the minimum: the same floor a
  // gesture starting here has.
  const floor = Math.min(column.minWidth, currentWidth);

  /**
   * Within the column's bounds. The floor is the lower of `minWidth` and the
   * width the gesture starts `from`, so a stored width narrower than the
   * default floor does not snap wider on the first move.
   */
  const clamp = useEvent((width: number, from: number) => {
    const min = Math.min(column.minWidth, from);
    const max = column.maxWidth;

    return Math.max(min, max == null ? width : Math.min(width, max));
  });

  /**
   * Fits the column to its header and its widest mounted cell, through the
   * same path as a drag, so `onColumnResize` reports and stores it. Unlike a
   * drag, it narrows past the default floor, down to a declared `minWidth`.
   */
  function fit(handle: Element) {
    const table = handle.closest('table');
    const width = table ? measureColumnContent(table, column.key) : null;

    if (width == null) return;
    onResize(
      column.key,
      Math.min(
        Math.max(width, column.fitMinWidth),
        column.maxWidth ?? Number.POSITIVE_INFINITY,
      ),
    );
    onResizeEnd(column.key);
  }

  const { moveProps } = useMove({
    onMoveStart() {
      startWidthRef.current = currentWidth;
      widthRef.current = startWidthRef.current;
    },
    onMove(event) {
      // `pointer` moves carry deltas in px; keyboard moves carry ±1 per press,
      // which would be an imperceptible step, so they are scaled to a grid unit.
      const step = event.pointerType === 'keyboard' ? 8 : 1;

      widthRef.current = clamp(
        widthRef.current + event.deltaX * step,
        startWidthRef.current,
      );
      onResize(column.key, widthRef.current);
    },
    onMoveEnd() {
      onResizeEnd(column.key);
    },
  });

  // `mergeProps`, not spread-then-override: `useMove` implements the keyboard
  // half of the interaction through its own `onKeyDown`, and a plain `onKeyDown`
  // prop after the spread would silently replace it — leaving the handle
  // draggable but not operable from the keyboard.
  const handlerProps = mergeProps(moveProps, {
    // The header cell sorts on click; a press on the handle is not a sort.
    onClick(event: { stopPropagation: () => void }) {
      event.stopPropagation();
    },
    onDoubleClick(event: {
      currentTarget: Element;
      stopPropagation: () => void;
    }) {
      event.stopPropagation();
      fit(event.currentTarget);
    },
    onKeyDown(event: {
      key: string;
      currentTarget: Element;
      preventDefault: () => void;
      stopPropagation: () => void;
    }) {
      event.stopPropagation();

      // `useMove` claims the arrows. Home and End are ours, the fastest way to
      // reach the extremes, and Enter fits as a double-click does.
      if (
        event.key !== 'Home' &&
        event.key !== 'End' &&
        event.key !== 'Enter'
      ) {
        return;
      }

      event.preventDefault();

      if (event.key === 'Enter') {
        fit(event.currentTarget);

        return;
      }

      onResize(
        column.key,
        event.key === 'Home' ? floor : (column.maxWidth ?? 1000),
      );
      onResizeEnd(column.key);
    },
  });

  return (
    <div
      {...handlerProps}
      data-element="Resizer"
      // A separator is the role a resize handle takes when it splits two
      // regions, and it is what makes the value readable to a screen reader.
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuenow={column.width ?? undefined}
      aria-valuemin={floor}
      aria-valuemax={column.maxWidth ?? undefined}
    >
      <div data-element="ResizerLine" />
    </div>
  );
}
