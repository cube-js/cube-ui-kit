import { renderHook } from '@testing-library/react';

import { useTableColumns } from './use-table-columns';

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
