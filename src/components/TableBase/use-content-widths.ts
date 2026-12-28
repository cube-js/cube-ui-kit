import { useEffectEvent, useLayoutEffect, useRef } from 'react';

import { getLayoutScale } from '../../utils/layout-scale';

import { DEFAULT_MIN_WIDTH } from './use-table-columns';

import type { RefObject } from 'react';
import type { CubeResolvedColumn } from './types';

/** Inside a quoted attribute selector only `"` and `\` need escaping. */
function attributeValue(value: string) {
  return value.replace(/["\\]/g, '\\$&');
}

/** A text run, or an element (SVG included) with its computed `display`. */
type Part =
  | { node: Text; display: null }
  | { node: HTMLElement | SVGElement; display: string };

/**
 * The nodes that take up room in a cell's line: text and elements, but no
 * absolute resize handle, drop indicator or row link, and nothing hidden. A
 * `display: contents` element has no box of its own, so its children stand in
 * for it.
 */
function collectParts(nodes: NodeListOf<ChildNode>, parts: Part[] = []) {
  for (const node of nodes) {
    if (node instanceof Text) {
      if (node.textContent?.trim()) parts.push({ node, display: null });
      continue;
    }

    if (!(node instanceof HTMLElement || node instanceof SVGElement)) continue;

    const { position, display } = getComputedStyle(node);

    if (position === 'absolute' || position === 'fixed') continue;
    if (display === 'none') continue;
    if (display === 'contents') collectParts(node.childNodes, parts);
    else parts.push({ node, display });
  }

  return parts;
}

function rectOf(node: Part['node']): DOMRect | null {
  if (node instanceof Element) return node.getBoundingClientRect();

  const range = document.createRange();

  range.selectNodeContents(node);

  return typeof range.getBoundingClientRect === 'function'
    ? range.getBoundingClientRect()
    : null;
}

function px(value: string) {
  return parseFloat(value) || 0;
}

/**
 * The border-box width each column needs to show its header and its widest
 * mounted body cell (pinned rows included) on one line, uncut, keyed by column
 * key. A column with no mounted cell is left out.
 *
 * Each cell's in-flow children are laid out at `max-content` (an inline child
 * becomes `inline-block`), their union is read, and the cell's inline padding
 * and borders are added. That covers default text, `render` output, the tree
 * column and custom headers without knowing their structure. Every column is
 * read, then written, then measured, then restored in one task: one forced
 * layout, and nothing is painted in between. `table-layout: fixed` keeps one
 * column's content from moving another's cells.
 *
 * A header that wraps (`isHeaderWrapped`) asks for its one-line width but at
 * most `DEFAULT_MIN_WIDTH`, the width an undeclared column gets: a short label
 * still fits on one line, and a long one wraps instead of widening the column.
 */
function measureColumnContents(
  table: HTMLTableElement,
  columnKeys: readonly string[],
): Record<string, number> {
  const measures = columnKeys.flatMap((columnKey) => {
    const key = attributeValue(columnKey);

    return Array.from(
      table.querySelectorAll<HTMLTableCellElement>(
        `:scope > thead > tr > [data-element="HeaderCell"][data-key="${key}"], ` +
          `:scope > tbody > tr > [data-element="Cell"][data-key="${key}"]`,
      ),
    )
      .filter((cell) => cell.colSpan === 1)
      .map((cell) => {
        const style = getComputedStyle(cell);

        return {
          columnKey,
          cell,
          parts: collectParts(cell.childNodes),
          frame:
            px(style.paddingLeft) +
            px(style.paddingRight) +
            px(style.borderLeftWidth) +
            px(style.borderRightWidth),
          limit:
            cell.dataset.element === 'HeaderCell' &&
            style.whiteSpace !== 'nowrap'
              ? DEFAULT_MIN_WIDTH
              : Number.POSITIVE_INFINITY,
        };
      });
  });

  const saved = new Map<HTMLElement, string | null>();
  const write = (element: HTMLElement, property: string, value: string) => {
    if (!saved.has(element)) saved.set(element, element.getAttribute('style'));
    element.style.setProperty(property, value);
  };

  // A header's auto-hidden actions are measured shown (`measuring`, read by
  // `TableHeaderContent`): an end-aligned column's take no room while hidden,
  // and the column must fit them whether or not the pointer was over it. With
  // no transition, so they measure at full width and settle back at once.
  const measuring: { cell: HTMLElement; actions: HTMLElement }[] = [];

  for (const { cell } of measures) {
    const actions =
      cell.dataset.element === 'HeaderCell'
        ? cell.querySelector<HTMLElement>(
            ':scope > * > [data-element="Actions"]',
          )
        : null;

    if (!actions) continue;
    write(actions, 'transition', 'none');
    cell.setAttribute('data-measuring', '');
    measuring.push({ cell, actions });
  }

  for (const { cell, parts } of measures) {
    write(cell, 'white-space', 'nowrap');

    for (const { node, display } of parts) {
      // An SVG keeps the size it has: `max-content` would swap a CSS size for
      // the intrinsic one.
      if (!(node instanceof HTMLElement)) continue;
      write(node, 'width', 'max-content');
      write(node, 'max-width', 'none');
      if (display === 'inline') write(node, 'display', 'inline-block');
    }
  }

  const widths: Record<string, number> = {};
  // Rects are in screen pixels, and a popover that scales in as it opens
  // scales the table with it. Nothing measures again when the scale ends, so
  // the widths go into layout pixels.
  const scale = getLayoutScale(table, 'horizontal');

  for (const { columnKey, parts, frame, limit } of measures) {
    let start = Number.POSITIVE_INFINITY;
    let end = Number.NEGATIVE_INFINITY;

    for (const { node } of parts) {
      const rect = rectOf(node);

      if (!rect) continue;
      start = Math.min(start, rect.left);
      end = Math.max(end, rect.right);
    }

    const content = end > start ? (end - start) / scale : 0;
    const width = Math.ceil(Math.min(content + frame, limit));

    widths[columnKey] = Math.max(widths[columnKey] ?? 0, width);
  }

  // Back to hidden while the transition is still off: restored together, the
  // actions would animate from their measured width back to none.
  for (const { cell } of measuring) cell.removeAttribute('data-measuring');
  // A style read, not a layout: the first recalculates, the rest are cached.
  for (const { actions } of measuring) void getComputedStyle(actions).maxWidth;

  for (const [element, style] of saved) {
    if (style == null) element.removeAttribute('style');
    else element.setAttribute('style', style);
  }

  return widths;
}

/** One column's {@link measureColumnContents}; `null` with no mounted cell. */
export function measureColumnContent(
  table: HTMLTableElement,
  columnKey: string,
): number | null {
  return measureColumnContents(table, [columnKey])[columnKey] ?? null;
}

function sameItems(a: readonly unknown[], b: readonly unknown[]) {
  return a === b || (a.length === b.length && a.every((v, i) => v === b[i]));
}

/**
 * The same items, or more appended to them: infinite loading's next page. An
 * empty source has had nothing measured from it, so its first items count.
 */
function sameOrAppended(last: readonly unknown[], next: readonly unknown[]) {
  if (last === next) return true;
  if (last.length === 0) return next.length === 0;

  return (
    last.length <= next.length &&
    last.every((item, index) => item === next[index])
  );
}

function sameWidths(a: Record<string, number>, b: Record<string, number>) {
  const keys = Object.keys(a);

  return (
    keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k])
  );
}

export interface UseContentWidthsOptions<T> {
  /** The `<tbody>`; its table is measured. */
  bodyRef: RefObject<HTMLTableSectionElement | null>;
  columns: readonly CubeResolvedColumn<T>[];
  /**
   * What the content columns are measured for: the adapter's source data, not
   * the page, order or filter on screen. Compared item by item, and an append
   * counts as no change.
   */
  source: readonly unknown[];
  pinnedTopRows?: readonly T[];
  pinnedBottomRows?: readonly T[];
  isHeaderWrapped?: boolean;
  /** The resolved table width; `null` until the container is measured. */
  totalWidth: number | null;
  showSkeleton: boolean;
  /**
   * A virtualized body mounts its window a commit after its first render, and
   * there is nothing to measure until it does.
   */
  isVirtualized: boolean;
  virtualRowCount: number;
  onChange: (widths: Record<string, number>) => void;
}

/**
 * Measures the `width: 'content'` columns and reports their widths, keyed by
 * column key, for the adapter to resolve the layout with.
 *
 * They are measured from the rows mounted at the time, when the source data,
 * the pinned rows, a content column's definition or `isHeaderWrapped` change,
 * and once more when web fonts that were loading during that measurement
 * land. Scrolling, client-side paging, sorting and search, expanding rows and
 * appending to the end of the source (infinite loading, a load-more) change
 * none of them, so widths hold: a longer value that comes into view later is
 * cut, with its tooltip. Any other change to the source, such as a new server
 * page, sort or search, is measured again.
 */
export function useContentWidths<T>({
  bodyRef,
  columns,
  source,
  pinnedTopRows,
  pinnedBottomRows,
  isHeaderWrapped = false,
  totalWidth,
  showSkeleton,
  isVirtualized,
  virtualRowCount,
  onChange,
}: UseContentWidthsOptions<T>) {
  const contentColumns = columns.filter((column) => column.isContentWidth);
  const hasContentColumns = contentColumns.length > 0;
  // The rows to measure are mounted.
  const isReady =
    totalWidth != null &&
    !showSkeleton &&
    (!isVirtualized || virtualRowCount > 0);
  const measuredRef = useRef<{
    source: readonly unknown[];
    pinned: readonly T[];
    columns: readonly unknown[];
    isHeaderWrapped: boolean;
  } | null>(null);
  const reportedRef = useRef<Record<string, number> | null>(null);

  const measure = useEffectEvent(() => {
    const table = bodyRef.current?.parentElement;

    // Nothing to measure from while the skeleton shows, or once unmounted.
    if (
      !isReady ||
      !(table instanceof HTMLTableElement) ||
      !table.isConnected
    ) {
      return;
    }

    const widths = measureColumnContents(
      table,
      contentColumns.map((column) => column.key),
    );

    if (reportedRef.current && sameWidths(reportedRef.current, widths)) return;
    reportedRef.current = widths;
    onChange(widths);
  });

  useLayoutEffect(() => {
    if (!hasContentColumns || !isReady) return;

    // What a content column draws. A resize, a scroll, a page change or a
    // hover changes none of it, so none of them remeasures. Every comparison
    // is by identity: a new row object or a new `render` function remeasures.
    const next = {
      source,
      pinned: [...(pinnedTopRows ?? []), ...(pinnedBottomRows ?? [])],
      columns: contentColumns.flatMap((column) => [
        column.key,
        column.title,
        column.header,
        column.render,
        column.format,
        column.getValue,
        column.cellStyles,
        // Wide cells are left out of the measurement.
        column.colSpan,
      ]),
      isHeaderWrapped,
    };
    const last = measuredRef.current;

    if (
      last &&
      last.isHeaderWrapped === next.isHeaderWrapped &&
      sameOrAppended(last.source, next.source) &&
      sameItems(last.pinned, next.pinned) &&
      sameItems(last.columns, next.columns)
    ) {
      // Kept up to date, so a change to an appended item still counts.
      measuredRef.current = next;

      return;
    }

    measuredRef.current = next;
    measure();

    // Text measured in a fallback font widens once its web font lands, so
    // measure once more then. A face that starts loading later, for a weight
    // or a script first seen on another page or further down, does not
    // measure that page again.
    const fonts = document.fonts;

    if (fonts?.status === 'loading') fonts.ready.then(() => measure());
  });
}
