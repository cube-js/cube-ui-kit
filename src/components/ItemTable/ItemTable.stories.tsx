import { IconFilter, IconStar, IconStarFilled } from '@tabler/icons-react';
import { tasty } from '@tenphi/tasty';
import isChromatic from 'chromatic/isChromatic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isTextDropItem, useDrop } from 'react-aria';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DatabaseIcon } from '../../icons/DatabaseIcon';
import { FolderIcon } from '../../icons/FolderIcon';
import { FolderOpenIcon } from '../../icons/FolderOpenIcon';
import { PlayIcon } from '../../icons/PlayIcon';
import { PlusIcon } from '../../icons/PlusIcon';
import { ReloadIcon } from '../../icons/ReloadIcon';
import { UserIcon } from '../../icons/UserIcon';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import {
  endKeyboardDragAfterStory,
  holdWithKeyboard,
  waitForOverlay,
  waitForTransitions,
} from '../../stories/interactions';
import { Avatar } from '../Avatar/Avatar';
import { Block } from '../Block/Block';
import { Button } from '../Button/Button';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { Flex } from '../Flex/Flex';
import { Flow } from '../Flow/Flow';
import { Item } from '../Item/Item';
import { ItemAction } from '../ItemAction/ItemAction';
import { Menu } from '../Menu/Menu';
import { SearchInput } from '../SearchInput/SearchInput';
import { Space } from '../Space/Space';
import { Tag } from '../Tag/Tag';
import { Text } from '../Text/Text';
import { TextItem } from '../TextItem/TextItem';

import { ItemTable } from './ItemTable';

import type { Key } from '@react-types/shared';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import type { CubeCommandMenuProps } from '../CommandMenu/CommandMenu';
import type { CubeTableSort } from '../TableBase/types';
import type { CubeItemTableColumn, CubeTableBulkAction } from './types';

interface Deployment {
  id: string;
  name: string;
  status: 'running' | 'stopped' | 'failed';
  owner: { name: string; email: string };
  region: string;
  queries: number;
}

type TreeDeployment = Deployment & { children?: TreeDeployment[] };

const DEPLOYMENTS: Deployment[] = [
  {
    id: 'd1',
    name: 'analytics-prod',
    status: 'running',
    owner: { name: 'Ada Lovelace', email: 'ada@cube.dev' },
    region: 'us-east-1',
    queries: 128_402,
  },
  {
    id: 'd2',
    name: 'analytics-staging',
    status: 'stopped',
    owner: { name: 'Grace Hopper', email: 'grace@cube.dev' },
    region: 'us-west-2',
    queries: 4_182,
  },
  {
    id: 'd3',
    name: 'billing-etl',
    status: 'failed',
    owner: { name: 'Alan Turing', email: 'alan@cube.dev' },
    region: 'eu-central-1',
    queries: 91,
  },
  {
    id: 'd4',
    name: 'growth-marts',
    status: 'running',
    owner: { name: 'Katherine Johnson', email: 'katherine@cube.dev' },
    region: 'eu-west-1',
    queries: 55_910,
  },
  {
    id: 'd5',
    name: 'ml-features',
    status: 'running',
    owner: { name: 'Barbara Liskov', email: 'barbara@cube.dev' },
    region: 'ap-south-1',
    queries: 12_004,
  },
];

const TREE_DEPLOYMENTS: TreeDeployment[] = [
  {
    ...DEPLOYMENTS[0],
    id: 'production',
    name: 'Production',
    children: [
      {
        ...DEPLOYMENTS[1],
        id: 'analytics',
        name: 'Analytics',
        children: [
          { ...DEPLOYMENTS[2], id: 'billing', name: 'Billing pipeline' },
        ],
      },
      { ...DEPLOYMENTS[3], id: 'growth', name: 'Growth marts' },
    ],
  },
  { ...DEPLOYMENTS[4], id: 'sandbox', name: 'Sandbox' },
];

const STATUS_THEME = {
  running: 'success',
  stopped: 'default',
  failed: 'danger',
} as const;

/** Distinct values, the way a real filter's options come from the data. */
const REGIONS = [...new Set(DEPLOYMENTS.map((d) => d.region))].sort();
const STATUSES = [...new Set(DEPLOYMENTS.map((d) => d.status))];

const COLUMNS: CubeItemTableColumn<Deployment>[] = [
  {
    key: 'name',
    title: 'Name',
    isRowHeader: true,
    flex: 2,
    header: { icon: <DatabaseIcon /> },
  },
  {
    key: 'status',
    title: 'Status',
    width: 140,
    render: (value: Deployment['status']) => (
      <Tag theme={STATUS_THEME[value]}>{value}</Tag>
    ),
  },
  {
    // Dot notation reads a nested path without a `getValue` closure.
    key: 'owner.name',
    title: 'Owner',
    header: { icon: <UserIcon /> },
  },
  { key: 'region', title: 'Region', width: 160 },
  {
    key: 'queries',
    title: 'Queries',
    width: 140,
    align: 'end',
    format: (value: number) => value.toLocaleString('en-US'),
  },
];

/**
 * `COLUMNS` with every column opted in.
 *
 * Only the sorting stories use this. Everything else shows the component's real
 * default — inert headers, no hover — because sorting is opt in per column and a
 * shared fixture that quietly turns it on misrepresents every story built on it.
 */
const SORTABLE_COLUMNS: CubeItemTableColumn<Deployment>[] = COLUMNS.map(
  (column) => ({ ...column, isSortable: true }),
);

const meta = {
  title: 'Data/ItemTable',
  component: ItemTable,
  parameters: { layout: 'padded' },
  args: {
    data: DEPLOYMENTS,
    columns: COLUMNS,
    ariaLabel: 'Deployments',
  },
  argTypes: {
    sections: {
      control: { type: null },
      description:
        'Ordered key/title captions for flat record sections. Empty sections are omitted.',
    },
    getSectionKey: {
      control: { type: null },
      description: 'Assigns each record to one declared section key.',
    },
    /* Content */
    data: {
      control: { type: null },
      description: 'The rows to render',
      table: { type: { summary: 'T[]' } },
    },
    columns: {
      control: { type: null },
      description: 'Column definitions',
      table: { type: { summary: 'CubeItemTableColumn<T>[]' } },
    },
    rowKey: {
      control: 'text',
      description: 'Property used as the row key',
      table: {
        defaultValue: { summary: 'id' },
        type: { summary: 'string' },
      },
    },

    /* Presentation */
    shape: {
      control: 'radio',
      options: ['plain', 'card'],
      table: {
        defaultValue: { summary: 'plain' },
        type: { summary: "'plain' | 'card'" },
      },
    },
    size: {
      control: 'radio',
      options: ['xsmall', 'small', 'medium', 'large', 'xlarge'],
      table: {
        defaultValue: { summary: 'medium' },
        type: { summary: 'SizeName' },
      },
    },
    rowHeight: {
      control: 'number',
      description: 'Row height in px. Defaults to the height implied by `size`',
      table: { type: { summary: 'number' } },
    },
    headerHeight: {
      control: 'number',
      table: { type: { summary: 'number' } },
    },
    isStriped: {
      control: 'boolean',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    isHeaderHidden: {
      control: 'boolean',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    isHeaderSticky: {
      control: 'boolean',
      table: {
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    isAutoHeight: {
      control: 'boolean',
      description:
        'Shrink-wrap the frame to its rows instead of filling a flex pane.',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },

    /* State */
    isLoading: {
      control: 'boolean',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    skeletonRowCount: {
      control: 'number',
      table: {
        defaultValue: { summary: '6' },
        type: { summary: 'number' },
      },
    },
    emptyLabel: {
      control: 'text',
      description: 'Shown when there is nothing at all',
      table: { type: { summary: 'ReactNode' } },
    },
    noResultsLabel: {
      control: 'text',
      description: 'Shown instead of `emptyLabel` when a filter is active',
      table: { type: { summary: 'ReactNode' } },
    },
    error: {
      control: 'text',
      description: 'Takes precedence over both labels',
      table: { type: { summary: 'ReactNode' } },
    },

    /* Sorting */
    sortMode: {
      control: 'radio',
      options: ['client', 'server', 'off'],
      description: 'Who does the sorting',
      table: {
        defaultValue: { summary: "'client' when any column is sortable" },
        type: { summary: "'client' | 'server' | 'off'" },
      },
    },
    sort: {
      control: { type: null },
      description: 'Controlled sort state',
      table: { type: { summary: 'CubeTableSort | null' } },
    },
    defaultSort: {
      control: { type: null },
      description: 'Initial sort for uncontrolled usage',
      table: { type: { summary: 'CubeTableSort | null' } },
    },

    /* Toolbar */
    toolbarSize: {
      control: 'radio',
      options: ['small', 'medium'],
      description:
        "Size of the toolbar's own controls: the search, refresh and the bulk bar placed in the toolbar",
      table: {
        defaultValue: { summary: 'small' },
        type: { summary: "'small' | 'medium'" },
      },
    },

    /* Drag and drop */
    getRowDragData: {
      control: { type: null },
      description:
        'Drag types a dragged row carries for a drop target outside the table, beside its `text/plain`',
      table: { type: { summary: '(row: T) => Record<string, string>' } },
    },
    isRowDraggable: {
      control: { type: null },
      description:
        'Which rows can be dragged, by the pointer or the keyboard. Turns no drag on by itself',
      table: {
        defaultValue: { summary: 'every enabled row' },
        type: { summary: '(row: T) => boolean' },
      },
    },

    /* Events */
    onSortChange: { action: 'sortChange', table: { category: 'Events' } },
  },
} satisfies Meta<typeof ItemTable<Deployment>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** One column model and one scroller, with captions outside the record model. */
export const Sections: Story = {
  args: {
    shape: 'card',
    paginationMode: 'off',
    selectionMode: 'multiple',
    sections: [
      { key: 'favorites', title: 'Favorites' },
      { key: 'other', title: 'Other items' },
    ],
    getSectionKey: (row) =>
      row.id === 'd1' || row.id === 'd3' ? 'favorites' : 'other',
  },
};

/**
 * Nested source rows opt into a native treegrid. The disclosure is independent
 * from row activation, and multiple selection cascades through descendants.
 */
export const TreeRows: Story = {
  args: {
    data: TREE_DEPLOYMENTS,
    getRowChildren: (row) => (row as TreeDeployment).children,
    treeColumnKey: 'name',
    selectionMode: 'multiple',
    paginationMode: 'off',
    shape: 'card',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole('button', { name: /^Expand Production/ }),
    );

    await waitFor(() => {
      expect(canvas.getByText('Analytics')).toBeVisible();
      expect(
        canvas.getByRole('button', { name: /^Collapse Production/ }),
      ).toBeVisible();
    });
  },
};

/**
 * The default `shape="plain"` has no frame, so its toolbar and footer sit on the
 * page, here a `#surface-2` one. `shape="card"` frames the table, `isStriped`
 * bands the rows, and `size` drives both row and header height.
 */
export const Appearance: Story = {
  render: (args) => (
    <Flow gap="4x">
      <Block fill="#surface-2" padding="2x">
        <ItemTable
          {...args}
          isSearchable
          actions={
            <Button type="outline-2" size="small" icon={<PlusIcon />}>
              Create
            </Button>
          }
        />
      </Block>
      <ItemTable {...args} shape="card" />
      <ItemTable {...args} shape="card" isStriped />
      <ItemTable {...args} shape="card" size="small" />
      <ItemTable {...args} shape="card" isHeaderHidden />
    </Flow>
  ),
};

/**
 * The four states a table can be in besides "has rows". `isFiltered` is what
 * separates "no matches" from "nothing exists" — the built-in search sets it
 * automatically.
 */
export const States: Story = {
  render: (args) => (
    <Flow gap="4x">
      <ItemTable {...args} shape="card" data={[]} isLoading />
      <ItemTable {...args} shape="card" data={[]} />
      <ItemTable
        {...args}
        shape="card"
        data={[]}
        isFiltered
        noResultsLabel="No deployments match “etl”"
      />
      <ItemTable
        {...args}
        shape="card"
        data={[]}
        error="Could not load deployments."
      />
    </Flow>
  ),
};

/** Roughly a real query over the wire — long enough to see, short enough to use. */
const LATENCY = 700;

/**
 * Stands in for a query: every dependency change re-fetches, and the result
 * lands one `LATENCY` later.
 *
 * The delay is the point. Without it a server story is indistinguishable from a
 * client one, and the window where the table still holds the *previous* answer —
 * which is what `loadingIndicator` governs — never appears.
 */
function useServerQuery<T>(compute: () => T, deps: unknown[]) {
  const [data, setData] = useState(compute);
  const [isLoading, setIsLoading] = useState(false);
  // `useState` already holds the answer for the first dependencies, so the
  // first round trip starts when they change. Simulating one on mount too left
  // every story loading for its first `LATENCY`, and whether Chromatic or
  // `pnpm diagnostics:a11y` caught the table loading or loaded was down to
  // timing. Compared by value rather than flagged once, so Strict Mode's
  // second effect run does not start it either.
  const answered = useRef(deps);

  useEffect(() => {
    if (deps.every((dep, i) => Object.is(dep, answered.current[i]))) return;
    answered.current = deps;
    setIsLoading(true);

    const timer = setTimeout(() => {
      setData(compute());
      setIsLoading(false);
    }, LATENCY);

    // A newer request supersedes the one in flight, so the table never shows
    // the answer to a question the user has already moved on from.
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller passes the dependency list
  }, deps);

  return { data, isLoading };
}

/**
 * Click a header to cycle `ascending → descending → unsorted`. Client mode
 * reorders with a locale-aware collator, and a column with `format` sorts the
 * way it reads.
 *
 * `sortMode="server"` never reorders — the second table owns its data and
 * re-sorts on `onSortChange`, over a 700ms round trip. The header shows
 * the new direction immediately while the rows lag behind it.
 */
/**
 * Sorting is **opt in, per column** — this is what a table looks like without it.
 *
 * No column sets `isSortable`, so no header is clickable and none takes a tab
 * stop. `sortMode="client"` still orders the rows, so the list arrives in the
 * order you asked for and the user cannot disturb it. Most lists want exactly
 * this: the order is a property of the data, not a control.
 *
 * The sorted column keeps `aria-sort`, so the order is announced even though the
 * header cannot be operated. It is deliberately not drawn — the arrow belongs to
 * the clickable affordance — so `Name` carries its own `↑` through
 * `header.suffix` to show how you would mark it.
 *
 * Rows already in the right order need none of this: pass them and set nothing.
 */
export const FixedSort: Story = {
  args: {
    // `COLUMNS` as-is — no column opts in. Compare with `Sorting` below, which
    // uses `SORTABLE_COLUMNS`.
    columns: COLUMNS.map((column) =>
      column.key === 'name'
        ? { ...column, header: { suffix: <Text color="#dark-04">↑</Text> } }
        : column,
    ),
    sortMode: 'client',
    sort: { columnKey: 'name', direction: 'asc' },
  },
};

export const Sorting: Story = {
  render: (args) => {
    const [sort, setSort] = useState<CubeTableSort | null>({
      columnKey: 'name',
      direction: 'asc',
    });

    const { data: rows, isLoading } = useServerQuery(() => {
      if (!sort) return DEPLOYMENTS;

      const direction = sort.direction === 'asc' ? 1 : -1;
      const read = (row: Deployment) =>
        sort.columnKey === 'owner.name'
          ? row.owner.name
          : (row[sort.columnKey as keyof Deployment] as string | number);

      return [...DEPLOYMENTS].sort((a, b) => {
        const left = read(a);
        const right = read(b);

        return left === right ? 0 : (left < right ? -1 : 1) * direction;
      });
    }, [sort]);

    return (
      <Flow gap="4x">
        <ItemTable
          {...args}
          shape="card"
          columns={SORTABLE_COLUMNS}
          defaultSort={{ columnKey: 'queries', direction: 'desc' }}
        />
        <ItemTable
          {...args}
          shape="card"
          columns={SORTABLE_COLUMNS}
          data={rows}
          isLoading={isLoading}
          sortMode="server"
          sort={sort}
          onSortChange={setSort}
        />
      </Flow>
    );
  },
};

const headerActionColumns = (autoHideActions: boolean) =>
  SORTABLE_COLUMNS.filter((column) =>
    ['name', 'region', 'queries'].includes(String(column.key)),
  ).map((column): CubeItemTableColumn<Deployment> => ({
    ...column,
    width: column.key === 'name' ? undefined : 240,
    align: column.key === 'region' ? 'center' : column.align,
    header: {
      ...column.header,
      actions: (
        <ItemAction
          icon={<IconFilter />}
          aria-label={`Filter by ${column.title}`}
        />
      ),
      menu: (
        <>
          <Menu.Item key="pin">Pin column</Menu.Item>
          <Menu.Item key="hide">Hide column</Menu.Item>
        </>
      ),
      autoHideActions,
    },
  }));

/**
 * `header.actions` and the column menu's `⋮` sit at the cell's end, whatever
 * the column's `align`, as in `Item`. A centred title stays centred, and an
 * end-aligned one sits before them.
 *
 * The first table shows them at rest (`autoHideActions: false`), so it shows
 * where they sit. The second hides them, as by default: hover a header or
 * focus it from the keyboard to show its actions. Hidden, they keep their room
 * in the start and centred columns; in the end-aligned one they take none, so
 * its title is flush with its values at rest and gives way as they show.
 *
 * The snapshot focuses the second table's Queries header, with no pointer
 * interaction before it, so the focus is visible (`:focus-visible`) as from
 * the keyboard, and it shows that title moved aside. It doesn't hover it: a
 * play function's synthetic pointer events never set CSS `:hover`.
 */
export const HeaderActions: Story = {
  args: {
    shape: 'card',
    defaultSort: { columnKey: 'queries', direction: 'desc' },
  },
  render: (args) => (
    <Flow gap="4x">
      <Flow gap="1x">
        <Text preset="t3">Shown at rest</Text>
        <ItemTable
          {...args}
          ariaLabel="Deployments, actions shown"
          columns={headerActionColumns(false)}
        />
      </Flow>
      <Flow gap="1x">
        <Text preset="t3">Shown on hover or keyboard focus</Text>
        <ItemTable
          {...args}
          ariaLabel="Deployments, actions on hover"
          columns={headerActionColumns(true)}
        />
      </Flow>
    </Flow>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = await canvas.findByRole('grid', {
      name: 'Deployments, actions on hover',
    });
    const header = within(table).getByRole('columnheader', { name: 'Queries' });
    const opacity = (name: string) =>
      getComputedStyle(
        within(table)
          .getByRole('button', { name })
          .closest('[data-element="Actions"]')!,
      ).opacity;

    header.focus();
    await waitFor(() => expect(header).toHaveFocus());
    await waitForTransitions(table);
    await waitFor(() => {
      expect(opacity('Filter by Queries')).toBe('1');
      expect(opacity('Filter by Region')).toBe('0');
    });
  },
};

/**
 * `isSearchable` puts the input in the toolbar and the table filters itself.
 * The matcher tests each column's **display text**, so a formatted column
 * matches what the user sees and a dotted key like `owner.name` is searchable.
 * `toolbarSize` sizes the search and refresh to match the filters and actions
 * beside them.
 */
export const Search: Story = {
  // Medium filters and actions, so the toolbar's own search and refresh
  // match them.
  args: { toolbarSize: 'medium' },
  render: (args) => {
    const [regions, setRegions] = useState<Key[]>([]);

    const rows = useMemo(
      () =>
        regions.length
          ? DEPLOYMENTS.filter((d) => regions.includes(d.region))
          : DEPLOYMENTS,
      [regions],
    );

    return (
      <ItemTable
        {...args}
        shape="card"
        data={rows}
        isSearchable
        // The built-in search sets `isFiltered` on its own; a filter the page
        // owns has to say so. Without it an empty result would claim "no
        // deployments exist" rather than "none match".
        isFiltered={regions.length > 0}
        searchPlaceholder="Search deployments..."
        noResultsLabel="No deployments match"
        filters={
          <FilterPicker
            aria-label="Filter by region"
            size={args.toolbarSize}
            selectionMode="multiple"
            placeholder="All regions"
            searchPlaceholder="Search regions..."
            selectedKeys={regions}
            onSelectionChange={(keys) => setRegions(keys as Key[])}
          >
            {REGIONS.map((region) => (
              <FilterPicker.Item key={region}>{region}</FilterPicker.Item>
            ))}
          </FilterPicker>
        }
        actions={
          <Button type="primary" size={args.toolbarSize} icon={<PlusIcon />}>
            Create
          </Button>
        }
        onRefresh={() => {}}
      />
    );
  },
};

/**
 * `searchMode="server"` reports the debounced term without filtering, and the
 * query does the work — here behind a 700ms round trip on top of the debounce.
 * The previous matches stay on screen, dimmed, rather than the table blanking
 * on every keystroke.
 */
export const ServerSearch: Story = {
  render: (args) => {
    const [term, setTerm] = useState('');

    const { data: rows, isLoading } = useServerQuery(() => {
      const q = term.trim().toLowerCase();

      return q
        ? DEPLOYMENTS.filter((d) => d.name.toLowerCase().includes(q))
        : DEPLOYMENTS;
    }, [term]);

    return (
      <ItemTable
        {...args}
        shape="card"
        data={rows}
        isLoading={isLoading}
        isSearchable
        searchMode="server"
        searchPlaceholder="Search the server..."
        searchValue={term}
        noResultsLabel={`Nothing on the server matches “${term}”`}
        onSearchChange={setTerm}
      />
    );
  },
};

/**
 * The input does not have to live in the table. `isSearchable={false}` hides the
 * built-in one while a controlled `searchValue` still drives the matcher — the
 * page-header pattern, as a first-class path rather than a workaround.
 *
 * The second table rebuilds the toolbar entirely; `ItemTable.Search` reads the
 * table's state from context, so the term still has one owner.
 */
export const CustomSearchPlacement: Story = {
  render: (args) => {
    const [term, setTerm] = useState('');
    const [status, setStatus] = useState<Key | null>(null);

    const byStatus = useMemo(
      () =>
        status ? DEPLOYMENTS.filter((d) => d.status === status) : DEPLOYMENTS,
      [status],
    );

    return (
      <Flow gap="4x">
        <Flow gap="1x">
          <Space placeContent="space-between" placeItems="center">
            <SearchInput
              isClearable
              aria-label="Search deployments"
              placeholder="Search from the page header..."
              value={term}
              width="max 320px"
              onChange={setTerm}
            />
            <Text color="#dark-03">{`${DEPLOYMENTS.length} total`}</Text>
          </Space>
          <ItemTable
            {...args}
            shape="card"
            isSearchable={false}
            searchValue={term}
            noResultsLabel="No deployments match"
          />
        </Flow>

        <ItemTable
          {...args}
          shape="card"
          data={byStatus}
          isSearchable
          isFiltered={status != null}
          searchPlaceholder="Quick find..."
          noResultsLabel="No deployments match"
          toolbar={
            <ItemTable.Toolbar
              isSearchable
              filters={
                <FilterPicker
                  isClearable
                  aria-label="Filter by status"
                  type="clear"
                  size="small"
                  placeholder="Status: any"
                  selectedKey={status}
                  onSelectionChange={(key) => setStatus(key as Key | null)}
                >
                  {STATUSES.map((value) => (
                    <FilterPicker.Item key={value}>{value}</FilterPicker.Item>
                  ))}
                </FilterPicker>
              }
              actions={<Button size="small">Export</Button>}
            />
          }
        />
      </Flow>
    );
  },
};

const MANY = Array.from({ length: 137 }, (_, i) => ({
  ...DEPLOYMENTS[i % DEPLOYMENTS.length],
  id: `row-${i}`,
  name: `deployment-${String(i + 1).padStart(3, '0')}`,
  queries: (i * 7919) % 200_000,
}));

/**
 * Pagination lives in the footer and is on by default. The page-size selector
 * appears whenever `pageSizeOptions` is set, and `summary` prints the localized
 * item range.
 */
export const Pagination_: Story = {
  name: 'Pagination',
  args: {
    shape: 'card',
    data: MANY,
    defaultPageSize: 5,
    pageSizeOptions: [5, 10, 20],
  },
};

/**
 * The footer has three named slots. `footerStart` is where Cloud's "Load all
 * results" button belongs — the thing that today needs a `MutationObserver` to
 * inject into ag-grid's paging panel, because Community has no status bar.
 */
export const FooterSlots: Story = {
  args: {
    shape: 'card',
    data: MANY,
    defaultPageSize: 5,
    pageSizeOptions: [5, 10, 20],
    footerStart: (
      // The footer's own controls are `xsmall`; a slot button should match them
      // rather than the toolbar above.
      <Button size="xsmall">Load all results</Button>
    ),
    footerCenter: <Text color="#dark-03">Partial result set</Text>,
  },
};

/**
 * `paginationMode="server"` never slices — it reflects `page` and reports
 * changes, and `total` comes from the query. Paging takes 700ms here, so the
 * pagination control and the rows are visibly out of step for a moment; that
 * gap is what `loadingIndicator` is about.
 */
export const ServerPagination: Story = {
  render: (args) => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(5);

    // Stands in for a query with LIMIT/OFFSET.
    const { data: rows, isLoading } = useServerQuery(
      () => MANY.slice((page - 1) * pageSize, page * pageSize),
      [page, pageSize],
    );

    return (
      <ItemTable
        {...args}
        shape="card"
        data={rows}
        isLoading={isLoading}
        paginationMode="server"
        page={page}
        pageSize={pageSize}
        total={MANY.length}
        pageSizeOptions={[5, 10, 20]}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    );
  },
};

/**
 * What the table does while a refresh is in flight over rows it already has.
 * Page through all four at once and watch them diverge:
 *
 * - **`line`** (default) — the previous page stays as it is, and a highlight
 *   sweeps along the header's bottom border, after 200ms, so a quick load
 *   shows nothing at all.
 * - **`overlay`** — the previous page stays readable and fully uncovered: the
 *   table fades, header included, and a band of lower opacity sweeps across
 *   it. Nothing moves and nothing is drawn on top, so the eye keeps its place
 *   and the table does not change height.
 * - **`skeleton`** — the previous page is discarded for placeholders. Honest
 *   that the rows are gone, but it flashes on every page, and a short page
 *   makes the table jump.
 * - **`none`** — no visuals at all beyond `aria-busy`. For pages that already
 *   show a top-level progress bar and do not want a second indicator.
 *
 * With no rows yet, `overlay` and `skeleton` both render skeleton rows — there
 * is nothing to keep — and `line` and `none` render an empty body rather than
 * flashing "No items" before the first response.
 */
export const LoadingBehavior: Story = {
  render: (args) => {
    const [page, setPage] = useState(1);
    const { data: rows, isLoading } = useServerQuery(
      () => MANY.slice((page - 1) * 5, page * 5),
      [page],
    );

    const shared = {
      ...args,
      shape: 'card',
      data: rows,
      isLoading,
      paginationMode: 'server',
      page,
      pageSize: 5,
      total: MANY.length,
      onPageChange: setPage,
    } as const;

    return (
      <Flow gap="4x">
        <ItemTable {...shared} footerStart={<Text>line</Text>} />
        <ItemTable
          {...shared}
          loadingIndicator="overlay"
          footerStart={<Text>overlay</Text>}
        />
        <ItemTable
          {...shared}
          loadingIndicator="skeleton"
          skeletonRowCount={5}
          footerStart={<Text>skeleton</Text>}
        />
        <ItemTable
          {...shared}
          loadingIndicator="none"
          footerStart={<Text>none</Text>}
        />
      </Flow>
    );
  },
};

/**
 * `selectionMode="multiple"` adds the checkbox column. Selection is keyed, so it
 * survives sorting, searching and paging — the same row stays selected wherever
 * it lands.
 *
 * Shift-click a checkbox to extend from the last one you touched.
 *
 * The ways a row can be special are deliberately distinct, and the last table
 * shows three of them at once (Drop Onto Row shows the fourth,
 * `isRowDraggable`):
 *
 * - **`disabledKeys`** — inert: not selectable, no row action, link or menu.
 *   The arrow keys still reach it, so a screen reader says it is disabled.
 * - **`isRowSelectable`** — fully interactive, only the checkbox is inert.
 *   `selectionTooltip` says why.
 * - **`getRowProps().isDimmed`** — purely visual, still selectable.
 */
export const Selection: Story = {
  render: (args) => {
    const [keys, setKeys] = useState<Key[] | 'all'>([]);

    return (
      <Flow gap="4x">
        <ItemTable
          {...args}
          shape="card"
          selectionMode="multiple"
          selectedKeys={keys}
          onSelectionChange={(next) => setKeys(next)}
          footerStart={
            <Text color="#dark-03">
              {keys === 'all'
                ? 'All deployments selected'
                : `${keys.length} selected`}
            </Text>
          }
        />

        <ItemTable
          {...args}
          shape="card"
          selectionMode="single"
          defaultSelectedKeys={['d2']}
        />

        <ItemTable
          {...args}
          shape="card"
          selectionMode="multiple"
          disabledKeys={['d5']}
          isRowSelectable={(row) => row.status !== 'failed'}
          selectionTooltip={(row) =>
            `A ${row.status} deployment cannot be moved`
          }
          getRowProps={({ row }) =>
            row.status === 'stopped' ? { isDimmed: true } : undefined
          }
        />
      </Flow>
    );
  },
};

/**
 * `bulkActions` implies `selectionMode="multiple"` — a bulk action with no way
 * to select rows is a contradiction, not a configuration.
 *
 * The default `floating` bar centres itself over the body without changing the
 * table's height, so the rows never shift under the cursor. `toolbar` placement
 * takes over the actions group instead, for a page that already has a crowded
 * toolbar and nowhere to float.
 *
 * Each action drives its own spinner through `setLoading`, so one slow request
 * does not freeze the others, and the selection clears when it resolves unless
 * the action opts out with `deselectAfter: false`.
 *
 * The checkboxes show on a row's hover or focus, and all of them once a row is
 * selected: the first table has one selected, the second is at rest.
 *
 * Press Escape to clear the selection.
 */
export const BulkActions: Story = {
  render: (args) => {
    const bulkActions: CubeTableBulkAction<Deployment>[] = [
      {
        key: 'restart',
        label: 'Restart',
        onAction: async (rows, { setLoading }) => {
          setLoading(true);
          await new Promise((resolve) => setTimeout(resolve, 900));
          // eslint-disable-next-line no-console -- the story logs the restart for the reader
          console.log(
            'restarted',
            rows.map((row) => row.name),
          );
        },
      },
      {
        key: 'export',
        label: 'Export',
        type: 'clear',
        // Reading rows does not consume the selection.
        deselectAfter: false,
        onAction: () => {},
      },
      {
        key: 'delete',
        label: 'Delete',
        theme: 'danger',
        isDisabled: (rows) => rows.some((row) => row.status === 'running'),
        disabledTooltip: 'A running deployment cannot be deleted',
        onAction: () => {},
      },
    ];

    return (
      <Flow gap="4x">
        <ItemTable {...args} shape="card" bulkActions={bulkActions} />
        <ItemTable
          {...args}
          shape="card"
          bulkActions={bulkActions}
          bulkBarPlacement="toolbar"
          isSearchable
          actions={
            <Button type="primary" size="small" icon={<PlusIcon />}>
              Create
            </Button>
          }
        />
      </Flow>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [table] = await canvas.findAllByRole('grid');
    const box = table.querySelector<HTMLInputElement>(
      'tbody tr[data-element="Row"][data-row-index="1"] input[type="checkbox"]',
    )!;

    await userEvent.click(box);
    await waitFor(() => expect(box).toBeChecked());
    await waitFor(() =>
      expect(canvas.getByTestId('ItemTableBulkBar')).toBeVisible(),
    );
    await waitForTransitions(canvasElement);
  },
};

const LABELS = ['Finance', 'Marketing', 'Product', 'Sales'];

/**
 * The labels menu keeps its own ticks, so a tick renders the menu and not the
 * table, and passes on the props the bar gives it.
 */
function LabelMenu(props: Partial<CubeCommandMenuProps<object>>) {
  const [labels, setLabels] = useState(['Finance']);

  return (
    <CommandMenu
      searchPlaceholder="Search labels..."
      {...props}
      selectionMode="multiple"
      selectedKeys={labels}
      onSelectionChange={setLabels}
    >
      {LABELS.map((label) => (
        <CommandMenu.Item key={label} icon="checkmark">
          {label}
        </CommandMenu.Item>
      ))}
    </CommandMenu>
  );
}

/**
 * A bulk action with `menu` opens a menu over the selected rows. **Label** has
 * `closeOnSelect={false}`, so its menu stays open while labels are ticked, and
 * **Region** closes on a pick. Neither clears the selection.
 *
 * In the narrow table, both are sub-menus of **Actions**.
 */
export const BulkActionMenu: Story = {
  render: (args) => {
    const bulkActions: CubeTableBulkAction<Deployment>[] = [
      {
        key: 'label',
        label: 'Label',
        closeOnSelect: false,
        menu: () => <LabelMenu />,
      },
      {
        key: 'region',
        label: 'Region',
        menu: () => (
          <Menu>
            {REGIONS.map((region) => (
              <Menu.Item key={region}>{region}</Menu.Item>
            ))}
          </Menu>
        ),
      },
      {
        key: 'delete',
        label: 'Delete',
        theme: 'danger',
        onAction: () => {},
      },
    ];
    const props = {
      ...args,
      shape: 'card' as const,
      // Room for the menu above the bar.
      height: '48x',
      defaultSelectedKeys: ['d1', 'd2'],
      bulkActions,
    };

    return (
      <Flow gap="4x">
        <ItemTable {...props} />
        {/* oxlint-disable-next-line tasty/consistent-token-usage -- a phone's width, the narrowest Cube Cloud supports */}
        <ItemTable {...props} width="390px" />
      </Flow>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Label' }));
    await waitForOverlay('searchbox');
    await waitForTransitions();
  },
};

/**
 * Tab lands on a row, then on that row's checkbox. Space selects the focused
 * row, and Shift+Space extends the selection.
 */
export const KeyboardSelection: Story = {
  // The same selected rows, bar and row focus as `BulkActions` and
  // `RowInteraction`; the story is about the keys.
  parameters: NO_SNAPSHOT,
  render: (args) => (
    <ItemTable
      {...args}
      shape="card"
      onRowAction={() => {}}
      bulkActions={[{ key: 'restart', label: 'Restart', onAction: () => {} }]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = await canvas.findByRole('grid');
    const row = (index: number) =>
      table.querySelector<HTMLElement>(
        `tbody tr[data-element="Row"][data-row-index="${index}"]`,
      )!;

    row(0).focus();
    await userEvent.keyboard(' {ArrowDown}{ArrowDown}{Shift>} {/Shift}');

    for (const index of [0, 1, 2]) {
      await waitFor(() =>
        expect(row(index)).toHaveAttribute('aria-selected', 'true'),
      );
    }

    await expect(row(2)).toHaveFocus();
  },
};

/**
 * Below 600px of inner width the table lays out its chrome for a phone: the
 * search drops under the buttons when they do not fit beside it, two or more
 * bulk actions fold into one menu, and the footer pages with "‹ 1 of 14 ›"
 * and no page size picker.
 */
export const NarrowWidth: Story = {
  render: (args) => (
    // oxlint-disable-next-line tasty/consistent-token-usage -- a phone's width, the narrowest Cube Cloud supports
    <Flow width="390px">
      <ItemTable
        {...args}
        shape="card"
        data={MANY}
        height="60x"
        defaultPageSize={10}
        pageSizeOptions={[10, 20]}
        defaultSelectedKeys={['row-0', 'row-1']}
        isSearchable
        actions={
          <>
            <Button type="primary" size="small" icon={<PlusIcon />}>
              Create deployment
            </Button>
            <Button size="small">Import</Button>
          </>
        }
        bulkActions={[
          { key: 'restart', label: 'Restart', onAction: () => {} },
          { key: 'export', label: 'Export', onAction: () => {} },
          {
            key: 'delete',
            label: 'Delete',
            theme: 'danger',
            onAction: () => {},
          },
        ]}
        onRefresh={() => {}}
      />
    </Flow>
  ),
};

/**
 * `selectAllMode` decides what the header checkbox reaches. `page` (the default)
 * takes the current page, `filtered` takes every row passing the search across
 * pages, and `all` emits the `'all'` sentinel for the consumer's query to
 * interpret — the only one that can mean rows the client has never loaded.
 */
export const SelectAllScope: Story = {
  render: (args) => {
    const [keys, setKeys] = useState<Key[] | 'all'>([]);

    const label = keys === 'all' ? "'all' sentinel" : `${keys.length} keys`;

    return (
      <Flow gap="4x">
        {(['page', 'filtered', 'all'] as const).map((mode) => (
          <ItemTable
            key={mode}
            {...args}
            shape="card"
            data={MANY}
            defaultPageSize={5}
            selectionMode="multiple"
            selectAllMode={mode}
            selectedKeys={keys}
            onSelectionChange={(next) => setKeys(next)}
            footerStart={
              <Text color="#dark-03">{`selectAllMode="${mode}" — ${label}`}</Text>
            }
          />
        ))}
      </Flow>
    );
  },
};

/**
 * `rowLink` turns the row-header cell into a stretched anchor covering the whole
 * row. Because it is a real `<a href>`, ⌘-click, middle-click and "Open in new
 * tab" all work natively — which an `onClick` handler can never give you. The
 * link sits below the cells' own content in the stacking order, so the `⋮`
 * trigger still takes its own clicks.
 *
 * `onRowAction` is the non-navigational alternative: Enter, or a click that did
 * not land on a control inside a cell.
 *
 * `rowContextMenu` decides where the menu is exposed — `true` gives a `⋮`
 * column **and** right-click, `'context-only'` gives right-click and Shift+F10
 * only, keeping the rows visually clean.
 */
export const RowInteraction: Story = {
  render: (args) => {
    const [lastAction, setLastAction] = useState<string>('nothing yet');

    const menu = (row: Deployment) => (
      <>
        <Menu.Item key="open">{`Open ${row.name}`}</Menu.Item>
        <Menu.Item key="restart">Restart</Menu.Item>
        <Menu.Item key="delete">Delete</Menu.Item>
      </>
    );

    return (
      <Flow gap="4x">
        <ItemTable
          {...args}
          shape="card"
          rowLink={(row) => `!https://example.com/deployments/${row.id}`}
          rowMenu={menu}
          rowContextMenu
          onRowMenuAction={(action, row) =>
            setLastAction(`${action} on ${row.name}`)
          }
        />

        <Flow gap="1x">
          <ItemTable
            {...args}
            shape="card"
            rowMenu={menu}
            rowContextMenu="context-only"
            onRowAction={(row) => setLastAction(`activated ${row.name}`)}
            onRowMenuAction={(action, row) =>
              setLastAction(`${action} on ${row.name}`)
            }
          />
          <Text color="#dark-03">
            Right-click a row (no `⋮` column here) — last action: {lastAction}
          </Text>
        </Flow>
      </Flow>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole('grid')[0]).toBeVisible());
    const table = canvas.getAllByRole('grid')[0];
    const firstRow = table.querySelector<HTMLElement>(
      'tbody tr[data-element="Row"][tabindex="0"]',
    );
    firstRow?.focus();
    await userEvent.keyboard('{ArrowDown}');
    const focusedRow = table.querySelector<HTMLTableRowElement>(
      'tbody tr[data-element="Row"][data-row-index="1"]',
    );
    await waitFor(() => expect(focusedRow).toHaveFocus());

    // Let the row's fill transitions finish before the snapshot. A style change
    // can cancel a running transition and start another. The cancelled one's
    // `finished` rejects with an AbortError, so wait for each to end either
    // way, then check for its replacement.
    const running = () =>
      Array.from<HTMLTableCellElement>(focusedRow?.cells ?? [])
        .flatMap((cell) => cell.getAnimations())
        .filter((animation) => animation.playState === 'running');

    for (
      let animations = running();
      animations.length;
      animations = running()
    ) {
      await Promise.allSettled(
        animations.map((animation) => animation.finished),
      );
    }
  },
};

/**
 * Row actions under `autoHideRowActions`: the `⋮`, a `primaryRowAction` before
 * it (Restart, or Start for a stopped deployment, and none for a failed one),
 * and an `ItemTable.RowAction` in a cell: the star right after the name, as
 * Cloud's workbook list has it. A starred row's star opts out with
 * `autoHide={false}`, so it shows at rest.
 *
 * The snapshot moves focus to the second row from the keyboard, so only its
 * actions show, and the starred rows' stars. It doesn't hover one: a play
 * function's synthetic pointer events never set CSS `:hover`, so the browser
 * spec covers hover with a real pointer.
 */
export const AutoHideRowActions: Story = {
  args: {
    shape: 'card',
    rowContextMenu: true,
    autoHideRowActions: true,
    rowMenu: (
      <>
        <Menu.Item key="restart">Restart</Menu.Item>
        <Menu.Item key="delete">Delete</Menu.Item>
      </>
    ),
    primaryRowAction: (row: Deployment) =>
      row.status === 'failed' ? null : (
        <ItemTable.RowAction
          icon={row.status === 'running' ? <ReloadIcon /> : <PlayIcon />}
          tooltip={`${row.status === 'running' ? 'Restart' : 'Start'} ${row.name}`}
        />
      ),
  },
  render: function AutoHideRowActionsStory(args) {
    const [starred, setStarred] = useState<ReadonlySet<string>>(
      () => new Set(['d1', 'd4']),
    );
    const toggleStar = (id: string) =>
      setStarred((current) => {
        const next = new Set(current);

        if (!next.delete(id)) next.add(id);

        return next;
      });
    const columns: CubeItemTableColumn<Deployment>[] = [
      {
        ...COLUMNS[0],
        // The star sits right after the name, in the row's first cell.
        render: (value, row) => {
          const isStarred = starred.has(row.id);

          return (
            <Space gap=".5x" placeItems="center">
              <Text ellipsis>{value}</Text>
              <ItemTable.RowAction
                icon={isStarred ? <IconStarFilled /> : <IconStar />}
                tooltip={`${isStarred ? 'Unstar' : 'Star'} ${row.name}`}
                autoHide={!isStarred}
                onPress={() => toggleStar(row.id)}
              />
            </Space>
          );
        },
      },
      ...COLUMNS.slice(1),
    ];

    return <ItemTable {...args} columns={columns} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = await canvas.findByRole('grid');
    const row = (index: number) =>
      table.querySelector<HTMLTableRowElement>(
        `tbody tr[data-element="Row"][data-row-index="${index}"]`,
      )!;
    // Each action hides itself, the `⋮` included.
    const opacity = (index: number, name: string | RegExp) =>
      getComputedStyle(within(row(index)).getByRole('button', { name }))
        .opacity;

    row(0).focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(row(1)).toHaveFocus());
    await waitForTransitions(table);
    await waitFor(() => {
      expect(opacity(1, 'Row actions')).toBe('1');
      expect(opacity(1, /^Start/)).toBe('1');
      expect(opacity(1, /^Star /)).toBe('1');
      expect(opacity(0, 'Row actions')).toBe('0');
      expect(opacity(0, /^Restart/)).toBe('0');
      expect(opacity(0, /^Unstar/)).toBe('1');
    });
  },
};

/**
 * A bounded height turns the body into a scroller and pins the header. Pinned
 * columns are sticky `<th>`/`<td>` — one scroller, no lanes, no scroll sync —
 * and are moved to the edges in DOM order so `aria-colindex` stays truthful.
 *
 * Each side with columns to scroll to fades, beside its pinned columns. The
 * `play` scrolls sideways a little, so the snapshot shows both fades.
 */
export const ScrollingAndPinnedColumns: Story = {
  args: {
    shape: 'card',
    // Narrower than its columns, whatever the canvas.
    width: '900px',
    height: '360px',
    paginationMode: 'off',
    data: MANY,
    columns: [
      { ...COLUMNS[0], pin: 'start', width: 220 },
      { key: 'region', title: 'Region', width: 200 },
      { key: 'owner.name', title: 'Owner', width: 220 },
      { key: 'owner.email', title: 'Email', width: 260 },
      { key: 'queries', title: 'Queries', width: 200, align: 'end' },
      { key: 'id', title: 'ID', width: 200 },
      { ...COLUMNS[1], pin: 'end', width: 140 },
    ] as CubeItemTableColumn<Deployment>[],
  },
  play: async ({ canvasElement }) => {
    const scroller = canvasElement.querySelector('[data-element="Scroller"]')!;
    const fadeOpacity = (side: string) =>
      getComputedStyle(scroller, side).opacity;

    await waitFor(() =>
      expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth),
    );
    scroller.scrollLeft = 80;

    await waitFor(() => {
      expect(fadeOpacity('::before')).toBe('1');
      expect(fadeOpacity('::after')).toBe('1');
    });
  },
};

/**
 * `isReorderable` lets rows be dragged into a new order, built on React Aria's
 * collection drag-and-drop through the same `DraggableCollection` wrapper that
 * `Tabs` and `ListBox` use — so `RowCollection` and the table's own
 * `SelectionManager` plug straight in.
 *
 * That buys keyboard reordering as well as pointer: focus a row and press
 * Enter to pick it up, arrow to a new position, Enter to drop, Escape to
 * cancel. A drop line is drawn on the row itself, because a native table has
 * nowhere to put an element between two `<tr>`s. The rows held by the keyboard
 * look lifted, and a selected row takes the whole selection with it.
 *
 * `onReorder` reports the **whole** key order, not just the moved row, so the
 * new order can be persisted directly.
 */
export const Reorderable: Story = {
  render: (args) => {
    const [rows, setRows] = useState(DEPLOYMENTS);

    return (
      <Flow gap="1x">
        <ItemTable
          {...args}
          isReorderable
          shape="card"
          data={rows}
          onReorder={(_keys, nextRows) => setRows(nextRows as Deployment[])}
        />
        <Text color="#dark-03">
          {rows.map((row) => row.name.replace('analytics-', '')).join(' · ')}
        </Text>
      </Flow>
    );
  },
  args: { selectionMode: 'multiple', defaultSelectedKeys: ['d1', 'd3'] },
  beforeEach: endKeyboardDragAfterStory,
  // The snapshot shows what exists only in a keyboard drag: the two rows held,
  // and the line where they would land.
  play: async ({ canvasElement }) => {
    const table = await within(canvasElement).findByRole('grid');

    await holdWithKeyboard(
      table.querySelector<HTMLElement>('tbody tr[data-key="d3"]')!,
    );
  },
};

/** The drag type a dragged deployment row carries: its id. */
const DEPLOYMENT_DRAG_TYPE = 'application/x-deployment-id';

const PathFolderElement = tasty({
  as: 'button',
  styles: {
    display: 'inline-flex',
    placeItems: 'center',
    gap: '.5x',
    padding: '.5x 1x',
    margin: 0,
    preset: 't3',
    color: '#surface-text-soft',
    fill: { '': '#clear', 'drop-target': '#purple.10' },
    border: 'none',
    radius: true,
    shadow: {
      '': false,
      'drop-target': 'inset 0 0 0 (2 * $ring-width) #purple',
    },
    outline: { '': false, ':focus-visible': '$ring-width #focus' },
    cursor: 'pointer',
  },
});

/**
 * A folder in the page's header path. It takes rows dragged out of the table
 * as a React Aria `useDrop` target, and learns which rows from the drag type
 * `getRowDragData` adds. A button, so a keyboard drag reaches it too.
 */
function PathFolder({
  name,
  onDrop,
}: {
  name: string;
  onDrop: (ids: string[]) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const { dropProps, isDropTarget } = useDrop({
    ref,
    getDropOperation: (types) =>
      types.has(DEPLOYMENT_DRAG_TYPE) ? 'move' : 'cancel',
    async onDrop(event) {
      onDrop(
        await Promise.all(
          event.items
            .filter(isTextDropItem)
            .map((item) => item.getText(DEPLOYMENT_DRAG_TYPE)),
        ),
      );
    },
  });

  return (
    <PathFolderElement
      {...dropProps}
      ref={ref}
      type="button"
      mods={{ 'drop-target': isDropTarget }}
    >
      {isDropTarget ? <FolderOpenIcon /> : <FolderIcon />}
      {name}
    </PathFolderElement>
  );
}

/**
 * `dropOnRow` moves rows *into* a row — a deployment into a folder — which is a
 * different case from reordering, and the far more common one. Cloud's
 * Workbooks page works exactly this way: drag into folders, never reorder.
 *
 * `isTarget` decides per row which rows can receive a drop, and
 * `isRowDraggable` which rows a drag can pick up (here: a folder takes
 * deployments but doesn't move itself, so it has no grab cursor). The folder a
 * drag hovers reads `ctx.isDropTarget` and opens.
 *
 * `getRowDragData` lets a row leave the table too: the header path's Home is a
 * React Aria `useDrop` target that reads which rows it got.
 *
 * The two features do compose — set `isReorderable` as well and rows that
 * refuse a drop fall back to reordering — but that combination is rare, so it
 * is not what this story shows.
 */
export const DropOntoRow: Story = {
  render: (args) => {
    type Item = Deployment & { isFolder?: boolean };

    const [rows, setRows] = useState<Item[]>(() => [
      {
        ...DEPLOYMENTS[0],
        id: 'folder-eu',
        name: 'EU deployments',
        isFolder: true,
      },
      {
        ...DEPLOYMENTS[1],
        id: 'folder-us',
        name: 'US deployments',
        isFolder: true,
      },
      ...DEPLOYMENTS.slice(2),
    ]);
    const [log, setLog] = useState(
      'drag a deployment onto a folder, or out to Home',
    );

    return (
      <Flow gap="1x">
        <Space gap=".5x" placeItems="center">
          <PathFolder
            name="Home"
            onDrop={(ids) => {
              setRows((current) =>
                current.filter((row) => !ids.includes(row.id)),
              );
              setLog(
                `moved ${rows
                  .filter((row) => ids.includes(row.id))
                  .map((row) => row.name)
                  .join(', ')} to Home`,
              );
            }}
          />
          <Text color="#surface-text-soft">/</Text>
          <Text>Production</Text>
        </Space>
        <ItemTable<Item>
          {...args}
          shape="card"
          data={rows}
          columns={[
            {
              key: 'name',
              title: 'Name',
              isRowHeader: true,
              flex: 2,
              // A folder reads as a folder, so it is obvious which rows accept
              // a drop rather than something to be discovered by trying. The
              // one a drag would drop into opens.
              render: (value, row, _index, ctx) => (
                <Space placeItems="center">
                  {!row.isFolder ? (
                    <DatabaseIcon />
                  ) : ctx.isDropTarget ? (
                    <FolderOpenIcon />
                  ) : (
                    <FolderIcon />
                  )}
                  <Text>{String(value)}</Text>
                </Space>
              ),
            },
            ...COLUMNS.slice(1).map((column) => ({
              ...column,
              // A folder has no status or query count of its own; everything
              // else keeps the column's own `render`, or its `format` when it
              // has none, so the value pipeline is not bypassed.
              render: (value: any, row: Item, index: number, ctx: any) => {
                if (row.isFolder) return null;

                const render = (column as any).render;

                if (render) return render(value, row, index, ctx);

                const format = (column as any).format;

                return format
                  ? format(value, row, index)
                  : value == null
                    ? null
                    : String(value);
              },
            })),
          ]}
          // What the cursor drags: the row's own icon and name for one row, a
          // count for several.
          getItemDragInfo={(row) => ({
            label: row.name,
            icon: <DatabaseIcon />,
          })}
          // What a target outside the table learns: which rows it got, where
          // two names could match.
          getRowDragData={(row) => ({ [DEPLOYMENT_DRAG_TYPE]: row.id })}
          isRowDraggable={(row) => !row.isFolder}
          dropOnRow={{
            isTarget: (row) => row.isFolder === true,
            onDrop: (dragged, target) => {
              setRows((current) =>
                current.filter((row) => !dragged.includes(row)),
              );
              setLog(
                `moved ${dragged.map((row) => row.name).join(', ')} into ${target.name}`,
              );
            },
          }}
        />
        <Text color="#dark-03">{log}</Text>
      </Flow>
    );
  },
  beforeEach: endKeyboardDragAfterStory,
  // In Chromatic only, starts a keyboard drag, so the snapshot shows what
  // exists only mid-drag: the folder the drag would drop into, ringed and
  // open. A person opening the story gets it at rest: the drag would take over
  // the page, stopping the pointer and every row it can't drop on, until
  // Escape.
  play: async ({ canvasElement }) => {
    if (!isChromatic()) return;

    const canvas = within(canvasElement);
    const table = await canvas.findByRole('grid');
    const deployment = table.querySelector<HTMLTableRowElement>(
      'tbody tr[data-element="Row"][data-row-index="2"]',
    )!;

    await holdWithKeyboard(deployment);
    expect(document.activeElement?.getAttribute('data-key')).toMatch(
      /^folder-/,
    );
  },
};

/**
 * `paginationMode="infinite"` replaces the page control with load-on-scroll.
 * The table never slices in this mode — `data` is the list accumulated so far,
 * and `onLoadMore` fires once the end of it comes into view.
 *
 * It is driven by an `IntersectionObserver` on a sentinel row rather than a
 * scroll handler, so `loadMoreMargin` expresses "prefetch this far before the
 * end" directly and costs nothing per scroll tick. The observer re-arms only
 * once `isLoadingMore` clears, so a request in flight is never fired twice by
 * the sentinel still sitting in view.
 *
 * Scroll to the bottom to pull the next batch.
 */
export const InfiniteScroll: Story = {
  render: (args) => {
    const [rows, setRows] = useState(() => MANY.slice(0, 20));
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const hasMore = rows.length < MANY.length;

    return (
      <Flow gap="1x">
        <ItemTable
          {...args}
          shape="card"
          height="360px"
          data={rows}
          paginationMode="infinite"
          hasMore={hasMore}
          isLoadingMore={isLoadingMore}
          onLoadMore={() => {
            setIsLoadingMore(true);
            setTimeout(() => {
              setRows((current) =>
                MANY.slice(0, Math.min(current.length + 20, MANY.length)),
              );
              setIsLoadingMore(false);
            }, LATENCY);
          }}
        />
        <Text color="#dark-03">
          {`${rows.length} of ${MANY.length} loaded${hasMore ? '' : ' — that is everything'}`}
        </Text>
      </Flow>
    );
  },
};

/**
 * `isResizable` puts a grab handle on every column's trailing edge. It is built
 * on React Aria's `useMove`, the same hook that drives `ResizablePanel`, so the
 * handle takes **keyboard** input for free: focus it and use the arrow keys,
 * or Home/End to jump to the column's minimum and maximum. ag-grid never gave
 * Cloud that.
 *
 * Widths are clamped to each column's `minWidth` / `maxWidth`, and
 * `onColumnResize` fires once the gesture ends rather than on every pixel.
 * Pair it with `storageKey` and the widths survive a reload.
 */
export const ColumnResize: Story = {
  render: (args) => {
    const [widths, setWidths] = useState<Record<string, number>>({});

    return (
      <Flow gap="1x">
        <ItemTable
          {...args}
          isResizable
          shape="card"
          columnWidths={widths}
          columns={[
            { ...COLUMNS[0], minWidth: 120 },
            { ...COLUMNS[1], minWidth: 100, maxWidth: 240 },
            { ...COLUMNS[2], minWidth: 120 },
            { ...COLUMNS[3], minWidth: 100, isResizable: false },
            { ...COLUMNS[4], minWidth: 100 },
          ]}
          onColumnResize={(key, width, all) => setWidths(all)}
        />
        <Text color="#dark-03">
          {Object.keys(widths).length
            ? Object.entries(widths)
                .map(([key, width]) => `${key}: ${Math.round(width)}px`)
                .join(' · ')
            : 'Drag a column edge — "Region" opts out with isResizable: false'}
        </Text>
      </Flow>
    );
  },
};

/**
 * Above `virtualizeThreshold` rows a bounded table virtualizes automatically.
 * The DOM and styles are identical either way — only the number of mounted rows
 * changes.
 */
export const Virtualized: Story = {
  args: {
    shape: 'card',
    height: '420px',
    paginationMode: 'off',
    data: Array.from({ length: 10_000 }, (_, i) => ({
      ...DEPLOYMENTS[i % DEPLOYMENTS.length],
      id: `row-${i}`,
      name: `deployment-${String(i + 1).padStart(5, '0')}`,
      queries: (i * 7919) % 200_000,
    })),
  },
};

/** A compact result can end at its final row inside a taller flex pane. */
export const AutoHeight: Story = {
  render: (args) => (
    <Flex flow="column" height="45x">
      <ItemTable {...args} />
    </Flex>
  ),
  args: {
    data: DEPLOYMENTS.slice(0, 4),
    shape: 'card',
    paginationMode: 'off',
    isAutoHeight: true,
  },
};

const LOREM =
  'Cube Cloud runs the semantic layer, the API and the caching tier as one managed service so teams can ship metrics without operating infrastructure themselves.';

const WRAPPED_COLUMNS = [
  { key: 'name', title: 'Name', isRowHeader: true, width: 200 },
  { key: 'notes', title: 'Notes', autoHeight: true, flex: 3 },
  { key: 'region', title: 'Region', width: 160 },
] as CubeItemTableColumn<Deployment>[];

const wrappedRows = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    ...DEPLOYMENTS[i % DEPLOYMENTS.length],
    id: `row-${i}`,
    name: `deployment-${String(i + 1).padStart(4, '0')}`,
    notes: Array.from({ length: (i % 5) + 1 }, () => LOREM).join(' '),
  }));

/**
 * `autoHeight` lets a column wrap and grow its row. The second table is the case
 * virtualization usually gets wrong: 2,000 rows of differing heights, each
 * measured rather than assumed.
 */
export const WrappingCells: Story = {
  render: (args) => (
    <Flow gap="4x">
      <ItemTable
        {...args}
        shape="card"
        data={wrappedRows(6)}
        columns={WRAPPED_COLUMNS}
        paginationMode="off"
      />
      <ItemTable
        {...args}
        shape="card"
        height="420px"
        paginationMode="off"
        data={wrappedRows(2_000)}
        columns={WRAPPED_COLUMNS}
      />
    </Flow>
  ),
};

const ALIGNED_CELLS: {
  id: string;
  name: string;
  content: string;
  render?: (name: string) => ReactNode;
}[] = [
  { id: 'text', name: 'Quarterly forecast', content: 'Plain text' },
  {
    id: 'text-item',
    name: 'Pipeline review',
    content: 'TextItem',
    render: (name) => <TextItem>{name}</TextItem>,
  },
  {
    id: 'item',
    name: 'Revenue by region',
    content: 'Item, no icon',
    render: (name) => <Item size="inline">{name}</Item>,
  },
  {
    id: 'icon',
    name: 'Marketing',
    content: 'Item with an icon',
    render: (name) => (
      <Item size="inline" icon={<FolderIcon />}>
        {name}
      </Item>
    ),
  },
  {
    id: 'long',
    name: 'Weekly active accounts by region and plan',
    content: 'Item with a long label',
    render: (name) => (
      <Item size="inline" icon={<FolderIcon />}>
        {name}
      </Item>
    ),
  },
  {
    id: 'avatar',
    name: 'Ada Lovelace',
    content: 'Item with a 24px avatar',
    render: (name) => (
      <Item size="inline" icon={<Avatar size="3x">AL</Avatar>}>
        {name}
      </Item>
    ),
  },
  {
    id: 'action',
    name: 'Growth marts',
    content: 'Item with an action',
    render: (name) => (
      <Item
        size="inline"
        icon={<DatabaseIcon />}
        actions={<Item.Action icon={<IconStar />} aria-label="Add a star" />}
      >
        {name}
      </Item>
    ),
  },
  {
    id: 'description',
    name: 'Billing pipeline',
    content: 'Item with a description',
    render: (name) => (
      <Item size="inline" icon={<DatabaseIcon />} description="Updated today">
        {name}
      </Item>
    ),
  },
];

/**
 * Everything a cell can hold, under one header: the icon, or the text without
 * one, starts where the header's text does.
 */
export const CellAlignment: StoryObj = {
  render: () => (
    <ItemTable
      ariaLabel="Cell content"
      width="70x"
      data={ALIGNED_CELLS}
      selectionMode="multiple"
      defaultSelectedKeys={['text-item']}
      columns={[
        {
          key: 'name',
          title: 'Name',
          isRowHeader: true,
          width: 240,
          render: (value, row) => row.render?.(row.name) ?? row.name,
        },
        { key: 'content', title: 'Cell content' },
      ]}
    />
  ),
};

/** Per-row visuals go through `getRowProps` — dimming is purely presentational. */
export const PerRowVisuals: Story = {
  args: {
    shape: 'card',
    getRowProps: ({ row }) => ({ isDimmed: row.status === 'stopped' }),
  },
};
