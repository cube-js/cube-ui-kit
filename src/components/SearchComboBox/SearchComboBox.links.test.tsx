import { waitFor } from '@testing-library/react';

import { render, screen, userEvent } from '../../test/index';
import { ListBox } from '../ListBox/ListBox';
import { Root } from '../Root/Root';

import { SearchComboBox } from './SearchComboBox';

vi.mock('../../hooks/use-warn');

function renderSearch(
  props: { onSelect?: (key: string, textValue: string) => void } = {},
) {
  const navigate = vi.fn();
  const onSelect = props.onSelect ?? vi.fn();

  render(
    <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
      <SearchComboBox label="Search" onSelect={onSelect}>
        <SearchComboBox.Item key="create">Create workbook</SearchComboBox.Item>
        <SearchComboBox.Item
          key="sales"
          to="/workbooks/sales"
          navigationOptions={{ replace: true }}
        >
          Sales workbook
        </SearchComboBox.Item>
        <SearchComboBox.Item key="docs" href="https://example.com/docs">
          Documentation
        </SearchComboBox.Item>
      </SearchComboBox>
    </Root>,
  );

  return { navigate, onSelect, input: screen.getByRole('combobox') };
}

describe('SearchComboBox navigation items', () => {
  it.each(['Enter', 'click'] as const)(
    'routes a suggestion picked with %s, then selects and clears',
    async (gesture) => {
      const { navigate, onSelect, input } = renderSearch();

      await userEvent.type(input, 'Sales');
      const option = await screen.findByRole('option', {
        name: 'Sales workbook',
      });

      if (gesture === 'Enter') await userEvent.keyboard('{Enter}');
      else await userEvent.click(option);

      expect(navigate).toHaveBeenCalledExactlyOnceWith('/workbooks/sales', {
        replace: true,
      });
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(
        'sales',
        'Sales workbook',
      );
      expect(navigate.mock.invocationCallOrder[0]).toBeLessThan(
        vi.mocked(onSelect).mock.invocationCallOrder[0],
      );
      expect(input).toHaveValue('');
      await waitFor(() =>
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
      );
    },
  );

  it('puts the option on an anchor that covers the row', async () => {
    const { input } = renderSearch();

    await userEvent.type(input, 'Sales');
    const option = await screen.findByRole('option', {
      name: 'Sales workbook',
    });

    expect(option.tagName).toBe('A');
    expect(option).toHaveAttribute('href', '/workbooks/sales');
    expect(option).toHaveAttribute('tabindex', '-1');
    expect(option.closest('li')).toHaveAttribute('role', 'none');
    expect(input).toHaveAttribute('aria-activedescendant', option.id);
  });

  it('keeps an external destination as is and a plain suggestion a plain option', async () => {
    const { navigate, onSelect, input } = renderSearch();

    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');

    const plain = await screen.findByRole('option', {
      name: 'Create workbook',
    });

    expect(plain.tagName).toBe('LI');
    expect(
      screen.getByRole('option', { name: 'Documentation' }),
    ).toHaveAttribute('href', 'https://example.com/docs');

    await userEvent.click(plain);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(
      'create',
      'Create workbook',
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('neither routes nor picks a disabled destination', async () => {
    const navigate = vi.fn();
    const onSelect = vi.fn();

    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <SearchComboBox
          label="Search"
          disabledKeys={['sales']}
          onSelect={onSelect}
        >
          <SearchComboBox.Item key="sales" to="/workbooks/sales">
            Sales workbook
          </SearchComboBox.Item>
        </SearchComboBox>
      </Root>,
    );

    await userEvent.type(screen.getByRole('combobox'), 'Sales');
    const option = await screen.findByRole('option', {
      name: 'Sales workbook',
    });

    expect(option).not.toHaveAttribute('href');
    expect(option).toHaveAttribute('aria-disabled', 'true');

    await userEvent.keyboard('{ArrowDown}{Enter}');
    await userEvent.click(option);

    expect(navigate).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('drops the destination in a list that holds a value', async () => {
    const navigate = vi.fn();
    const onSelectionChange = vi.fn();

    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <ListBox
          aria-label="Workbooks"
          selectionMode="single"
          onSelectionChange={onSelectionChange}
        >
          <SearchComboBox.Item key="sales" to="/workbooks/sales">
            Sales workbook
          </SearchComboBox.Item>
        </ListBox>
      </Root>,
    );

    const option = screen.getByRole('option', { name: 'Sales workbook' });

    expect(option.tagName).toBe('LI');
    expect(option.querySelector('a')).toBeNull();

    await userEvent.click(option);

    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith('sales');
    expect(navigate).not.toHaveBeenCalled();
  });

  describe('when Enter commits before the row mounts', () => {
    function renderUnmountedRows() {
      const navigate = vi.fn();
      const onSelect = vi.fn();

      render(
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          <SearchComboBox label="Search" onSelect={onSelect}>
            <SearchComboBox.Item
              key="sales"
              to={{ pathname: '/workbooks/sales', search: '?tab=data' }}
            >
              Sales workbook
            </SearchComboBox.Item>
            <SearchComboBox.Item key="docs" to="!/docs/sales">
              Sales docs
            </SearchComboBox.Item>
          </SearchComboBox>
        </Root>,
      );

      // The commit finds no row anchor, as in the render that shows the list.
      const getElementById = document.getElementById.bind(document);
      vi.spyOn(document, 'getElementById').mockImplementation((id) =>
        id.includes('-option-') ? null : getElementById(id),
      );
      // A native open clicks an anchor outside the page, which jsdom ignores.
      const dispatch = vi.spyOn(HTMLAnchorElement.prototype, 'dispatchEvent');
      const nativeOpens = () =>
        dispatch.mock.contexts.filter(
          (anchor) => !(anchor as HTMLAnchorElement).isConnected,
        );

      return {
        navigate,
        onSelect,
        nativeOpens,
        input: screen.getByRole('combobox'),
      };
    }

    afterEach(() => vi.restoreAllMocks());

    it('routes an in-app destination, a Path object included, through the adapter', async () => {
      const { navigate, onSelect, input } = renderUnmountedRows();

      await userEvent.type(input, 'Sales work');
      await screen.findByRole('option', { name: 'Sales workbook' });
      await userEvent.keyboard('{Enter}');

      expect(navigate).toHaveBeenCalledExactlyOnceWith(
        { pathname: '/workbooks/sales', search: '?tab=data' },
        undefined,
      );
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(
        'sales',
        'Sales workbook',
      );
    });

    it('opens nothing it needs the row for, and a modified Enter still keeps the text', async () => {
      const { navigate, onSelect, nativeOpens, input } = renderUnmountedRows();

      await userEvent.type(input, 'Sales work');
      await screen.findByRole('option', { name: 'Sales workbook' });
      await userEvent.keyboard('{Meta>}{Enter}{/Meta}');

      expect(nativeOpens()).toEqual([]);
      expect(navigate).not.toHaveBeenCalled();
      expect(onSelect).not.toHaveBeenCalled();
      expect(input).toHaveValue('Sales work');

      await userEvent.clear(input);
      await userEvent.type(input, 'Sales docs');
      await screen.findByRole('option', { name: 'Sales docs' });
      await userEvent.keyboard('{Enter}');

      // A new tab needs the row's `href`: the pick goes on without it.
      expect(nativeOpens()).toEqual([]);
      expect(navigate).not.toHaveBeenCalled();
      expect(onSelect).toHaveBeenCalledExactlyOnceWith('docs', 'Sales docs');
    });
  });
});
