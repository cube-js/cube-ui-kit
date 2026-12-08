import { renderHook } from '@testing-library/react';

import { freezeColumnWidths, useTableColumns } from './use-table-columns';

import type { CubeTableColumn } from './types';
import type { UseTableColumnsOptions } from './use-table-columns';

type Row = Record<string, unknown>;

function resolve(options: Partial<UseTableColumnsOptions<Row>>) {
  return renderHook(() =>
    useTableColumns<Row>({ columns: [], containerWidth: 800, ...options }),
  ).result.current;
}

const widthOf = (
  layout: ReturnType<typeof resolve>,
  key: string,
): number | null => layout.columns.find((c) => c.key === key)?.width ?? null;

describe('useTableColumns', () => {
  describe("width: 'content'", () => {
    const columns: CubeTableColumn<Row>[] = [
      { key: 'name' },
      { key: 'count', width: 'content' },
    ];

    it('shares the leftover like a flex column until it is measured', () => {
      const layout = resolve({ columns });

      expect(widthOf(layout, 'name')).toBe(400);
      expect(widthOf(layout, 'count')).toBe(400);
      expect(layout.columns[1].isContentWidth).toBe(true);
      expect(layout.columns[1].minWidth).toBe(0);
    });

    it('takes its measured width and leaves the rest to the flex columns', () => {
      const layout = resolve({ columns, contentWidths: { count: 64 } });

      expect(widthOf(layout, 'count')).toBe(64);
      expect(widthOf(layout, 'name')).toBe(736);
    });

    it('keeps the measured width within minWidth and maxWidth', () => {
      const bounded: CubeTableColumn<Row>[] = [
        { key: 'narrow', width: 'content', minWidth: 80 },
        { key: 'wide', width: 'content', maxWidth: 280 },
      ];
      const layout = resolve({
        columns: bounded,
        contentWidths: { narrow: 40, wide: 900 },
      });

      expect(widthOf(layout, 'narrow')).toBe(80);
      expect(widthOf(layout, 'wide')).toBe(280);
    });

    it('lets a resized width win over the measured one', () => {
      const layout = resolve({
        columns,
        contentWidths: { count: 64 },
        columnWidths: { count: 120 },
      });

      expect(widthOf(layout, 'count')).toBe(120);
    });

    it('is not frozen into a stored width when another column is resized', () => {
      const layout = resolve({ columns, contentWidths: { count: 64 } });

      expect(freezeColumnWidths(layout, {})).toEqual({ name: 736 });
    });
  });

  describe('the resize floor', () => {
    it('comes from the declaration, not from a resized width', () => {
      const layout = resolve({
        columns: [{ key: 'a' }, { key: 'b', width: 200 }, { key: 'c' }],
        columnWidths: { a: 400, b: 320 },
      });

      // Before, each floor was the resized width, so a column dragged wider
      // could never be narrowed again.
      expect(layout.columns.map((c) => c.minWidth)).toEqual([150, 200, 150]);
      expect(widthOf(layout, 'a')).toBe(400);
      expect(widthOf(layout, 'b')).toBe(320);
    });

    it('still honours a declared minWidth', () => {
      const layout = resolve({
        columns: [{ key: 'a', minWidth: 60 }],
        columnWidths: { a: 400 },
      });

      expect(layout.columns[0].minWidth).toBe(60);
    });
  });
});
