import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';

import { DEFAULT_MIN_WIDTH } from './use-table-columns';

import type { RefObject } from 'react';
import type { CubeResolvedColumn } from './types';

/** Inside a quoted attribute selector only `"` and `\` need escaping. */
function attributeValue(value: string) {
  return value.replace(/["\\]/g, '\\$&');
}

/** A child that takes up room in the cell's line: no absolute resize handle, drop indicator or row link. */
function isInFlow(node: ChildNode): boolean {
  if (node.nodeType === Node.TEXT_NODE) return !!node.textContent?.trim();
  if (!(node instanceof HTMLElement)) return false;

  const { position } = getComputedStyle(node);

  return position !== 'absolute' && position !== 'fixed';
}

function rectOf(node: ChildNode): DOMRect | null {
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
 * The border-box width a column needs to show its header and its widest
 * mounted body cell (pinned rows included) on one line, uncut. `null` when the
 * column has no mounted cell.
 *
 * Each cell's in-flow children are laid out at `max-content` (an inline child
 * becomes `inline-block`), their union is read, and the cell's inline padding
 * and borders are added. That covers default text, `render` output, the tree
 * column and custom headers without knowing their structure. Everything is
 * read, then written, then measured, then restored in one task: one forced
 * layout, and nothing is painted in between.
 *
 * A header that wraps (`isHeaderWrapped`) asks for its one-line width but at
 * most `DEFAULT_MIN_WIDTH`, the width an undeclared column gets: a short label
 * still fits on one line, and a long one wraps instead of widening the column.
 */
export function measureColumnContent(
  table: HTMLTableElement,
  columnKey: string,
): number | null {
  const key = attributeValue(columnKey);
  const cells = Array.from(
    table.querySelectorAll<HTMLTableCellElement>(
      `:scope > thead > tr > [data-element="HeaderCell"][data-key="${key}"], ` +
        `:scope > tbody > tr > [data-element="Cell"][data-key="${key}"]`,
    ),
  ).filter((cell) => cell.colSpan === 1);

  if (cells.length === 0) return null;

  const measures = cells.map((cell) => {
    const style = getComputedStyle(cell);
    const parts = Array.from(cell.childNodes).filter(isInFlow);

    return {
      cell,
      parts,
      inline: parts.filter(
        (part) =>
          part instanceof HTMLElement &&
          getComputedStyle(part).display === 'inline',
      ),
      frame:
        px(style.paddingLeft) +
        px(style.paddingRight) +
        px(style.borderLeftWidth) +
        px(style.borderRightWidth),
      limit:
        cell.dataset.element === 'HeaderCell' && style.whiteSpace !== 'nowrap'
          ? DEFAULT_MIN_WIDTH
          : Number.POSITIVE_INFINITY,
    };
  });

  const saved = new Map<HTMLElement, string | null>();
  const write = (element: HTMLElement, property: string, value: string) => {
    if (!saved.has(element)) saved.set(element, element.getAttribute('style'));
    element.style.setProperty(property, value);
  };

  for (const { cell, parts, inline } of measures) {
    write(cell, 'white-space', 'nowrap');

    for (const part of parts) {
      if (!(part instanceof HTMLElement)) continue;
      write(part, 'width', 'max-content');
      write(part, 'max-width', 'none');
      if (inline.includes(part)) write(part, 'display', 'inline-block');
    }
  }

  let width = 0;

  for (const { parts, frame, limit } of measures) {
    let start = Number.POSITIVE_INFINITY;
    let end = Number.NEGATIVE_INFINITY;

    for (const part of parts) {
      const rect = rectOf(part);

      if (!rect) continue;
      start = Math.min(start, rect.left);
      end = Math.max(end, rect.right);
    }

    const content = end > start ? end - start : 0;

    width = Math.max(width, Math.min(content + frame, limit));
  }

  for (const [element, style] of saved) {
    if (style == null) element.removeAttribute('style');
    else element.setAttribute('style', style);
  }

  return Math.ceil(width);
}

function sameItems(a: readonly unknown[], b: readonly unknown[]) {
  return a === b || (a.length === b.length && a.every((v, i) => v === b[i]));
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
  rows: readonly T[];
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
  onChange?: (widths: Record<string, number>) => void;
}

/**
 * Measures the `width: 'content'` columns and reports their widths, keyed by
 * column key, for the adapter to resolve the layout with.
 *
 * They are measured when the rows or a content column's definition change,
 * from the rows mounted then, and when web fonts finish loading. Scrolling
 * changes neither, so a virtualized table's widths do not jump as new rows
 * come into view.
 */
export function useContentWidths<T>({
  bodyRef,
  columns,
  rows,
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
  const hasContentColumns = onChange != null && contentColumns.length > 0;
  // The rows to measure are mounted.
  const isReady =
    totalWidth != null &&
    !showSkeleton &&
    (!isVirtualized || virtualRowCount > 0);
  const measuredRef = useRef<{
    rows: readonly T[];
    pinned: readonly T[];
    columns: readonly unknown[];
    isHeaderWrapped: boolean;
  } | null>(null);
  const reportedRef = useRef<Record<string, number> | null>(null);

  const measure = useEffectEvent(() => {
    const table = bodyRef.current?.parentElement;

    if (!onChange || !(table instanceof HTMLTableElement)) return;

    const widths: Record<string, number> = {};

    for (const column of contentColumns) {
      const width = measureColumnContent(table, column.key);

      if (width != null) widths[column.key] = width;
    }

    if (reportedRef.current && sameWidths(reportedRef.current, widths)) return;
    reportedRef.current = widths;
    onChange(widths);
  });

  useLayoutEffect(() => {
    if (!hasContentColumns || !isReady) return;

    // What a content column draws. A resize, a scroll or a hover changes none
    // of it, so none of them remeasures.
    const next = {
      rows,
      pinned: [...(pinnedTopRows ?? []), ...(pinnedBottomRows ?? [])],
      columns: contentColumns.flatMap((column) => [
        column.key,
        column.title,
        column.header,
        column.render,
        column.format,
        column.getValue,
      ]),
      isHeaderWrapped,
    };
    const last = measuredRef.current;

    if (
      last &&
      last.isHeaderWrapped === next.isHeaderWrapped &&
      sameItems(last.rows, next.rows) &&
      sameItems(last.pinned, next.pinned) &&
      sameItems(last.columns, next.columns)
    ) {
      return;
    }

    measuredRef.current = next;
    measure();
  });

  // Text widths change once a web font replaces its fallback.
  useEffect(() => {
    if (!hasContentColumns) return;

    const handleFonts = () => measure();

    document.fonts?.addEventListener('loadingdone', handleFonts);

    return () =>
      document.fonts?.removeEventListener('loadingdone', handleFonts);
  }, [hasContentColumns]);
}
