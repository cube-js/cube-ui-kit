import { IconFilter2 } from '@tabler/icons-react';
import { render } from '@testing-library/react';

import { FilterIcon } from './FilterIcon';

// Cube's filter icon is Tabler's `filter-2` (three stacked lines), not the
// funnel Tabler names `filter`.
describe('FilterIcon', () => {
  it('draws Tabler filter-2', () => {
    const { getByTestId } = render(
      <>
        <FilterIcon />
        <div data-qa="reference">
          <IconFilter2 />
        </div>
      </>,
    );

    const paths = (root: Element) =>
      [...root.querySelectorAll('svg path')].map((path) =>
        path.getAttribute('d'),
      );

    expect(paths(getByTestId('FilterIcon'))).toEqual(
      paths(getByTestId('reference')),
    );
  });
});
