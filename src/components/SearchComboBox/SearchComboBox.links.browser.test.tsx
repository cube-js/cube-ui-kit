import { userEvent } from 'vitest/browser';

import { act, render, screen, waitFor } from '../../test';
import { Root } from '../Root/Root';

import { SearchComboBox } from './SearchComboBox';

describe('SearchComboBox native navigation', () => {
  async function requests(path: string) {
    const all: { url: string }[] = await (
      await fetch('/__menu-link-test/requests')
    ).json();
    return all.filter((request) => request.url === path);
  }

  function renderSearch(path: string, withRouter = true) {
    const navigate = vi.fn();
    const onSelect = vi.fn();
    const field = (
      <SearchComboBox label="Search" onSelect={onSelect}>
        <SearchComboBox.Item key="create">Create workbook</SearchComboBox.Item>
        <SearchComboBox.Item key="sales" to={path}>
          Sales workbook
        </SearchComboBox.Item>
      </SearchComboBox>
    );

    render(
      withRouter ? (
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          {field}
        </Root>
      ) : (
        <Root>{field}</Root>
      ),
    );

    return { navigate, onSelect, input: screen.getByRole('combobox') };
  }

  async function findSales(input: HTMLElement) {
    await userEvent.click(input);
    await userEvent.fill(input, 'Sales');
    const option = await screen.findByRole('option', {
      name: 'Sales workbook',
    });
    await waitFor(() =>
      expect(input).toHaveAttribute('aria-activedescendant', option.id),
    );

    return option;
  }

  it('opens a suggestion natively with Meta+Enter and keeps the text and list', async () => {
    const path = '/__menu-link-test/search-meta-enter';
    const { navigate, onSelect, input } = renderSearch(path);

    await findSales(input);
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');

    await waitFor(async () => expect(await requests(path)).toHaveLength(1));
    expect(navigate).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('Sales');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it.each(['Control', 'Meta', 'Shift', 'Alt'] as const)(
    'leaves a %s-click native without picking the suggestion',
    async (modifier) => {
      const { navigate, onSelect, input } = renderSearch(
        `/__menu-link-test/search-${modifier.toLowerCase()}-click`,
      );
      const option = await findSales(input);
      const clicks: MouseEvent[] = [];
      const record = (event: MouseEvent) => clicks.push(event);
      document.addEventListener('click', record, true);
      document.addEventListener('contextmenu', record, true);
      try {
        await act(async () => {
          await userEvent.click(option, { modifiers: [modifier] });
        });
        expect(clicks).toHaveLength(1);
        expect(clicks[0].isTrusted).toBe(true);
        expect(clicks[0].defaultPrevented).toBe(false);
        expect(navigate).not.toHaveBeenCalled();
        expect(onSelect).not.toHaveBeenCalled();
        expect(input).toHaveValue('Sales');
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      } finally {
        document.removeEventListener('click', record, true);
        document.removeEventListener('contextmenu', record, true);
      }
    },
  );

  it.each(['middle', 'right'] as const)(
    'preserves the trusted native %s-click',
    async (button) => {
      const path = `/__menu-link-test/search-${button}-click`;
      const { navigate, onSelect, input } = renderSearch(path);
      const option = await findSales(input);
      const events: MouseEvent[] = [];
      const eventName = button === 'middle' ? 'auxclick' : 'contextmenu';
      const record = (event: MouseEvent) => events.push(event);
      document.addEventListener(eventName, record, true);
      try {
        await userEvent.click(option, { button });
        expect(events).toHaveLength(1);
        expect(events[0].isTrusted).toBe(true);
        expect(events[0].defaultPrevented).toBe(false);
        expect(option).toHaveAttribute('href', path);
        expect(navigate).not.toHaveBeenCalled();
        expect(onSelect).not.toHaveBeenCalled();
      } finally {
        document.removeEventListener(eventName, record, true);
      }
    },
  );

  it('routes a plain click once and keeps the anchor from opening it again', async () => {
    const path = '/__menu-link-test/search-plain-click';
    const { navigate, onSelect, input } = renderSearch(path);
    const option = await findSales(input);
    const clicks: MouseEvent[] = [];
    const record = (event: MouseEvent) => clicks.push(event);
    document.addEventListener('click', record);
    try {
      await userEvent.click(option);
      expect(navigate).toHaveBeenCalledExactlyOnceWith(path, undefined);
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(
        'sales',
        'Sales workbook',
      );
      expect(clicks.every((event) => event.defaultPrevented)).toBe(true);
      expect(input).toHaveValue('');
      expect(await requests(path)).toHaveLength(0);
    } finally {
      document.removeEventListener('click', record);
    }
  });

  it('opens a plain click natively once without a router', async () => {
    const path = '/__menu-link-test/search-default-adapter';
    const { onSelect, input } = renderSearch(path, false);
    const option = await findSales(input);

    await userEvent.click(option);

    await waitFor(async () => expect(await requests(path)).toHaveLength(1));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('sales', 'Sales workbook');
  });
});
