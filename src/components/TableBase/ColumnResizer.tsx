import { useRef } from 'react';
import { useMove } from 'react-aria';

import { useEvent } from '../../hooks/use-event';
import { mergeProps } from '../../utils/merge-props';

import { measureColumnContent } from './use-content-widths';

import type { CubeResolvedColumn } from './types';

/**
 * Where End takes a column without `maxWidth`, and the maximum its separator
 * reports, which would otherwise default to ARIA's 100.
 */
const RESIZE_MAX_WIDTH = 1000;

export interface ColumnResizerProps<T> {
  column: CubeResolvedColumn<T>;
  /** The handle's id, which its own name refers to before the title's. */
  id: string;
  label: string;
  /**
   * The id of the column's title. The handle is named by `label` and then the
   * title ("Resize column Orders"), as React Aria's resizer is named by its
   * header, so the handles in a row are told apart.
   */
  labelledBy?: string;
  /**
   * The width a gesture starts from. `TableView` passes the whole-pixel width
   * the first move freezes the column to (`freezeColumnWidths`), so a drag
   * that comes back to where it started gives the table back its width.
   * Without it, the column's resolved width, which can be a fraction.
   */
  startWidth?: number;
  /** Live during the drag, so the column follows the pointer. */
  onResize: (columnKey: string, width: number) => void;
  /** Once, when the drag or key press finishes. For persistence and callbacks. */
  onResizeEnd: (columnKey: string) => void;
  /**
   * `-1` keeps the handle out of the Tab order while keyboard cell navigation
   * owns the grid's tab stop and its header cell is not the active one.
   * @default 0
   */
  tabIndex?: number;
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
  const {
    column,
    id,
    label,
    labelledBy,
    startWidth,
    onResize,
    onResizeEnd,
    tabIndex = 0,
  } = props;
  // The width so far in the gesture.
  const widthRef = useRef(0);
  const currentWidth = startWidth ?? column.width ?? column.minWidth;

  /**
   * Within the column's bounds: `resizeMinWidth`, the same for every gesture
   * whatever width it starts from, and `maxWidth`.
   */
  const clamp = useEvent((width: number) =>
    Math.min(
      Math.max(width, column.resizeMinWidth),
      column.maxWidth ?? Number.POSITIVE_INFINITY,
    ),
  );

  /**
   * Fits the column to its header and its widest mounted cell, through the
   * same path as a drag, so `onColumnResize` reports and stores it.
   */
  function fit(handle: Element) {
    const table = handle.closest('table');
    const width = table ? measureColumnContent(table, column.key) : null;

    if (width == null) return;
    onResize(column.key, clamp(width));
    onResizeEnd(column.key);
  }

  const { moveProps } = useMove({
    onMoveStart() {
      widthRef.current = currentWidth;
    },
    onMove(event) {
      // `pointer` moves carry deltas in px; keyboard moves carry ±1 per press,
      // which would be an imperceptible step, so they are scaled to a grid unit.
      const step = event.pointerType === 'keyboard' ? 8 : 1;

      widthRef.current = clamp(widthRef.current + event.deltaX * step);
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
        event.key === 'Home'
          ? column.resizeMinWidth
          : (column.maxWidth ?? RESIZE_MAX_WIDTH),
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
      tabIndex={tabIndex}
      id={id}
      aria-label={label}
      aria-labelledby={labelledBy ? `${id} ${labelledBy}` : undefined}
      aria-orientation="vertical"
      // The width a gesture starts from, so the first arrow step moves it by 8.
      aria-valuenow={startWidth ?? column.width ?? undefined}
      aria-valuemin={column.resizeMinWidth}
      // A drag has no cap without `maxWidth`, so the maximum keeps above it.
      aria-valuemax={
        column.maxWidth ?? Math.max(RESIZE_MAX_WIDTH, column.width ?? 0)
      }
    >
      <div data-element="ResizerLine" />
    </div>
  );
}
