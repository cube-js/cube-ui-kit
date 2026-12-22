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
      expect(layout.columns[1].minWidth).toBe(150);
    });

    it('keeps the flex floor until measured when the table overflows', () => {
      // While the skeleton shows, an overflowing table gives every column its
      // floor. A 0 floor would hide the column, header included.
      const layout = resolve({ columns, containerWidth: 200 });

      expect(layout.isOverflowing).toBe(true);
      expect(widthOf(layout, 'count')).toBe(150);
    });

    it('takes its measured width and leaves the rest to the flex columns', () => {
      const layout = resolve({ columns, contentWidths: { count: 64 } });

      expect(widthOf(layout, 'count')).toBe(64);
      expect(widthOf(layout, 'name')).toBe(736);
    });

    it('keeps a narrow measured width without padding it out to 150', () => {
      const layout = resolve({ columns, contentWidths: { count: 64 } });

      expect(widthOf(layout, 'count')).toBe(64);
      // A gesture goes down to the resize floor, as for any column.
      expect(layout.columns[1].resizeMinWidth).toBe(40);
    });

    it('keeps a measured width narrower than 150 when the table overflows', () => {
      const layout = resolve({
        columns,
        containerWidth: 200,
        contentWidths: { count: 64 },
      });

      expect(layout.isOverflowing).toBe(true);
      expect(widthOf(layout, 'count')).toBe(64);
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

  describe('splitting the leftover', () => {
    it('fills the box when columns hit their minWidth and maxWidth at once', () => {
      // A third of 520 is over the first maximum and under the second minimum.
      // With both settled together, 80px was left for a 100px minimum, and the
      // table came out 20px wider than the box its columns fit in.
      const layout = resolve({
        columns: [
          { key: 'a', minWidth: 100, maxWidth: 140 },
          { key: 'b', minWidth: 300 },
          { key: 'c', minWidth: 100 },
        ],
        containerWidth: 520,
      });

      expect(layout.columns.map((c) => c.width)).toEqual([110, 300, 110]);
      expect(layout.isOverflowing).toBe(false);
    });

    it('fills the box when every column hits a bound', () => {
      const layout = resolve({
        columns: [
          { key: 'a', flex: 3, maxWidth: 150 },
          { key: 'b', minWidth: 200 },
        ],
        containerWidth: 500,
      });

      expect(layout.columns.map((c) => c.width)).toEqual([150, 350]);
    });

    it('keeps a maxWidth under 150 before the table scrolls', () => {
      // The default 150px floor counted for `c` too: at 301 it jumped from 100
      // to 150, and the table scrolled with 50px to spare.
      const layout = resolve({
        columns: [{ key: 'a' }, { key: 'b' }, { key: 'c', maxWidth: 100 }],
        containerWidth: 600,
        columnWidths: { a: 301 },
      });

      expect(layout.columns.map((c) => c.width)).toEqual([301, 199, 100]);
      expect(layout.isOverflowing).toBe(false);
    });

    it('ends on a stored width that is not a number', () => {
      const layout = resolve({
        columns: [{ key: 'a' }, { key: 'b' }],
        columnWidths: { a: NaN },
      });

      expect(layout.columns).toHaveLength(2);
    });
  });

  describe('freezing for a resize', () => {
    it('stops before the resized column, in visual order', () => {
      const layout = resolve({
        columns: [
          { key: 'end', pin: 'end' },
          { key: 'a' },
          { key: 'b' },
          { key: 'c' },
          { key: 'start', pin: 'start' },
        ],
        containerWidth: 1000,
      });

      expect(freezeColumnWidths(layout, {}, 'start')).toEqual({});
      expect(freezeColumnWidths(layout, {}, 'b')).toEqual({
        start: 200,
        a: 200,
      });
      expect(freezeColumnWidths(layout, {}, 'end')).toEqual({
        start: 200,
        a: 200,
        b: 200,
        c: 200,
      });
    });

    it('keeps the widths already stored for the columns from it on', () => {
      const base = { b: 220, c: 260 };
      const layout = resolve({
        columns: [{ key: 'a' }, { key: 'b' }, { key: 'c' }],
        columnWidths: base,
      });

      expect(freezeColumnWidths(layout, base, 'b')).toEqual({
        a: 320,
        ...base,
      });
    });

    it('keeps the total the columns had, in whole pixels', () => {
      // 898 / 3 is 299.33 each: rounded one by one, the three came to 897 and
      // the table ended a pixel short of the frame it had filled.
      const layout = resolve({
        columns: [{ key: 'a' }, { key: 'b' }, { key: 'c' }],
        containerWidth: 898,
      });
      const frozen = freezeColumnWidths(layout, {});

      expect(Object.values(frozen).every(Number.isInteger)).toBe(true);
      expect(frozen.a + frozen.b + frozen.c).toBe(898);
    });

    it('keeps a width the user already set', () => {
      // 299.5 each beside it: rounded one by one, both came to 300 and the
      // table scrolled a pixel sideways.
      const layout = resolve({
        columns: [{ key: 'a' }, { key: 'b' }, { key: 'c' }],
        containerWidth: 899,
        columnWidths: { b: 300 },
      });

      expect(freezeColumnWidths(layout, { b: 300 })).toEqual({
        a: 300,
        b: 300,
        c: 299,
      });
    });

    it('keeps a whole width where the float sum lands on a half pixel', () => {
      // The edge before `d` sums to 788.4999999999999 and rounds down, the one
      // after it to 1118.5 and rounds up: rounded as an edge, `d` became 331.
      const layout = resolve({
        columns: [
          { key: 'a', flex: 2 },
          { key: 'b', width: 161 },
          { key: 'c' },
          { key: 'd', width: 330 },
          { key: 'e', flex: 3 },
        ],
        containerWidth: 1746,
      });
      const frozen = freezeColumnWidths(layout, {});

      expect(frozen.d).toBe(330);
      expect(Object.values(frozen).reduce((sum, w) => sum + w, 0)).toBe(1746);
    });
  });

  describe('the floors', () => {
    it('come from the declaration, not from a resized width', () => {
      const layout = resolve({
        columns: [{ key: 'a' }, { key: 'b', width: 200 }, { key: 'c' }],
        columnWidths: { a: 400, b: 320 },
      });

      // Before, each floor was the resized width, so a column dragged wider
      // could never be narrowed again.
      expect(layout.columns.map((c) => c.minWidth)).toEqual([150, 200, 150]);
      expect(layout.columns.map((c) => c.resizeMinWidth)).toEqual([40, 40, 40]);
      expect(widthOf(layout, 'a')).toBe(400);
      expect(widthOf(layout, 'b')).toBe(320);
    });

    it('still honours a declared minWidth', () => {
      const layout = resolve({
        columns: [{ key: 'a', minWidth: 60 }],
        columnWidths: { a: 400 },
      });

      expect(layout.columns[0].minWidth).toBe(60);
      expect(layout.columns[0].resizeMinWidth).toBe(60);
    });

    it('keep a declared px width under 40 as its own gesture floor', () => {
      const layout = resolve({
        columns: [
          { key: 'a', width: 32 },
          { key: 'b', width: 32, minWidth: 20 },
          { key: 'c', width: 60 },
        ],
        columnWidths: { a: 200 },
      });

      // Fixed per declaration: the resized 200 does not move it.
      expect(layout.columns.map((c) => c.resizeMinWidth)).toEqual([32, 20, 40]);
    });
  });

  describe('structural columns', () => {
    const leadingColumns = [{ key: 'select', width: 40 }];
    const trailingColumns = [{ key: 'menu', width: 44 }];
    const summary = (layout: ReturnType<typeof resolve>) =>
      layout.columns.map((c) => ({
        key: c.key,
        pin: c.pin,
        pinOffset: c.pinOffset,
        isPinEdge: c.isPinEdge,
        ariaColIndex: c.ariaColIndex,
      }));

    it('leading ones scroll with the rest when nothing is pinned, trailing ones pin to the end', () => {
      const layout = resolve({
        columns: [{ key: 'a', width: 100 }, { key: 'b' }],
        leadingColumns,
        trailingColumns,
      });

      expect(summary(layout)).toEqual([
        {
          key: 'select',
          pin: undefined,
          pinOffset: null,
          isPinEdge: false,
          ariaColIndex: 1,
        },
        {
          key: 'a',
          pin: undefined,
          pinOffset: null,
          isPinEdge: false,
          ariaColIndex: 2,
        },
        {
          key: 'b',
          pin: undefined,
          pinOffset: null,
          isPinEdge: false,
          ariaColIndex: 3,
        },
        {
          key: 'menu',
          pin: 'end',
          pinOffset: 0,
          isPinEdge: true,
          ariaColIndex: 4,
        },
      ]);
      expect(layout.pinnedStartWidth).toBe(0);
      expect(layout.pinnedEndWidth).toBe(44);
    });

    it('join the pinned block on their side, at its outer end', () => {
      const layout = resolve({
        columns: [
          { key: 'a', width: 100 },
          { key: 'name', width: 140, pin: 'start' },
          { key: 'status', width: 120, pin: 'end' },
          { key: 'b', width: 100 },
        ],
        leadingColumns,
        trailingColumns,
      });

      expect(summary(layout)).toEqual([
        {
          key: 'select',
          pin: 'start',
          pinOffset: 0,
          isPinEdge: false,
          ariaColIndex: 1,
        },
        {
          key: 'name',
          pin: 'start',
          pinOffset: 40,
          isPinEdge: true,
          ariaColIndex: 2,
        },
        {
          key: 'a',
          pin: undefined,
          pinOffset: null,
          isPinEdge: false,
          ariaColIndex: 3,
        },
        {
          key: 'b',
          pin: undefined,
          pinOffset: null,
          isPinEdge: false,
          ariaColIndex: 4,
        },
        {
          key: 'status',
          pin: 'end',
          pinOffset: 44,
          isPinEdge: true,
          ariaColIndex: 5,
        },
        {
          key: 'menu',
          pin: 'end',
          pinOffset: 0,
          isPinEdge: false,
          ariaColIndex: 6,
        },
      ]);
      expect(layout.pinnedStartWidth).toBe(180);
      expect(layout.pinnedEndWidth).toBe(164);
    });

    it('leading ones join only a start-pinned block', () => {
      const layout = resolve({
        columns: [{ key: 'a', width: 100, pin: 'end' }, { key: 'b' }],
        leadingColumns,
        trailingColumns,
      });

      expect(layout.columns.map((c) => [c.key, c.pin])).toEqual([
        ['select', undefined],
        ['b', undefined],
        ['a', 'end'],
        ['menu', 'end'],
      ]);
    });

    it('ignore a hidden pinned column', () => {
      const layout = resolve({
        columns: [
          { key: 'name', pin: 'start', isHidden: true },
          { key: 'a', width: 100 },
        ],
        leadingColumns,
      });

      expect(layout.columns.map((c) => [c.key, c.pin])).toEqual([
        ['select', undefined],
        ['a', undefined],
      ]);
    });
  });
});
