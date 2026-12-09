import { measureColumnContent } from './use-content-widths';

const tables: HTMLTableElement[] = [];

/** A fixed-layout table whose one cell, with 10px of inline padding, holds `html`. */
function cell(html: string) {
  const table = document.createElement('table');

  table.style.cssText = 'table-layout: fixed; width: 100px';
  table.innerHTML =
    '<tbody><tr><td data-element="Cell" data-key="a" ' +
    'style="padding: 0 10px; overflow: hidden">' +
    html +
    '</td></tr></tbody>';
  document.body.append(table);
  tables.push(table);

  return table;
}

afterEach(() => {
  for (const table of tables.splice(0)) table.remove();
});

describe('measureColumnContent', () => {
  it('counts an SVG at the size it has', () => {
    expect(
      measureColumnContent(cell('<svg width="240" height="8"></svg>'), 'a'),
    ).toBe(260);
  });

  it('measures the children of a display: contents element', () => {
    const text = '<span>A value much wider than its cell</span>';
    const plain = measureColumnContent(cell(text), 'a')!;

    expect(plain).toBeGreaterThan(100);
    expect(
      measureColumnContent(
        cell(`<span style="display: contents">${text}</span>`),
        'a',
      ),
    ).toBe(plain);
  });

  it('skips a display: none child', () => {
    const plain = measureColumnContent(cell('<span>Short</span>'), 'a');

    expect(
      measureColumnContent(
        cell(
          '<span>Short</span>' +
            '<span style="display: none">A hidden value far wider</span>',
        ),
        'a',
      ),
    ).toBe(plain);
  });
});
