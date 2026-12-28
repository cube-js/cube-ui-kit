import { createRef, useEffect } from 'react';

import { renderWithRoot } from '../../test';

import { DataTable } from './DataTable';

import type { CubeDataTableApi } from './types';

// The real virtualizer, as in a consumer's tests: without a layout it mounts no
// rows, and with a mocked height the first ones, in the render after its own.
vi.unmock('@tanstack/react-virtual');

const ROWS = Array.from({ length: 200 }, (_, index) => ({ id: `r${index}` }));
const COLUMNS = [{ key: 'id', title: 'Id' }];

/** Calls as the page mounts, before a virtualizer has any row to show. */
function renderAndScrollTo(rowKey: string) {
  const apiRef = createRef<CubeDataTableApi>();
  let call: Promise<boolean>;

  function Page() {
    useEffect(() => {
      call = apiRef.current!.scrollToCell(rowKey, 'id');
    }, []);

    return (
      <DataTable
        apiRef={apiRef}
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
      />
    );
  }

  renderWithRoot(<Page />);

  return call!;
}

describe('DataTable scrollToCell in a virtualized table without a layout', () => {
  it('says no rather than wait for a row that never mounts', async () => {
    expect(await renderAndScrollTo('r3')).toBe(false);
  });

  it('finds the rows a mocked height mounts, and no other', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100, 40),
    );

    expect(await renderAndScrollTo('r3')).toBe(true);
    expect(await renderAndScrollTo('r150')).toBe(false);
    vi.restoreAllMocks();
  });
});
