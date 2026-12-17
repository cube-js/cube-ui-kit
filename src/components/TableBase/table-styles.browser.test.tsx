import { renderWithRoot, screen } from '../../test';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';

import type { Styles } from '@tenphi/tasty';
import type { ReactElement } from 'react';

interface Row {
  id: string;
  name: string;
  region: string;
}

const DATA: Row[] = [{ id: 'a', name: 'Alpha', region: 'EMEA' }];

/** The computed value of `property: value`, read off a bare element. */
function resolved(property: 'color' | 'fontSize', value: string): string {
  const probe = document.createElement('span');

  probe.style[property] = value;
  document.body.appendChild(probe);

  try {
    return getComputedStyle(probe)[property];
  } finally {
    probe.remove();
  }
}

const tokenColor = (token: string) =>
  resolved('color', `var(--${token}-color)`);

function header(table: string, key: string): HTMLElement {
  return screen
    .getByRole('grid', { name: table })
    .querySelector<HTMLElement>(
      `[data-element="HeaderCell"][data-key="${key}"]`,
    )!;
}

function cell(table: string, key: string): HTMLElement {
  return screen
    .getByRole('grid', { name: table })
    .querySelector<HTMLElement>(
      `tr[data-element="Row"] [data-element="Cell"][data-key="${key}"]`,
    )!;
}

// `TableView` merges a table's `styles` with the adapter's own sub-element
// styles. A spread there replaced `styles.HeaderCell` with the adapter's
// `headerPreset`, and `styles.Cell` with a column tint.
describe('table styles sub-elements', () => {
  const adapters: [string, (styles: Styles) => ReactElement][] = [
    [
      'ItemTable',
      (styles) => (
        <ItemTable
          ariaLabel="Table"
          rowKey="id"
          data={DATA}
          columns={[{ key: 'name', title: 'Name' }]}
          styles={styles}
        />
      ),
    ],
    [
      'DataTable',
      (styles) => (
        <DataTable
          ariaLabel="Table"
          rowKey="id"
          data={DATA}
          columns={[{ key: 'name', title: 'Name' }]}
          styles={styles}
        />
      ),
    ],
  ];

  it.each(adapters)(
    '%s applies styles.HeaderCell, over its default preset',
    (_, render) => {
      renderWithRoot(
        render({ HeaderCell: { color: '#purple-text', preset: 't2' } }),
      );

      const cellStyle = getComputedStyle(header('Table', 'name'));

      expect(cellStyle.color).toBe(tokenColor('purple-text'));
      expect(cellStyle.fontSize).toBe(
        resolved('fontSize', 'var(--t2-font-size)'),
      );
    },
  );

  it('keeps the dedicated props and the tints over styles', () => {
    renderWithRoot(
      <ItemTable
        ariaLabel="Tinted"
        rowKey="id"
        data={DATA}
        columns={[
          { key: 'name', title: 'Name' },
          { key: 'region', title: 'Region', color: 'danger' },
        ]}
        styles={{
          HeaderCell: { color: '#purple-text' },
          Cell: { color: '#purple-text' },
        }}
        headerCellStyles={{ color: '#danger-text' }}
      />,
    );

    // `headerCellStyles` wins where both set the same property.
    expect(getComputedStyle(header('Tinted', 'name')).color).toBe(
      tokenColor('danger-text'),
    );

    // `styles.Cell` reaches both columns, and the tint still fills its own.
    const plain = getComputedStyle(cell('Tinted', 'name'));
    const tinted = getComputedStyle(cell('Tinted', 'region'));

    expect(plain.color).toBe(tokenColor('purple-text'));
    expect(tinted.color).toBe(tokenColor('purple-text'));
    expect(tinted.backgroundColor).not.toBe(plain.backgroundColor);
  });
});
