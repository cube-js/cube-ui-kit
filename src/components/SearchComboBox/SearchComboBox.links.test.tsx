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

  it('picks and routes a suggestion with Ctrl+Enter on a Mac, where Ctrl opens no tab', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');

    try {
      const { navigate, onSelect, input } = renderSearch();

      await userEvent.type(input, 'Sales');
      await screen.findByRole('option', { name: 'Sales workbook' });
      await userEvent.keyboard('{Control>}{Enter}{/Control}');

      expect(navigate).toHaveBeenCalledExactlyOnceWith('/workbooks/sales', {
        replace: true,
      });
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(
        'sales',
        'Sales workbook',
      );
      expect(input).toHaveValue('');
    } finally {
      vi.restoreAllMocks();
    }
  });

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
    const navigate = vi.fn();
    const onSelect = vi.fn();
    const originalUrl = location.href;

    function renderUnmountedRows(withAdapter = true) {
      const items = (
        <SearchComboBox label="Search" onSelect={onSelect}>
          <SearchComboBox.Item
            key="sales"
            to={{ pathname: '/workbooks/sales', search: '?tab=data' }}
          >
            Sales workbook
          </SearchComboBox.Item>
          <SearchComboBox.Item key="section" to={{ hash: 'sales' }}>
            Sales section
          </SearchComboBox.Item>
          <SearchComboBox.Item key="docs" to="!/docs/sales">
            Sales docs
          </SearchComboBox.Item>
          <SearchComboBox.Item
            key="site"
            href="https://example.com/sales"
            referrerPolicy="no-referrer"
          >
            Sales site
          </SearchComboBox.Item>
        </SearchComboBox>
      );

      render(
        withAdapter ? (
          <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
            {items}
          </Root>
        ) : (
          <Root>{items}</Root>
        ),
      );

      // The commit finds no row anchor, as in the render that shows the list.
      const getElementById = document.getElementById.bind(document);
      vi.spyOn(document, 'getElementById').mockImplementation((id) =>
        id.includes('-option-') ? null : getElementById(id),
      );
      // A native open clicks an anchor outside the page: record it rather
      // than let jsdom, which can't load another document, follow it.
      const { dispatchEvent } = HTMLAnchorElement.prototype;
      const dispatch = vi
        .spyOn(HTMLAnchorElement.prototype, 'dispatchEvent')
        .mockImplementation(function (this: HTMLAnchorElement, event) {
          return this.isConnected ? dispatchEvent.call(this, event) : true;
        });
      const nativeOpens = () =>
        dispatch.mock.contexts.filter(
          (anchor) => !(anchor as HTMLAnchorElement).isConnected,
        ) as HTMLAnchorElement[];

      return { nativeOpens, input: screen.getByRole('combobox') };
    }

    async function commit(input: HTMLElement, query: string, keys: string) {
      await userEvent.clear(input);
      await userEvent.type(input, query);
      await screen.findByRole('option', { name: query });
      await userEvent.keyboard(keys);
    }

    afterEach(() => {
      vi.restoreAllMocks();
      navigate.mockReset();
      onSelect.mockReset();
      history.replaceState(null, '', originalUrl);
    });

    it('routes an in-app destination through the adapter', async () => {
      const { input } = renderUnmountedRows();

      await commit(input, 'Sales workbook', '{Enter}');

      expect(navigate).toHaveBeenCalledExactlyOnceWith(
        { pathname: '/workbooks/sales', search: '?tab=data' },
        undefined,
      );
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(
        'sales',
        'Sales workbook',
      );
    });

    it('follows a Path object without a router as its row would', async () => {
      const { nativeOpens, input } = renderUnmountedRows(false);

      await commit(input, 'Sales section', '{Enter}');

      expect(location.hash).toBe('#sales');
      expect(nativeOpens()).toEqual([]);
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(
        'section',
        'Sales section',
      );
    });

    it('opens an address on another site with its own attributes', async () => {
      const { nativeOpens, input } = renderUnmountedRows();

      await commit(input, 'Sales site', '{Enter}');

      expect(nativeOpens()).toHaveLength(1);
      expect(nativeOpens()[0].href).toBe('https://example.com/sales');
      expect(nativeOpens()[0]).toHaveAttribute('referrerpolicy', 'no-referrer');
      expect(navigate).not.toHaveBeenCalled();
      expect(onSelect).toHaveBeenCalledExactlyOnceWith('site', 'Sales site');
    });

    it('opens no in-app route elsewhere, and a modified Enter keeps the text', async () => {
      const { nativeOpens, input } = renderUnmountedRows();

      await commit(input, 'Sales workbook', '{Meta>}{Enter}{/Meta}');

      expect(nativeOpens()).toEqual([]);
      expect(navigate).not.toHaveBeenCalled();
      expect(onSelect).not.toHaveBeenCalled();
      expect(input).toHaveValue('Sales workbook');

      await commit(input, 'Sales docs', '{Enter}');

      // A new tab needs the row's `href`: the pick goes on without it.
      expect(nativeOpens()).toEqual([]);
      expect(navigate).not.toHaveBeenCalled();
      expect(onSelect).toHaveBeenCalledExactlyOnceWith('docs', 'Sales docs');
    });
  });
});
