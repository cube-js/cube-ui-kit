import { act, renderWithRoot, screen, userEvent } from '../../test';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn, CubeItemTableProps } from './types';

interface Row {
  id: string;
  name: string;
  isFolder?: boolean;
}

const ROWS: Row[] = [
  { id: 'reports', name: 'Reports', isFolder: true },
  { id: 'revenue', name: 'Revenue' },
  { id: 'churn', name: 'Churn' },
  { id: 'archive', name: 'Archive', isFolder: true },
];

const COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Name', isRowHeader: true },
];

function Fixture(props: Partial<CubeItemTableProps<Row>>) {
  return (
    <div style={{ width: 400 }}>
      <ItemTable<Row>
        data={ROWS}
        columns={COLUMNS}
        ariaLabel="Files"
        paginationMode="off"
        {...props}
      />
    </div>
  );
}

const row = (key: string) =>
  document.querySelector<HTMLTableRowElement>(`tbody tr[data-key="${key}"]`)!;
const body = () => row('reports').closest('tbody')!;

/** A DataTransfer that keeps the effects React Aria sets outside a real drag. */
function dataTransfer() {
  const data = new DataTransfer();
  const effects = { effectAllowed: 'all', dropEffect: 'none' };

  for (const name of Object.keys(effects) as (keyof typeof effects)[]) {
    Object.defineProperty(data, name, {
      get: () => effects[name],
      set: (value) => {
        effects[name] = value;
      },
    });
  }

  return data;
}

function fire(element: Element, type: string, data: DataTransfer, y: number) {
  element.dispatchEvent(
    new DragEvent(type, {
      bubbles: true,
      cancelable: true,
      dataTransfer: data,
      clientX: element.getBoundingClientRect().left + 20,
      clientY: y,
    }),
  );
}

const middleOf = (key: string) => {
  const box = row(key).getBoundingClientRect();

  return (box.top + box.bottom) / 2;
};

async function startDrag(key: string, data = dataTransfer()) {
  await act(async () => fire(row(key), 'dragstart', data, middleOf(key)));

  return data;
}

async function hover(key: string, data: DataTransfer) {
  await act(async () => {
    fire(body(), 'dragenter', data, middleOf(key));
    fire(body(), 'dragover', data, middleOf(key));
  });
}

async function drop(key: string, data: DataTransfer, source?: string) {
  await act(async () => {
    fire(body(), 'drop', data, middleOf(key));
    if (source) fire(row(source), 'dragend', data, middleOf(source));
  });
  // React Aria hands the drop over after reading the items.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

describe('ItemTable drag text', () => {
  it('names rows in the drop indicators and drags a row as its name', async () => {
    renderWithRoot(<Fixture isReorderable onReorder={() => {}} />);

    const data = await startDrag('revenue');

    expect(data.getData('text/plain')).toBe('Revenue');

    await act(async () => fire(row('revenue'), 'dragend', data, 0));

    act(() => row('reports').focus());
    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => {
      const labels = Array.from(
        document.querySelectorAll('[data-element="DropIndicator"]'),
        (indicator) => indicator.getAttribute('aria-label'),
      );

      expect(labels).toContain('Insert between Revenue and Churn');
      expect(labels.some((label) => /between\s+and/.test(label ?? ''))).toBe(
        false,
      );
    });

    await userEvent.keyboard('{Escape}');
  });
});

describe('ItemTable dropOnRow targets', () => {
  it('offers no drop on a row isAllowed refuses, and drops nothing there', async () => {
    const onDrop = vi.fn();

    renderWithRoot(
      <Fixture
        dropOnRow={{
          isTarget: (target) => !!target.isFolder,
          isAllowed: (dragged) => dragged.every((item) => !item.isFolder),
          onDrop,
        }}
      />,
    );

    const data = await startDrag('reports');

    await hover('archive', data);
    expect(row('archive')).not.toHaveAttribute('data-drop-target');

    await drop('archive', data, 'reports');
    expect(onDrop).not.toHaveBeenCalled();

    // An allowed pair still highlights and drops.
    const allowed = await startDrag('revenue');

    await hover('archive', allowed);
    await vi.waitFor(() =>
      expect(row('archive')).toHaveAttribute('data-drop-target'),
    );

    await drop('archive', allowed, 'revenue');
    await vi.waitFor(() => expect(onDrop).toHaveBeenCalledTimes(1));
    expect(onDrop.mock.calls[0][0].map((item: Row) => item.id)).toEqual([
      'revenue',
    ]);
    expect(onDrop.mock.calls[0][1].id).toBe('archive');
  });

  it('skips a refused row in a keyboard drag', async () => {
    renderWithRoot(
      <Fixture
        dropOnRow={{
          isTarget: (target) => !!target.isFolder,
          isAllowed: (dragged) => dragged.every((item) => !item.isFolder),
          onDrop: () => {},
        }}
      />,
    );

    const reachesArchive = async (key: string) => {
      act(() => row(key).focus());
      await userEvent.keyboard('{Enter}');

      let reached = false;

      for (let step = 0; step < 6; step++) {
        await userEvent.keyboard('{ArrowDown}');
        reached ||= row('archive').hasAttribute('data-drop-target');
      }

      await userEvent.keyboard('{Escape}');

      return reached;
    };

    // An allowed drag reaches Archive, so the refused one is really skipped.
    expect(await reachesArchive('revenue')).toBe(true);
    expect(await reachesArchive('reports')).toBe(false);
  });

  it('takes no drop from a drag that started outside the table', async () => {
    const onDrop = vi.fn();

    renderWithRoot(
      <Fixture
        dropOnRow={{ isTarget: (target) => !!target.isFolder, onDrop }}
      />,
    );

    // The table's own drag first, so a stale drag would have rows to hand on.
    const own = await startDrag('revenue');

    await hover('reports', own);
    await drop('reports', own, 'revenue');
    await vi.waitFor(() => expect(onDrop).toHaveBeenCalledTimes(1));
    expect(onDrop.mock.calls[0][0].map((item: Row) => item.id)).toEqual([
      'revenue',
    ]);

    const outside = dataTransfer();

    outside.setData('text/plain', 'From elsewhere');

    await hover('archive', outside);
    expect(row('archive')).not.toHaveAttribute('data-drop-target');

    await drop('archive', outside);
    expect(onDrop).toHaveBeenCalledTimes(1);
  });
});
