import { useImperativeHandle, useLayoutEffect, useRef } from 'react';

import { useEvent } from '../../hooks/use-event';

import { isRowWindowBehind } from './row-reveal';
import { finishRowSlide } from './use-row-move-animation';

import type { Key } from '@react-types/shared';
import type { Virtualizer } from '@tanstack/react-virtual';
import type { Ref, RefObject } from 'react';
import type { CubeDataTableApi } from '../DataTable/types';

/** The adapter's client pages, for a call to turn to a row's. */
export interface TablePaging {
  page: number;
  /** The page that shows a row, or `null` when none does. */
  pageOf: (rowKey: Key) => number | null;
  setPage: (page: number) => void;
}

interface TargetCell {
  rowKey: Key;
  columnKey: string;
}

/** One `scrollToCell` under way. */
interface ScrollCall {
  cell: TargetCell;
  /**
   * Where the call left the scroller, or `null` while the table has no size. A
   * scroll event from anywhere else is the user's.
   */
  offsets: { top: number; left: number } | null;
  /** The page asked for, and the one on screen then. */
  turn: { from: number; to: number } | null;
  /** The row was on screen, so its going ends the call. */
  hasArrived: boolean;
  /**
   * Takes the call on, with the latest render's table. Here for `advance` to
   * run itself: React Compiler takes no direct reference.
   */
  advance: (isSettled?: boolean) => void;
  end: (isInView: boolean) => void;
}

interface UseScrollToCellOptions {
  apiRef?: Ref<CubeDataTableApi>;
  paging?: TablePaging;
  /** The width the columns are laid out for. */
  viewportWidth?: number | null;
  isBodyReplaced: boolean;
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  isVirtualized: boolean;
  scrollerRef: RefObject<HTMLDivElement | null>;
  resetColumnRange: () => void;
  /** The keyboard's own lookup and reveal: see `useCellNavigation`. */
  hasColumn: (columnKey: string) => boolean;
  hasRow: (rowKey: Key) => boolean;
  findMountedCell: (cell: TargetCell) => HTMLElement | null;
  bringIn: (
    cell: TargetCell,
    element: HTMLElement | null,
    behavior?: ScrollBehavior,
  ) => void;
  /** Gives up a focus move under way, which would scroll back. */
  endMove: () => void;
}

function hasSize(scroller: HTMLElement) {
  return scroller.clientWidth > 0 && scroller.clientHeight > 0;
}

function offsetsOf(scroller: HTMLElement): ScrollCall['offsets'] {
  return hasSize(scroller)
    ? { top: scroller.scrollTop, left: scroller.scrollLeft }
    : null;
}

/**
 * Whether an offset that is no longer `from` is the user's scroll. The browser
 * moves one too: back to the new end, when the content shrinks or the scroller
 * grows and `from` is past it. (Offsets run from 0 down in RTL, and can end a
 * fraction past the rounded sizes.)
 */
function isScrolled(offset: number, from: number, end: number) {
  return offset !== from && Math.abs(from) < end + 1;
}

function isScrolledByUser(scroller: HTMLElement, from: ScrollCall['offsets']) {
  if (!from) return false;

  const { scrollTop, scrollLeft, scrollHeight, scrollWidth } = scroller;

  return (
    isScrolled(scrollTop, from.top, scrollHeight - scroller.clientHeight) ||
    isScrolled(scrollLeft, from.left, scrollWidth - scroller.clientWidth)
  );
}

/**
 * Whether elements have a layout at all. In jsdom, where consumers' tests run,
 * they don't: nothing has a size to wait for, and no scroll is reported.
 */
function hasLayout(element: HTMLElement) {
  const [page] = element.ownerDocument.documentElement.getClientRects();

  return !!page?.width;
}

/**
 * `scrollToCell`: brings a cell into view from code, through the reveal the
 * keyboard uses, and leaves focus and the selection alone.
 *
 * A call is a target in a ref. `advance` takes it as far as the table is now:
 * it turns the page, scrolls the windows to the cell, then reveals it. It runs
 * on the call, after each commit and on each scroll event, so the call moves on
 * as the table catches up, and it does nothing without a call.
 */
export function useScrollToCell({
  apiRef,
  paging,
  viewportWidth,
  isBodyReplaced,
  virtualizer,
  isVirtualized,
  scrollerRef,
  resetColumnRange,
  hasColumn,
  hasRow,
  findMountedCell,
  bringIn,
  endMove,
}: UseScrollToCellOptions) {
  const callRef = useRef<ScrollCall | null>(null);

  /**
   * Asks for the page of a row that is not on screen. Returns whether the call
   * is to wait for it: a controlled `page` can take some renders to follow.
   */
  function turnToRow(call: ScrollCall) {
    if (!paging || isBodyReplaced || call.hasArrived) return false;

    const { page } = paging;
    const to = paging.pageOf(call.cell.rowKey);

    // A page that shows the row is not the one on screen, and one that was
    // turned to since, but holds no such row, is not the call's.
    if (to == null || to === page) return false;
    if (call.turn && call.turn.from !== page) return false;

    if (call.turn?.to !== to) {
      call.turn = { from: page, to };
      paging.setPage(to);
    }

    return true;
  }

  /**
   * Waits for the scroll event the row window follows. Moving a table in the
   * page resets its scroller without one, so a frame later, when the browser
   * has sent its own, a window still behind gets one from here.
   */
  function awaitScroll(call: ScrollCall, scroller: HTMLDivElement) {
    requestAnimationFrame(() => {
      if (callRef.current === call && isRowWindowBehind(virtualizer, scroller))
        scroller.dispatchEvent(new Event('scroll'));
    });
  }

  const advance = useEvent((isSettled = false) => {
    const call = callRef.current;
    const scroller = scrollerRef.current;

    if (!call) return;

    const { cell } = call;

    // Once more before the answer, after the renders this commit still brings,
    // such as the one for measured column widths.
    const settle = (isInView: boolean) => {
      if (isSettled) call.end(isInView);
      else
        queueMicrotask(() => {
          if (callRef.current === call) call.advance(true);
        });
    };

    if (!scroller || !hasColumn(cell.columnKey)) return call.end(false);

    // Also while the call waits: rows measured meanwhile move the scroller.
    call.offsets = offsetsOf(scroller);

    if (!hasRow(cell.rowKey)) {
      if (!turnToRow(call)) call.end(false);

      return;
    }

    call.hasArrived = true;

    // A row that is not mounted by now never will be: no scroll mounts it.
    if (!hasLayout(scroller)) return settle(!!findMountedCell(cell));

    // The observer reports a first size, and the columns follow a new width in
    // the render after it.
    if (!hasSize(scroller) || viewportWidth !== scroller.clientWidth) return;

    endMove();

    const { scrollLeft } = scroller;
    const element = findMountedCell(cell);

    // A row still sliding after a sort would be measured on its way.
    if (element?.parentElement) finishRowSlide(element.parentElement);
    // At once, also in a page that scrolls smoothly: the answer says it is there.
    bringIn(cell, element, 'instant');
    call.offsets = offsetsOf(scroller);

    // Not in the windows yet: the scroll event or the render to come mounts it.
    if (!element) return awaitScroll(call, scroller);

    // As after a focus move: columns still to render for an earlier offset
    // would unmount the cell. A call that didn't scroll sideways renders none.
    if (scroller.scrollLeft !== scrollLeft) resetColumnRange();

    // Rows measured on the way can have moved the scroller, and the window that
    // follows its scroll event can still unmount the row.
    if (isVirtualized && isRowWindowBehind(virtualizer, scroller))
      return awaitScroll(call, scroller);

    settle(true);
  });

  const scrollToCell = useEvent(
    (rowKey: Key, columnKey: string) =>
      new Promise<boolean>((resolve) => {
        const scroller = scrollerRef.current;

        callRef.current?.end(false);

        if (!scroller) return resolve(false);

        const listeners = new AbortController();
        const { signal } = listeners;
        const call: ScrollCall = {
          cell: { rowKey, columnKey },
          offsets: offsetsOf(scroller),
          turn: null,
          hasArrived: false,
          advance,
          end: (isInView) => {
            callRef.current = null;
            listeners.abort();
            observer.disconnect();
            scroller.style.scrollBehavior = '';
            resolve(isInView);
          },
        };

        // In a frame of its own: what the caller does on the answer, such as
        // opening a popover, must not run inside the observer's delivery.
        const observer = new ResizeObserver(() =>
          requestAnimationFrame(() => advance()),
        );

        callRef.current = call;
        observer.observe(scroller);
        // Under a page's own `* { scroll-behavior: smooth }`, the call's scrolls
        // would run on, and read as the user's.
        scroller.style.scrollBehavior = 'auto';

        // Before the windows' own listeners, whose renders would scroll the
        // user back, and again after them, once they follow the new offset.
        scroller.addEventListener(
          'scroll',
          () => {
            if (isScrolledByUser(scroller, call.offsets)) call.end(false);
          },
          { capture: true, signal },
        );
        scroller.addEventListener('scroll', () => advance(), { signal });

        endMove();
        advance();
      }),
  );

  useImperativeHandle(apiRef, () => ({ scrollToCell }), [scrollToCell]);

  useLayoutEffect(() => () => callRef.current?.end(false), []);

  return {
    advance,
    /** Ends a call under way, for a move of the user's own. */
    end: () => callRef.current?.end(false),
  };
}
