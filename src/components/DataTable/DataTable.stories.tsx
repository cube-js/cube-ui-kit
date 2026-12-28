import { useMemo, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { NumberIcon } from '../../icons/NumberIcon';
import { ReloadIcon } from '../../icons/ReloadIcon';
import { StringIcon } from '../../icons/StringIcon';
import { ThumbsDownIcon } from '../../icons/ThumbsDownIcon';
import { ThumbsUpIcon } from '../../icons/ThumbsUpIcon';
import { TimeIcon } from '../../icons/TimeIcon';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import {
  endKeyboardDragAfterStory,
  holdWithKeyboard,
} from '../../stories/interactions';
import { Button } from '../Button/Button';
import { Flow } from '../Flow/Flow';
import { Menu } from '../Menu/Menu';
import { Space } from '../Space/Space';
import { columnSortMenu } from '../TableBase/column-menu';
import { Text } from '../Text/Text';

import { DataTable } from './DataTable';

import type { Meta, StoryObj } from '@storybook/react-vite';
import type {
  CubeTableCellMenuContext,
  CubeTableCellRange,
  CubeTableSort,
} from '../TableBase/types';
import type {
  CubeDataTableApi,
  CubeDataTableColumn,
  CubeDataTableColumnDefinition,
} from './types';

interface ResultRow {
  id: string;
  region: string;
  channel: string;
  orders: number;
  revenue: number;
  conversion: number;
}

type TreeResultRow = ResultRow & { children?: TreeResultRow[] };

const REGIONS = ['us-east-1', 'us-west-2', 'eu-central-1', 'ap-south-1'];
const CHANNELS = ['organic', 'paid', 'email', 'referral'] as const;

const ROWS: ResultRow[] = Array.from({ length: 240 }, (_, i) => ({
  id: `r${i}`,
  region: REGIONS[i % REGIONS.length],
  channel: CHANNELS[(i >> 2) % CHANNELS.length],
  orders: ((i * 37) % 900) + 12,
  revenue: ((i * 7919) % 250_000) + 1_500,
  conversion: (((i * 13) % 780) + 40) / 1000,
}));

const TREE_ROWS: TreeResultRow[] = [
  {
    ...ROWS[0],
    id: 'americas',
    region: 'Americas',
    children: [
      {
        ...ROWS[1],
        id: 'north-america',
        region: 'North America',
        children: [
          { ...ROWS[2], id: 'us-east', region: 'US East' },
          { ...ROWS[3], id: 'us-west', region: 'US West' },
        ],
      },
      { ...ROWS[4], id: 'south-america', region: 'South America' },
    ],
  },
  { ...ROWS[5], id: 'emea', region: 'EMEA' },
];

/** A group's row, with its rows' totals. */
function groupRow(
  id: string,
  region: string,
  children: TreeResultRow[],
): TreeResultRow {
  const sum = (key: 'orders' | 'revenue' | 'conversion') =>
    children.reduce((total, row) => total + row[key], 0);

  return {
    id,
    region,
    channel: '',
    orders: sum('orders'),
    revenue: sum('revenue'),
    conversion: sum('conversion') / children.length,
    children,
  };
}

/** Parents with labels longer than the region column. */
const GROUP_ROWS: TreeResultRow[] = [
  groupRow('americas', 'Americas: North, Central and South America', [
    { ...ROWS[1], id: 'us-east', region: 'US East' },
    { ...ROWS[2], id: 'us-west', region: 'US West' },
    { ...ROWS[3], id: 'brazil', region: 'Brazil' },
  ]),
  groupRow('emea', 'Europe, the Middle East and Africa', [
    { ...ROWS[5], id: 'eu-central', region: 'EU Central' },
    { ...ROWS[6], id: 'eu-west', region: 'EU West' },
  ]),
];

/** Ordered by region, then channel, so equal values sit together. */
const MERGED_ROWS: ResultRow[] = (
  [
    ['us-east-1', 'organic'],
    ['us-east-1', 'organic'],
    ['us-east-1', 'paid'],
    ['us-east-1', 'email'],
    ['us-west-2', 'organic'],
    ['us-west-2', 'paid'],
    ['us-west-2', 'paid'],
    ['eu-central-1', 'organic'],
    ['eu-central-1', 'referral'],
    ['ap-south-1', 'email'],
  ] as const
).map(([region, channel], index) => ({ ...ROWS[index], region, channel }));

const COLUMNS: CubeDataTableColumn<ResultRow>[] = [
  { key: 'region', title: 'Region', minWidth: 140 },
  { key: 'channel', title: 'Channel', minWidth: 120 },
  {
    key: 'orders',
    title: 'Orders',
    dataType: 'number',
    minWidth: 110,
    format: (value) => value.toLocaleString(),
  },
  {
    key: 'revenue',
    title: 'Revenue',
    dataType: 'number',
    minWidth: 140,
    format: (value) =>
      value.toLocaleString(undefined, {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }),
  },
  {
    key: 'conversion',
    title: 'Conversion',
    dataType: 'number',
    minWidth: 130,
    format: (value) =>
      value.toLocaleString(undefined, {
        style: 'percent',
        minimumFractionDigits: 1,
      }),
  },
];

/** Namespaced by `useTableStorage` as `cube-ui-kit:table:${key}`. */
const STORAGE_KEY = 'datatable-columns-demo';

/**
 * `COLUMNS` with every column opted in.
 *
 * Only the stories that are *about* sorting use this. Everything else shows the
 * component's real default — inert headers, no hover — because sorting is opt in
 * per column, and a shared fixture that quietly turns it on misrepresents every
 * story built on it.
 */
const SORTABLE_COLUMNS: CubeDataTableColumn<ResultRow>[] = COLUMNS.map(
  (column) => ({ ...column, isSortable: true }),
);

const PINNED_REGION_COLUMNS = COLUMNS.map((column) =>
  column.key === 'region' ? { ...column, pin: 'start' as const } : column,
);

/** A group's label covers the region and the channel. */
const SPANNING_REGION_COLUMNS = COLUMNS.map<CubeDataTableColumn<ResultRow>>(
  (column) =>
    column.key === 'region'
      ? {
          ...column,
          colSpan: ({ tree }) => (tree?.hasChildren ? 2 : undefined),
        }
      : column,
);

const TOTALS: ResultRow[] = [
  {
    id: 'total',
    region: 'Total',
    channel: '',
    orders: ROWS.reduce((sum, row) => sum + row.orders, 0),
    revenue: ROWS.reduce((sum, row) => sum + row.revenue, 0),
    conversion:
      ROWS.reduce((sum, row) => sum + row.conversion, 0) / ROWS.length,
  },
];

type Channel = (typeof CHANNELS)[number];
type PivotMetric = 'orders' | 'revenue';
type PivotValueKey = `${Channel}_${PivotMetric}`;

type CrossTabRow = Record<PivotValueKey, number> & {
  id: string;
  region: string;
  total_orders: number;
  total_revenue: number;
};

const PIVOT_VALUE_KEYS = CHANNELS.flatMap((channel) => [
  `${channel}_orders` as const,
  `${channel}_revenue` as const,
]);

const CROSS_TAB_ROWS: CrossTabRow[] = REGIONS.map((region) => {
  const sourceRows = ROWS.filter((row) => row.region === region);
  const pivotValues = Object.fromEntries(
    PIVOT_VALUE_KEYS.map((key) => {
      const separator = key.lastIndexOf('_');
      const channel = key.slice(0, separator) as Channel;
      const metric = key.slice(separator + 1) as PivotMetric;

      return [
        key,
        sourceRows
          .filter((row) => row.channel === channel)
          .reduce((sum, row) => sum + row[metric], 0),
      ];
    }),
  ) as Record<PivotValueKey, number>;

  return {
    id: region,
    region,
    ...pivotValues,
    total_orders: sourceRows.reduce((sum, row) => sum + row.orders, 0),
    total_revenue: sourceRows.reduce((sum, row) => sum + row.revenue, 0),
  };
});

const formatCurrency = (value: number) =>
  value.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

const formatInteger = (value: number) => value.toLocaleString();

const metricColumn = (
  channel: Channel | 'total',
  metric: PivotMetric,
): CubeDataTableColumn<CrossTabRow> => ({
  key: `${channel}_${metric}`,
  title: metric === 'orders' ? 'Orders' : 'Revenue',
  dataType: 'number',
  minWidth: metric === 'orders' ? 115 : 140,
  isSortable: true,
  format: metric === 'orders' ? formatInteger : formatCurrency,
});

const CROSS_TAB_COLUMNS: CubeDataTableColumnDefinition<CrossTabRow>[] = [
  {
    key: 'region',
    title: 'Region',
    minWidth: 150,
    pin: 'start',
    isSortable: true,
  },
  ...CHANNELS.map((channel) => ({
    key: channel,
    title: channel[0].toUpperCase() + channel.slice(1),
    children: [
      metricColumn(channel, 'orders'),
      metricColumn(channel, 'revenue'),
    ],
  })),
  {
    key: 'total',
    title: 'Total',
    children: [
      {
        ...metricColumn('total', 'orders'),
        color: 'note',
      },
      {
        ...metricColumn('total', 'revenue'),
        color: 'note',
      },
    ],
  },
];

const CROSS_TAB_TOTALS: CrossTabRow[] = [
  {
    id: 'grand-total',
    region: 'Grand total',
    ...(Object.fromEntries(
      PIVOT_VALUE_KEYS.map((key) => [
        key,
        CROSS_TAB_ROWS.reduce((sum, row) => sum + row[key], 0),
      ]),
    ) as Record<PivotValueKey, number>),
    total_orders: CROSS_TAB_ROWS.reduce(
      (sum, row) => sum + row.total_orders,
      0,
    ),
    total_revenue: CROSS_TAB_ROWS.reduce(
      (sum, row) => sum + row.total_revenue,
      0,
    ),
  },
];

const meta: Meta<typeof DataTable> = {
  title: 'Data/DataTable',
  component: DataTable,
  args: {
    data: ROWS,
    columns: COLUMNS,
    ariaLabel: 'Query results',
    shape: 'card',
    // Bounded from the meta so every story is, the way Cloud embeds these:
    // a result grid always lives in a pane with a height. An unbounded one
    // sizes to its content, which for a full page of rows is a wall of table
    // and takes the scroller — and the sticky header — out of the picture.
    height: '420px',
  },
  parameters: { layout: 'padded' },
  argTypes: {
    data: { control: { type: null } },
    columns: { control: { type: null } },
    rowSize: {
      control: 'radio',
      options: ['small', 'medium', 'large'],
      description: 'Row height: 28px / 32px / 40px.',
    },
    isAutoHeight: {
      control: 'boolean',
      description:
        'Shrink-wrap the frame to its rows instead of filling a flex pane.',
      table: { defaultValue: { summary: 'false' } },
    },
    isColumnReorderable: {
      control: 'boolean',
      description: 'Drag column headers sideways to reorder them.',
      table: { defaultValue: { summary: 'false' } },
    },
    columnContextMenu: {
      control: 'radio',
      options: [true, false, 'context-only'],
      description: "Where a column's `header.menu` is exposed.",
      table: { defaultValue: { summary: 'true' } },
    },
    onColumnMenuAction: {
      action: 'columnMenuAction',
      table: { category: 'Events' },
    },
    onColumnOrderChange: {
      action: 'columnOrderChange',
      table: { category: 'Events' },
    },
    apiRef: {
      control: { type: null },
      description: 'Filled with `scrollToCell` while the table is mounted.',
    },
    cellMenu: { control: { type: null } },
    onCellMenuAction: {
      action: 'cellMenuAction',
      table: { category: 'Events' },
    },
  },
};

export default meta;

type Story = StoryObj<typeof DataTable<ResultRow>>;
type PivotStory = StoryObj<typeof DataTable<CrossTabRow>>;

/**
 * The defaults are an analytical grid's rather than a list's: `t4` type, banded
 * rows, `small` density, and resizable columns. A `number` column right-aligns
 * and takes tabular figures, so digits line up down the column.
 */
export const Default: Story = {};

/**
 * Nested column definitions turn generated pivot values into real multi-row
 * headers. The rows are still an already-shaped result: the data/query layer
 * owns the pivot calculation while the table keeps sorting, resizing, cell
 * ranges and copy behavior generic.
 */
export const Pivot: PivotStory = {
  args: {
    data: CROSS_TAB_ROWS,
    columns: CROSS_TAB_COLUMNS,
    pinnedBottomRows: CROSS_TAB_TOTALS,
    paginationMode: 'off',
    ariaLabel: 'Orders and revenue by region and channel',
    isAutoHeight: true,
  },
};

/** Nested result rows retain DataTable's multi-sort and cell-range behavior. */
export const TreeRows: Story = {
  args: {
    data: TREE_ROWS,
    getRowChildren: (row) => (row as TreeResultRow).children,
    treeColumnKey: 'region',
    paginationMode: 'off',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole('button', { name: /^Expand Americas/ }),
    );

    await waitFor(() => {
      expect(canvas.getByText('North America')).toBeVisible();
      expect(
        canvas.getByRole('button', { name: /^Collapse Americas/ }),
      ).toBeVisible();
    });
  },
};

/**
 * Two ways to keep a group's label from being cut at its column.
 *
 * In the first table, `isFullWidthRow` turns a parent into one cell across every
 * column, holding the tree column's toggle and label. The label stays at the
 * start of the scrollport when the figures scroll sideways.
 *
 * In the second, the region column's `colSpan` covers the channel too, so the
 * group's subtotals stay beside the label, in their own columns.
 */
export const GroupRows: Story = {
  args: {
    data: GROUP_ROWS,
    getRowChildren: (row) => (row as TreeResultRow).children,
    defaultExpandedKeys: ['americas', 'emea'],
    paginationMode: 'off',
    isAutoHeight: true,
  },
  render: (args) => (
    <Flow gap="3x">
      <DataTable<ResultRow>
        {...args}
        ariaLabel="Groups"
        columns={PINNED_REGION_COLUMNS}
        isFullWidthRow={({ tree }) => !!tree?.hasChildren}
        width="560px"
      />
      <DataTable<ResultRow>
        {...args}
        ariaLabel="Groups with subtotals"
        columns={SPANNING_REGION_COLUMNS}
        width="860px"
      />
    </Flow>
  ),
};

/**
 * `isMergedWithPrevious` draws a column's cell across consecutive rows that
 * continue one group: the value shows once, the separators inside the run go,
 * and the run keeps its first row's band. Every row still holds its own value,
 * so a range copies it on each line and a screen reader reads it on each row.
 */
export const MergedCells: Story = {
  args: {
    data: MERGED_ROWS,
    columns: [
      {
        key: 'region',
        title: 'Region',
        minWidth: 140,
        isMergedWithPrevious: (row, previous) => row.region === previous.region,
      },
      {
        key: 'channel',
        title: 'Channel',
        minWidth: 120,
        isMergedWithPrevious: (row, previous) =>
          row.region === previous.region && row.channel === previous.channel,
      },
      ...COLUMNS.slice(2),
    ],
    paginationMode: 'off',
    isAutoHeight: true,
  },
};

/**
 * Sorting is **multi-column**, which is the main behavioural difference from
 * `ItemTable`. Click a second header and it joins the sort rather than
 * replacing it; each sorted column shows its position in the precedence.
 *
 * A column cycles `ascending → descending → unsorted` as usual, and dropping
 * one leaves the others in order.
 */
export const MultiColumnSort: Story = {
  render: (args) => {
    const [sorts, setSorts] = useState<CubeTableSort[]>([
      { columnKey: 'region', direction: 'asc' },
      { columnKey: 'revenue', direction: 'desc' },
    ]);

    return (
      <Flow gap="1x">
        <DataTable<ResultRow>
          {...args}
          columns={SORTABLE_COLUMNS}
          sorts={sorts}
          onSortsChange={setSorts}
        />
        <Text color="#dark-03">
          {sorts.length
            ? sorts
                .map(
                  (sort, index) =>
                    `${index + 1}. ${sort.columnKey} ${sort.direction}`,
                )
                .join(' · ')
            : 'unsorted'}
        </Text>
      </Flow>
    );
  },
};

/**
 * `pinnedTopRows` and `pinnedBottomRows` stick to the edges of the scroller
 * while the rest scrolls under them. They are ordinary rows as far as the
 * columns are concerned — the grid does not know what a total is, so a
 * subtotal, a grand total and a forecast are all just rows.
 */
export const PinnedTotals: Story = {
  args: { pinnedBottomRows: TOTALS, paginationMode: 'off' },
};

/**
 * Pagination and a pinned total together — the shape a paged query result
 * actually has.
 *
 * The total is not paged: it sits outside the page window, so it stays put as
 * you move through the pages and keeps summing the whole result rather than the
 * rows currently on screen. It is excluded from sorting for the same reason.
 *
 * `isCellSelectable` vetoes its label cell. `"Total"` is a caption for the row,
 * not a figure, so there is nothing useful to do with it selected — the cell is
 * inert, and a range that spans the column simply skips it and copies an empty
 * field in its place, keeping the block's shape.
 */
export const PaginatedWithTotals: Story = {
  args: {
    pinnedBottomRows: TOTALS,
    defaultPageSize: 25,
    pageSizeOptions: [25, 50, 100],
    isCellSelectable: ({ section, columnKey }) =>
      !(
        section === 'pinnedBottom' &&
        (columnKey === 'region' || columnKey === 'channel')
      ),
  },
};

/**
 * `showRowNumbers` puts a continuous count down the side. It stays continuous
 * across pages — row 101 is row 101, not row 1 of page two.
 */
export const RowNumbers: Story = {
  args: {
    showRowNumbers: true,
    defaultPageSize: 50,
    pageSizeOptions: [25, 50, 100],
  },
};

/**
 * The whole result at once. Above `virtualizeThreshold` a bounded grid
 * virtualizes on its own, so turning pagination off is a reasonable default for
 * a query result the user wants to scroll.
 */
export const Unpaginated: Story = {
  args: {
    paginationMode: 'off',
    showRowNumbers: true,
    pinnedBottomRows: TOTALS,
  },
};

/**
 * The same loading, empty and error states as `ItemTable`, since they come from
 * the shared renderer.
 */
export const States: Story = {
  render: (args) => (
    <Flow gap="4x">
      <DataTable<ResultRow> {...args} height="200px" data={[]} isLoading />
      <DataTable<ResultRow> {...args} height="200px" data={[]} />
      <DataTable<ResultRow>
        {...args}
        height="200px"
        data={[]}
        error="The query failed to run."
      />
    </Flow>
  ),
};

/**
 * A result grid is read by cell, so a cell is what you select. Click one,
 * shift-click or drag to grow a rectangle — or `Tab` into the grid and move with
 * the arrow keys, `Shift` to grow it — and `⌘/Ctrl+C` puts the block on the
 * clipboard as tab-separated values — which Excel and Sheets both paste as a
 * grid rather than as one run of text. `Escape` clears it.
 *
 * Pinned rows and the structural columns stay out of every range: a total is
 * not part of the block, and the row numbers are the grid's own furniture.
 */
export const CellSelection: Story = {
  render: (args) => {
    const [range, setRange] = useState<CubeTableCellRange | null>(null);

    return (
      <Flow gap="1x">
        <DataTable<ResultRow>
          {...args}
          pinnedBottomRows={TOTALS}
          paginationMode="off"
          selectedCellRange={range}
          onCellRangeChange={setRange}
        />
        <Text color="#dark-03">
          {range
            ? `${range.fromColumnKey}…${range.toColumnKey} × rows ${range.fromRowKey}…${range.toRowKey} — press ⌘/Ctrl+C to copy`
            : 'no cells selected'}
        </Text>
      </Flow>
    );
  },
};

/**
 * `scrollToCell` brings a cell into view from code: here from a button, in a
 * page from a link or a comment about one figure. It turns to the row's page,
 * scrolls past the pinned column and total, and says whether the cell is there,
 * so the page can act on it. The story then selects the cell; the call itself
 * leaves focus and the selection alone.
 */
export const ScrollToCell: Story = {
  render: (args) => {
    const apiRef = useRef<CubeDataTableApi>(null);
    const [range, setRange] = useState<CubeTableCellRange | null>(null);
    const [status, setStatus] = useState('Not scrolled yet');

    async function showCell(rowKey: string, columnKey: string) {
      const isInView = await apiRef.current?.scrollToCell(rowKey, columnKey);

      setStatus(isInView ? `${columnKey} of ${rowKey} is in view` : 'No cell');
      if (isInView)
        setRange({
          fromRowKey: rowKey,
          toRowKey: rowKey,
          fromColumnKey: columnKey,
          toColumnKey: columnKey,
        });
    }

    return (
      <Flow gap="1x" width="max 520px">
        <Space>
          <Button onPress={() => showCell('r187', 'conversion')}>
            Show the conversion of r187
          </Button>
          <Button onPress={() => showCell('r3', 'channel')}>
            Show the channel of r3
          </Button>
        </Space>
        <DataTable<ResultRow>
          {...args}
          apiRef={apiRef}
          columns={PINNED_REGION_COLUMNS}
          pinnedBottomRows={TOTALS}
          selectedCellRange={range}
          onCellRangeChange={setRange}
        />
        <Text role="status" color="#dark-03">
          {status}
        </Text>
      </Flow>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole('button', { name: 'Show the conversion of r187' }),
    );
    await canvas.findByText('conversion of r187 is in view');
  },
  // The story is about the call. At rest it is the grid with a total and pages
  // that `PaginatedWithTotals` photographs.
  parameters: NO_SNAPSHOT,
};

/**
 * A menu for the cell under the pointer or the keyboard. Click a selected cell,
 * right-click any cell, long-press it on a touch screen, or press `Shift`+`F10`
 * on the active one.
 *
 * Like a column menu, the contents are the consumer's: `cellMenu` receives the
 * cell, plus the selected range when the cell is one of several selected, and
 * the pressed key comes back through `onCellMenuAction`. A right-click inside
 * the range keeps it, so a menu item can act on the whole block. On a touch
 * screen, where a long press belongs to the menu, `Copy` stands in for the
 * browser's text selection.
 */
export const CellMenu: Story = {
  render: (args) => {
    const [log, setLog] = useState<string | null>(null);
    const describe = ({
      columnKey,
      rowKey,
      range,
    }: CubeTableCellMenuContext<ResultRow>) =>
      range
        ? `${range.fromColumnKey}…${range.toColumnKey} × rows ${range.fromRowKey}…${range.toRowKey}`
        : `${columnKey} of ${String(rowKey)}`;

    return (
      <Flow gap="1x">
        <DataTable<ResultRow>
          {...args}
          paginationMode="off"
          cellMenu={({ range }) => (
            <>
              <Menu.Item key="copy">
                {range ? 'Copy range' : 'Copy value'}
              </Menu.Item>
              <Menu.Item key="filter">Filter by this value</Menu.Item>
            </>
          )}
          onCellMenuAction={(action, ctx) =>
            setLog(`${action} → ${describe(ctx)}`)
          }
        />
        <Text color="#dark-03">{log ?? 'No action yet'}</Text>
      </Flow>
    );
  },
  // At rest this is the same grid as `CellSelection`; the menu only mounts on
  // an interaction, and `ColumnMenu` already photographs the same `Menu`.
  parameters: NO_SNAPSHOT,
};

/**
 * A column menu, opened from the `⋮` in the header, by right-click, or with
 * `Shift`+`F10`.
 *
 * The contents are the consumer's — the grid mounts an opaque node and reports
 * the pressed key back, which is what keeps Cube vocabulary out of the kit.
 * Sorting is the exception: it is the one thing the table itself can do, so
 * `columnSortMenu()` returns ready-made `sort-asc` / `sort-desc` / `clear-sort`
 * items that the table labels, disables when they would do nothing, and applies.
 *
 * `pin` and `hide` below are ordinary keys the grid understands nothing about.
 */
export const ColumnMenu: Story = {
  render: (args) => {
    const [log, setLog] = useState<string | null>(null);
    const columns = useMemo(
      () =>
        SORTABLE_COLUMNS.map((column) => ({
          ...column,
          header: {
            ...(column.key === 'region'
              ? { description: 'Where the order shipped from' }
              : null),
            menu: (
              <>
                {columnSortMenu()}
                <Menu.Item key="pin">Pin column</Menu.Item>
                <Menu.Item key="hide">Hide column</Menu.Item>
              </>
            ),
          },
        })),
      [],
    );

    return (
      <Flow gap="1x">
        <DataTable<ResultRow>
          {...args}
          columns={columns}
          onColumnMenuAction={(action, columnKey) =>
            setLog(`${action} → ${columnKey}`)
          }
        />
        <Text color="#dark-03">{log ?? 'No action yet'}</Text>
      </Flow>
    );
  },
};

/**
 * Drag a column header sideways to move it, or press `Alt` + `←` / `→` with a
 * header focused.
 *
 * Clicking still sorts — a native drag needs movement and a click does not — and
 * the resize handle on the trailing edge still resizes.
 *
 * Structural and pinned columns stay put: `pin` is already the ordering
 * authority for a pinned column, so `region` below cannot be moved and neither
 * can the row-number ruler. `channel` opts out with `isReorderable: false` while
 * everything else moves around it.
 */
export const ColumnReordering: Story = {
  render: (args) => {
    const [order, setOrder] = useState<string[] | undefined>();
    // Two columns deliberately opt out, by the two different routes. Their
    // titles say so: the prose above only renders in Docs mode, and a header
    // that silently refuses to move reads as a bug rather than a demo.
    const columns = useMemo(
      () =>
        SORTABLE_COLUMNS.map((column) =>
          column.key === 'region'
            ? {
                ...column,
                title: 'Region (pinned)',
                pin: 'start' as const,
              }
            : column.key === 'channel'
              ? {
                  ...column,
                  title: 'Channel (locked)',
                  isReorderable: false,
                }
              : column,
        ),
      [],
    );

    return (
      <Flow gap="1x">
        <DataTable<ResultRow>
          {...args}
          isColumnReorderable
          showRowNumbers
          columns={columns}
          columnOrder={order}
          onColumnOrderChange={setOrder}
        />
        <Text color="#dark-03">{order?.join(' · ') ?? 'source order'}</Text>
      </Flow>
    );
  },
  beforeEach: endKeyboardDragAfterStory,
  // The snapshot shows what exists only in a keyboard drag: the header held,
  // and the line where it would land.
  play: async ({ canvasElement }) => {
    await holdWithKeyboard(
      await within(canvasElement).findByRole('columnheader', {
        name: 'Orders',
      }),
      // Enter sorts, so Alt+Enter picks it up.
      '{Alt>}{Enter}{/Alt}',
    );
  },
};

/**
 * With a `storageKey`, the column layout a user arranges by hand — order *and*
 * widths — survives a reload. Drag a header, drag a resize handle, then refresh
 * the preview.
 *
 * Only uncontrolled state is stored: a controlled `columnOrder` belongs to the
 * page, and persisting it would fight the page's own source of truth.
 *
 * This story really does write to `localStorage`, so it will remember whatever
 * you do to it — hence the reset button, which is not part of the feature.
 */
export const PersistedColumnLayout: Story = {
  render: (args) => {
    // Remounts the table, so it re-reads storage: `useTableStorage` snapshots
    // at mount on purpose, so a second table sharing the key cannot yank this
    // one's layout mid-session.
    const [instance, setInstance] = useState(0);

    return (
      <Flow gap="1x">
        <DataTable<ResultRow>
          {...args}
          key={instance}
          isColumnReorderable
          storageKey={STORAGE_KEY}
        />
        <Space placeItems="center start">
          <Button
            size="small"
            onPress={() => {
              window.localStorage.removeItem(
                `cube-ui-kit:table:${STORAGE_KEY}`,
              );
              setInstance((n) => n + 1);
            }}
          >
            Reset stored layout
          </Button>
          <Text color="#dark-03">
            Drag a header or a resize handle, then reload the preview.
          </Text>
        </Space>
      </Flow>
    );
  },
};

/**
 * `column.color` tints a whole column — header, cells and pinned totals.
 *
 * A palette theme name (`'success'`, `'note'`, …) is the cheap form. Any CSS
 * colour works too: only its hue and saturation are kept, and the tone ramp plus
 * an AA/AAA text floor are re-solved per scheme by Glaze. Flip the toolbar to
 * dark or high contrast and every column stays readable — which is the point,
 * and the thing hand-picked hex pairs get wrong.
 *
 * Row banding survives inside a tinted column: the tint carries its own band one
 * tone step away, so the stripe still reads down the column.
 */
export const ColumnColors: Story = {
  args: {
    pinnedBottomRows: TOTALS,
    paginationMode: 'off',
    columns: COLUMNS.map((column) =>
      column.key === 'orders'
        ? { ...column, color: 'note' as const }
        : column.key === 'revenue'
          ? { ...column, color: 'success' as const }
          : column.key === 'conversion'
            ? { ...column, color: '#0ea5e9' }
            : column,
    ),
  },
};

/**
 * `colorScope` narrows what the colour reaches — here the headers are tinted and
 * the cells below them stay neutral.
 */
export const ColumnColorScope: Story = {
  args: {
    columns: COLUMNS.map((column) =>
      column.key === 'orders'
        ? { ...column, color: 'note' as const, colorScope: ['header'] as const }
        : column.key === 'revenue'
          ? {
              ...column,
              color: 'success' as const,
              colorScope: ['header'] as const,
            }
          : column,
    ),
  },
};

/**
 * `rowSize` sets the row height to a named step — `small` 28px, `medium` 32px,
 * `large` 40px — without touching the header, which keeps answering to `size`.
 *
 * Unset, the height comes from `size` as it always did; at this table's default
 * that is the same 32px `medium` gives. Reach for `rowHeight` when none of the
 * three is the answer.
 */
export const RowSize: Story = {
  render: (args) => (
    <Flow gap="2x">
      {(['small', 'medium', 'large'] as const).map((rowSize) => (
        <Flow key={rowSize} gap=".5x">
          <Text preset="t3m">
            {rowSize} — {{ small: 28, medium: 32, large: 40 }[rowSize]}px
          </Text>
          <DataTable<ResultRow>
            {...args}
            // Overrides the meta's `height`. An unbounded table sizes to its
            // content, so each one here is exactly its header plus five rows —
            // which is the only way the three are comparable. A fixed height
            // pads the short one with dead space and scrolls the tall one.
            height={undefined}
            rowSize={rowSize}
            paginationMode="off"
            data={ROWS.slice(0, 5)}
          />
        </Flow>
      ))}
    </Flow>
  ),
};

/**
 * `width: 'content'` makes a column as wide as its header and its widest
 * rendered cell, within its `minWidth` and `maxWidth`, and the other columns
 * share what is left. It is measured when the data or the columns change, not
 * while scrolling or on a client-side page change or sort.
 *
 * Double-click a resize handle, or press Enter on it, to fit any column the
 * same way. The fit is reported through `onColumnResize`, as a drag is.
 */
export const ContentWidth: Story = {
  args: {
    paginationMode: 'off',
    columns: COLUMNS.map((column) =>
      column.key === 'conversion'
        ? column
        : { ...column, width: 'content', minWidth: undefined },
    ),
  },
};

/**
 * `isHeaderWrapped` wraps header labels at word boundaries. Each header row,
 * group rows included, grows to its tallest label, with `headerHeight` as the
 * minimum, and the pinned-top total sticks under the grown header. One long
 * word that still does not fit is cut and keeps its tooltip.
 */
export const WrappedHeaders: Story = {
  args: {
    isHeaderWrapped: true,
    paginationMode: 'off',
    pinnedTopRows: TOTALS,
    columns: [
      { key: 'region', title: 'Region of the account', width: 120 },
      {
        key: 'activity',
        title: 'Activity across every acquisition channel',
        children: [
          { ...COLUMNS[1], title: 'Acquisition channel', minWidth: 110 },
          { ...COLUMNS[2], title: 'Number of completed orders', minWidth: 110 },
        ],
      },
      { ...COLUMNS[3], title: 'Gross revenue before refunds', minWidth: 120 },
      { ...COLUMNS[4], title: 'Conversionrateoverall', minWidth: 110 },
    ],
  },
};

/**
 * The layout Cube Cloud's query results panel uses.
 *
 * Three things make it, none of them special-cased in the component:
 *
 * - **Pagination off, slots instead.** `paginationMode="off"` leaves the footer
 *   with nothing but `footerStart` / `footerEnd`, so the row count and a "load
 *   the rest" affordance sit where the pager would have been. The footer renders
 *   whenever any slot has content, so it survives the pager going away.
 * - **A tighter footer.** `footerStyles={{ padding: '.5x' }}` — the default is
 *   sized for the pager's controls, and without them it reads as too much air.
 * - **The column's type in its header.** `header.icon` is just a slot, so the
 *   time/string/number marks are the consumer's vocabulary rather than the
 *   kit's: nothing in `TableBase`, `ItemTable` or `DataTable` knows what a dimension is.
 */
export const QueryResultsLayout: Story = {
  render: (args) => (
    <DataTable<ResultRow>
      {...args}
      showRowNumbers
      paginationMode="off"
      rowSize="small"
      columns={[
        {
          key: 'region',
          title: 'created_at_month',
          minWidth: 180,
          header: { icon: <TimeIcon /> },
        },
        {
          key: 'channel',
          title: 'status',
          minWidth: 140,
          header: { icon: <StringIcon /> },
        },
        {
          key: 'orders',
          title: 'order_count',
          dataType: 'number',
          minWidth: 140,
          header: { icon: <NumberIcon /> },
          format: (value) => value.toLocaleString(),
        },
        {
          key: 'revenue',
          title: 'revenue',
          dataType: 'number',
          minWidth: 140,
          header: { icon: <NumberIcon /> },
          format: (value) => value.toLocaleString(),
        },
      ]}
      footerStyles={{ padding: '.5x' }}
      footerStart={
        <Space gap=".5x">
          <Button
            type="neutral"
            size="xsmall"
            icon={<ThumbsUpIcon />}
            aria-label="Good result"
          />
          <Button
            type="neutral"
            size="xsmall"
            icon={<ThumbsDownIcon />}
            aria-label="Bad result"
          />
        </Space>
      }
      footerEnd={
        <Space placeItems="center">
          <Text color="#dark-03" preset="t4">
            showing {ROWS.length} out of 649 total rows
          </Text>
          <Button size="xsmall" icon={<ReloadIcon />}>
            Load All Results
          </Button>
        </Space>
      }
    />
  ),
};
