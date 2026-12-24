import { IconFolder, IconStar } from '@tabler/icons-react';

import { renderWithRoot, screen } from '../../test';
import { Avatar } from '../Avatar/Avatar';
import { Item } from '../Item/Item';
import { TextItem } from '../TextItem/TextItem';

import { ItemTable } from './ItemTable';

import type { ReactNode } from 'react';
import type { CubeItemTableProps } from './types';

interface CellRow {
  id: string;
  name: string;
  render?: (name: string) => ReactNode;
}

const icon = <IconFolder />;

const ROWS: CellRow[] = [
  { id: 'text', name: 'Plain text' },
  {
    id: 'text-item',
    name: 'Text item',
    render: (name) => <TextItem>{name}</TextItem>,
  },
  {
    id: 'item',
    name: 'No icon',
    render: (name) => <Item size="inline">{name}</Item>,
  },
  {
    id: 'icon',
    name: 'With icon',
    render: (name) => (
      <Item size="inline" icon={icon}>
        {name}
      </Item>
    ),
  },
  {
    id: 'avatar',
    name: 'With avatar',
    render: (name) => (
      <Item size="inline" icon={<Avatar size="3x">A</Avatar>}>
        {name}
      </Item>
    ),
  },
  {
    id: 'action',
    name: 'With action',
    render: (name) => (
      <Item
        size="inline"
        icon={icon}
        actions={<Item.Action icon={<IconStar />} aria-label="Star" />}
      >
        {name}
      </Item>
    ),
  },
];

function renderTable(props?: Partial<CubeItemTableProps<CellRow>>) {
  return renderWithRoot(
    <ItemTable<CellRow>
      ariaLabel="Cells"
      width="800px"
      data={ROWS}
      selectionMode="multiple"
      columns={[
        {
          key: 'name',
          title: 'Name',
          isRowHeader: true,
          width: 240,
          render: (_, row) => row.render?.(row.name) ?? row.name,
        },
        { key: 'id', title: 'Id' },
      ]}
      {...props}
    />,
  );
}

/** The box of the glyphs, which no padding of an element around them moves. */
function textRect(text: string) {
  const range = document.createRange();

  range.selectNodeContents(screen.getByText(text));

  return range.getBoundingClientRect();
}

const middle = (rect: DOMRect) => (rect.top + rect.bottom) / 2;

const cellOf = (text: string) =>
  screen.getByText(text).closest<HTMLElement>('td, th')!;

describe('ItemTable cell alignment', () => {
  it('starts every kind of cell content where the header text starts', async () => {
    renderTable();

    await screen.findByText('Plain text');

    const { left } = textRect('Name');

    for (const { name } of ROWS) {
      const start =
        cellOf(name)
          .querySelector('[data-element="Icon"] > *')
          ?.getBoundingClientRect() ?? textRect(name);

      expect(start.left, name).toBeCloseTo(left, 1);
    }
  });

  it('keeps the text of every cell on the middle of its row', async () => {
    renderTable();

    await screen.findByText('Plain text');

    const offset = (name: string) =>
      middle(textRect(name)) - middle(cellOf(name).getBoundingClientRect());

    for (const { name } of ROWS) {
      expect(offset(name), name).toBeCloseTo(offset('Plain text'), 1);
    }
  });

  it('keeps rows with an avatar or an action as tall as a text row', async () => {
    renderTable();

    await screen.findByText('Plain text');

    const { height } = cellOf('Plain text').getBoundingClientRect();

    for (const { name } of ROWS) {
      expect(cellOf(name).getBoundingClientRect().height, name).toBe(height);
    }
  });
});

describe('ItemTable cell alignment at the end', () => {
  it('ends a short value where plain text ends', async () => {
    renderTable({
      data: [
        { id: 'a', name: '5' },
        {
          id: 'b',
          name: '6',
          render: (name) => <Item size="inline">{name}</Item>,
        },
      ],
      columns: [
        {
          key: 'name',
          title: 'Name',
          align: 'end',
          width: 240,
          render: (_, row) => row.render?.(row.name) ?? row.name,
        },
      ],
    });

    await screen.findByText('5');

    expect(textRect('6').right).toBeCloseTo(textRect('5').right, 1);
  });
});

describe('ItemTable checkbox column', () => {
  it.each(['xsmall', 'small', 'medium', 'large', 'xlarge'] as const)(
    'leaves half of the cell padding around the checkbox at size %s',
    async (size) => {
      renderTable({ size });

      const checkboxes = await screen.findAllByRole('checkbox');

      expect(checkboxes).toHaveLength(ROWS.length + 1);

      for (const checkbox of checkboxes) {
        const cell = checkbox.closest('td, th')!.getBoundingClientRect();
        const box = checkbox
          .parentElement!.querySelector('[data-element="Input"]')!
          .getBoundingClientRect();

        expect(cell.width).toBe(32);
        expect(box.width).toBe(16);
        expect((box.left + box.right) / 2).toBe((cell.left + cell.right) / 2);
      }

      // The next column keeps its whole padding.
      const header = screen.getByRole('columnheader', { name: 'Name' });

      expect(
        textRect('Name').left - header.getBoundingClientRect().left,
      ).toBeCloseTo(16, 1);
    },
  );

  it.each(['xsmall', 'medium'] as const)(
    'gives every checkbox a 24px target at size %s, in rows as tall as before',
    async (size) => {
      renderTable({ size });

      const rowHeight = size === 'xsmall' ? 29 : 41;

      for (const checkbox of await screen.findAllByRole('checkbox')) {
        const { left, right, top, bottom } = checkbox.getBoundingClientRect();
        const cell = checkbox.closest('td, th')!;

        for (const x of [left + 0.5, right - 0.5]) {
          for (const y of [top + 0.5, bottom - 0.5]) {
            expect(document.elementFromPoint(x, y)).toBe(checkbox);
          }
        }

        expect(right - left).toBe(24);
        expect(bottom - top).toBe(24);
        expect(cell.getBoundingClientRect().height).toBe(
          cell.tagName === 'TH' ? 33 : rowHeight,
        );
      }
    },
  );
});
