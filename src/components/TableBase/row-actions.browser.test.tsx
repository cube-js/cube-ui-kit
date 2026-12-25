import { useState } from 'react';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { userEvent as realInput } from 'vitest/browser';

import { EditIcon } from '../../icons/EditIcon';
import { act, render, screen } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { ItemTable } from '../ItemTable/ItemTable';
import { Root } from '../Root/Root';

import type { CubeItemTableProps } from '../ItemTable/types';

/**
 * Every action on a table's rows, in every mode of the table.
 *
 * A new row mode is an entry in `MODES`, and a new row action an entry in
 * `ACTIONS`: each action runs in each mode. An action a mode doesn't have says
 * why in `skip`. Check what the user gets: which element has focus, what is in
 * view, and what was called or moved.
 */

interface Row {
  id: string;
  name: string;
  text: string;
  children?: Row[];
}

interface Mode {
  name: string;
  isTree: boolean;
  isWindowed: boolean;
}

const MODES: Mode[] = [
  { name: 'flat', isTree: false, isWindowed: false },
  { name: 'flat windowed', isTree: false, isWindowed: true },
  { name: 'tree', isTree: true, isWindowed: false },
  { name: 'tree windowed', isTree: true, isWindowed: true },
];

interface Action {
  name: string;
  run: (mode: Mode) => Promise<void>;
  /** Why `mode` doesn't have the action, if it doesn't. */
  skip?: (mode: Mode) => string | false;
}

const ACTIONS: Action[] = [
  {
    name: 'Tab into the table and back, twice',
    run: (mode) => tabThroughTable(mode, 'r0'),
  },
  {
    name: 'Tab into the table and back, twice, after a click on a row',
    run: (mode) => tabThroughTable(mode, 'r2', { isClicked: true }),
  },
  { name: "Tab through a row's own controls", run: tabThroughRow },
  { name: 'Arrows, Home and End', run: moveByRow },
  { name: 'Page Up and Page Down', run: moveByPage },
  { name: 'Enter', run: openWithEnter },
  {
    name: 'Drag by keyboard',
    run: (mode) => dragByKeyboard(mode),
  },
  {
    name: 'Drag by keyboard after a click on the row',
    run: (mode) => dragByKeyboard(mode, { isClicked: true }),
  },
  { name: 'Drag by mouse', run: dragByMouse },
  {
    name: 'Focus stays outside when the row it left scrolls back in',
    run: leaveScrolledAwayRow,
    skip: ({ isWindowed }) => !isWindowed && 'every row stays mounted',
  },
];

describe.each(MODES)('Row actions of a $name table', (mode) => {
  it.for(ACTIONS)('$name', async ({ run, skip }, context) => {
    const reason = skip?.(mode);

    if (reason) context.skip(reason);
    await run(mode);
  });
});

// A keyboard drag is global: one a failed test leaves running would take the
// keys of every test after it.
afterEach(async () => {
  if (isVirtualDragging()) await key('{Escape}');
});

/* The actions */

async function tabThroughTable(
  mode: Mode,
  id: string,
  { isClicked = false } = {},
) {
  const plain = { props: { onRowAction: () => {} }, header: [], controls: [] };
  const withControls = {
    props: { ...WITH_CONTROLS, onRowAction: () => {} },
    header: ['header checkbox', 'header name'],
    controls: [`${id} checkbox`, `${id} action`],
  };
  // After a click, the table with controls covers the plain one's stops too.
  const tables = isClicked ? [withControls] : [plain, withControls];

  for (const { props, header, controls } of tables) {
    const { unmount } = renderTable(mode, props);
    const forward = [...header, id, ...controls, 'After'];
    // Back into a tree lands on the row, and into a flat table on its controls.
    const back = [
      ...(mode.isTree ? [] : [...controls].reverse()),
      id,
      ...[...header].reverse(),
      'Before',
    ];

    if (isClicked) await clickRow(id);
    await act(() => outside('Before').focus());

    for (let pass = 0; pass < 2; pass++) {
      for (const stop of forward) await pressTo('{Tab}', stop);
      for (const stop of back) await pressTo('{Shift>}{Tab}{/Shift}', stop);
    }

    unmount();
  }
}

async function tabThroughRow(mode: Mode) {
  renderTable(mode, { ...WITH_CONTROLS, onRowAction: () => {} });
  await focusWithKeys('r4');

  await pressTo('{Tab}', 'r4 checkbox');
  await pressTo('{Tab}', 'r4 action');
  await pressTo('{Shift>}{Tab}{/Shift}', 'r4 checkbox');
  await pressTo('{Shift>}{Tab}{/Shift}', 'r4');
  await pressTo('{Tab}', 'r4 checkbox');
  await pressTo('{Tab}', 'r4 action');
  await pressTo('{Tab}', 'After');
}

async function moveByRow(mode: Mode) {
  const last = rowCount(mode) - 1;

  renderTable(mode, { onRowAction: () => {} });
  await focusWithKeys('r0');

  // Past a row taller than the table, and back.
  for (const id of ['r1', 'r2', 'r3']) await pressTo('{ArrowDown}', id);
  for (const id of ['r2', 'r1']) await pressTo('{ArrowUp}', id);

  await pressTo('{End}', `r${last}`);
  await pressTo('{ArrowUp}', `r${last - 1}`);
  await pressTo('{ArrowDown}', `r${last}`);
  await pressTo('{Home}', 'r0');
  // Again, now that the rows on the way are measured.
  await pressTo('{End}', `r${last}`);
}

async function moveByPage(mode: Mode) {
  renderTable(mode, { onRowAction: () => {} });
  await focusWithKeys('r0');

  // In a tree the keys move focus, by as many rows as tall as the focused one
  // as fit under the header.
  if (mode.isTree) {
    const page = () =>
      Math.max(
        1,
        Math.floor(
          (view().bottom - view().top) /
            document.activeElement!.getBoundingClientRect().height,
        ),
      );
    const first = page();

    expect(first).toBeGreaterThan(1);
    await pressTo('{PageDown}', `r${first}`);

    const second = first + page();

    await pressTo('{PageDown}', `r${second}`);
    await pressTo('{PageUp}', `r${Math.max(0, second - page())}`);

    return;
  }

  // In a flat table they scroll, and focus stays on its row.
  const { clientHeight } = scroller();

  await key('{PageDown}');
  await until(() => {
    expect(scroller().scrollTop).toBeGreaterThan(clientHeight / 2);
    expect(scroller().scrollTop).toBeLessThanOrEqual(clientHeight);
    expect(focused()).toBe('r0');
  });
  await key('{PageUp}');
  await until(() => expect(scroller().scrollTop).toBe(0));
  expectOnRow('r0');
}

async function openWithEnter(mode: Mode) {
  const last = `r${rowCount(mode) - 1}`;

  for (const kind of ['action', 'link']) {
    const open = vi.fn();
    const { unmount } = renderTable(
      mode,
      kind === 'action'
        ? { onRowAction: (row) => open(row.id) }
        : { rowLink: (row) => `/${row.id}` },
      (path) => open(path.slice(1)),
    );

    await focusWithKeys('r1');
    await key('{Enter}');
    await until(() => expect(open.mock.calls).toEqual([['r1']]));

    // A row that only a windowed table's scroll mounts.
    await pressTo('{End}', last);
    await key('{Enter}');
    await until(() => expect(open.mock.calls).toEqual([['r1'], [last]]));
    expectOnRow(last);

    // The link itself is no stop of its own.
    await pressTo('{Tab}', 'After');
    await pressTo('{Shift>}{Tab}{/Shift}', last);
    unmount();
  }
}

async function dragByKeyboard(mode: Mode, { isClicked = false } = {}) {
  const open = vi.fn();
  const moves = renderDraggable(mode, { onRowAction: open });

  if (isClicked) await clickRow('r5');
  else await focusWithKeys('r5');
  open.mockClear();

  // Enter opens the row, so Alt+Enter picks it up. Alt stays down until the
  // drag has its target: letting go of it counts as keyboard use, which hides
  // a drag that a click left without one.
  await key('{Alt>}{Enter}');
  await until(() => expect(dropPlace()).toBe(mode.isTree ? 'r6' : 'after r5'));
  await key('{/Alt}');
  await key('{ArrowDown}');
  await until(() => expect(dropPlace()).toBe(mode.isTree ? 'r7' : 'after r6'));
  await key('{Enter}');

  await until(() => {
    expect(moves).toEqual([mode.isTree ? 'r5 into r7' : 'r4 r6 r5 r7']);
    expectOnRow(mode.isTree ? 'r7' : 'r5');
  });
  expect(open).not.toHaveBeenCalled();
  // The arrows go on from there.
  await pressTo('{ArrowDown}', mode.isTree ? 'r8' : 'r7');
}

async function dragByMouse(mode: Mode) {
  const moves = renderDraggable(mode);

  // r7 first, so that r4 to r7 are all on screen. Then the row the drag takes,
  // as the press that starts a drag focuses it.
  await focusWithKeys('r7');
  await clickRow('r5');

  const data = dragDataTransfer();
  const source = row('r5')!;
  const start = source.getBoundingClientRect();
  const target = row('r6')!.getBoundingClientRect();
  // Low in the row, where a reorder puts the dragged row after it.
  const end = target.top + target.height * 0.8;
  const body = source.closest('tbody')!;

  await act(async () =>
    fireDragEvent(source, 'dragstart', data, start.top + start.height / 2),
  );
  // React Aria marks the dragged row a frame after the drag starts.
  await until(() => expect(source).toHaveAttribute('data-dragging'));
  await act(async () => fireDragEvent(body, 'dragenter', data, end));
  await act(async () => fireDragEvent(body, 'dragover', data, end));
  await until(() => expect(dropPlace()).toBe(mode.isTree ? 'r6' : 'after r6'));
  await act(async () => fireDragEvent(body, 'drop', data, end));
  await act(async () => fireDragEvent(source, 'dragend', data, end));

  await until(() => {
    expect(moves).toEqual([mode.isTree ? 'r5 into r6' : 'r4 r6 r5 r7']);
    expectOnRow(mode.isTree ? 'r6' : 'r5');
  });
}

async function leaveScrolledAwayRow(mode: Mode) {
  renderTable(mode, { onRowAction: () => {} });
  await focusWithKeys('r1');

  await act(() => {
    scroller().scrollTop = 5000;
  });
  await until(() => expect(row('r1')).toBeNull());
  await act(() => realInput.click(outside('After')));
  await act(() => {
    scroller().scrollTop = 0;
  });
  await until(() => expect(row('r1')).not.toBeNull());
  await key('typed');
  expect(outside('After')).toHaveFocus();
  expect(outside('After')).toHaveValue('typed');
}

/* The table */

const SENTENCE = 'A sentence that wraps over many lines in a narrow column. ';
// How many sentences each row holds, over and over: from one line to taller
// than the table. The rows a drag passes, r4 to r7, fit in it together.
const SENTENCES = [0, 1, 4, 1, 0, 0, 0, 0];

const rowCount = ({ isWindowed }: Mode) => (isWindowed ? 200 : 16);

/** `r0`, `r1`, … from top to bottom: in a tree, each fourth holds the next 3. */
function makeRows(mode: Mode): Row[] {
  const rows = Array.from({ length: rowCount(mode) }, (_, index): Row => ({
    id: `r${index}`,
    name: `Record ${index}`,
    text: SENTENCE.repeat(SENTENCES[index % SENTENCES.length]) || 'Short',
  }));

  if (!mode.isTree) return rows;

  return rows
    .filter((_, index) => index % 4 === 0)
    .map((parent, index) => ({
      ...parent,
      children: rows.slice(index * 4 + 1, index * 4 + 4),
    }));
}

const WITH_CONTROLS: Partial<CubeItemTableProps<Row>> = {
  selectionMode: 'multiple',
  columns: [
    { key: 'name', title: 'Name', isRowHeader: true, isSortable: true },
    { key: 'text', title: 'Text', width: 110, autoHeight: true },
  ],
  primaryRowAction: () => (
    <ItemTable.RowAction icon={<EditIcon />} tooltip="Edit" />
  ),
};

/** The table between a button and an input. `props` add what an action needs. */
function renderTable(
  mode: Mode,
  props: Partial<CubeItemTableProps<Row>>,
  navigate: (path: string) => void = () => {},
) {
  const data = makeRows(mode);

  function Table() {
    const [rows, setRows] = useState(data);

    return (
      <ItemTable<Row>
        aria-label="Records"
        columns={[
          { key: 'name', title: 'Name', isRowHeader: true, width: 190 },
          { key: 'text', title: 'Text', width: 110, autoHeight: true },
        ]}
        getRowChildren={mode.isTree ? (item) => item.children : undefined}
        defaultExpandedKeys={data.map(({ id }) => id)}
        isVirtualized={mode.isWindowed}
        height="320px"
        width="400px"
        paginationMode="off"
        {...props}
        data={rows}
        onReorder={(keys, next) => {
          props.onReorder?.(keys, next);
          setRows(next);
        }}
      />
    );
  }

  return render(
    <Root
      navigation={{
        useHref: String,
        useNavigate: () => (to) => navigate(String(to)),
      }}
    >
      <button type="button" aria-label="Before" />
      <Table />
      <input aria-label="After" />
    </Root>,
  );
}

/**
 * A table whose rows drag: to another place, or in a tree, which has no
 * reorder, onto another row. Returns the moves it reports.
 */
function renderDraggable(
  mode: Mode,
  props: Partial<CubeItemTableProps<Row>> = {},
) {
  const moves: string[] = [];

  renderTable(mode, {
    ...props,
    ...(mode.isTree
      ? {
          dropOnRow: {
            isTarget: () => true,
            onDrop: (dragged, target) => {
              const ids = dragged.map(({ id }) => id).join(' ');

              moves.push(`${ids} into ${target.id}`);
            },
          },
        }
      : {
          isReorderable: true,
          // The places a drag here can change.
          onReorder: (keys) => moves.push(keys.slice(4, 8).join(' ')),
        }),
  });

  return moves;
}

/* What the user does and sees */

const table = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const scroller = () => table().parentElement!;
const row = (id: string) =>
  table().querySelector<HTMLElement>(
    `tr[data-element="Row"][data-key="${id}"]`,
  );
const outside = (name: 'Before' | 'After') => screen.getByLabelText(name);

const key = (input: string) => act(() => realInput.keyboard(input));

/** Presses `input` once, which moves focus to `stop`. A row ends in view. */
async function pressTo(input: string, stop: string) {
  await key(input);
  if (stop.match(/^r\d+$/)) await until(() => expectOnRow(stop));
  else await vi.waitFor(() => expectFocused(stop));
}

/** Goes to a row as a keyboard user does: Tab, then the arrow keys. */
async function focusWithKeys(id: string) {
  await until(() => expect(row('r0')).not.toBeNull());
  await act(() => outside('Before').focus());
  // At most past the header's controls.
  for (let press = 0; press < 4 && focused() !== 'r0'; press++)
    await key('{Tab}');
  if (id !== 'r0') await key(`{ArrowDown>${id.slice(1)}/}`);
  await until(() => expectOnRow(id));
}

/** Clicks a row's text, which leaves focus on the row. */
async function clickRow(id: string) {
  await until(() => expect(row(id)).not.toBeNull());
  await act(() =>
    realInput.click(row(id)!.querySelector('[data-qa="TextItem"]')!),
  );
  await until(() => expectFocused(id));
}

/** What has focus: `r1`, `r1 checkbox`, `header name`, `After`. */
function focused() {
  const element = document.activeElement as HTMLElement;
  const owner = element.closest<HTMLElement>('tr[data-key]');
  const header = element.closest<HTMLElement>('th[data-key]');

  if (element === owner) return owner.dataset.key;
  if (!table().contains(element)) return element.getAttribute('aria-label');

  const place = owner ? owner.dataset.key : 'header';

  if (element.matches('input[type="checkbox"]')) return `${place} checkbox`;
  if (element === header) return `header ${header.dataset.key}`;

  return `${place} ${element.matches('button') ? 'action' : element.tagName}`;
}

const expectFocused = (stop: string) => expect(focused()).toBe(stop);

/** Where the table shows rows: under its header, down to its bottom edge. */
function view() {
  const { top } = scroller().getBoundingClientRect();

  return {
    top: table().querySelector('thead')!.getBoundingClientRect().bottom,
    bottom: top + scroller().clientTop + scroller().clientHeight,
  };
}

/** The row has focus and is in view: all of it, or its start when it's taller. */
function expectOnRow(id: string) {
  expectFocused(id);

  const { top, bottom } = view();
  const bounds = row(id)!.getBoundingClientRect();

  expect(bounds.top).toBeGreaterThanOrEqual(top - 1);
  if (bounds.height > bottom - top) expect(bounds.top).toBeLessThan(top + 2);
  else expect(bounds.bottom).toBeLessThanOrEqual(bottom + 1);
}

/** Where the drag would drop: a row it would land on, or `after r5`. */
function dropPlace() {
  const target = table().querySelector<HTMLElement>('[data-drop-target]');

  if (!target) return null;
  if (target.dataset.element === 'Row') return target.dataset.key;

  const rows = Array.from(
    table().querySelectorAll<HTMLElement>('tr[data-element="Row"]'),
  );
  const above = rows.findLast(
    (element) =>
      element.compareDocumentPosition(target) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  );

  return above ? `after ${above.dataset.key}` : 'before the first row';
}

/** Waits until `check` passes while nothing scrolls or moves. */
async function until(check: () => void) {
  const nextFrame = () => new Promise(requestAnimationFrame);
  const place = () =>
    [
      scroller().scrollTop,
      document.activeElement?.getBoundingClientRect().top,
    ].join();

  await vi.waitFor(
    async () => {
      for (let still = 0, last = place(); still < 2;) {
        await nextFrame();
        still = place() === last ? still + 1 : 0;
        last = place();
      }
      check();
    },
    { timeout: 5000, interval: 16 },
  );
}
