import { server, userEvent } from 'vitest/browser';

import { render, screen, waitFor } from '../../test';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { Menu } from '../Menu/Menu';
import { Root } from '../Root/Root';
import { SearchComboBox } from '../SearchComboBox/SearchComboBox';

// Runs in Chromium and WebKit. WebKit reads a link's modifier keys only from
// an event the user made, and these activations reach the link from a script:
// a key forwarded from a search field, or Enter turned into a click.
const NEW_TAB_KEY = navigator.platform.startsWith('Mac') ? 'Meta' : 'Control';

describe('Native link rows: the new-tab key from the keyboard', () => {
  async function requests(path: string) {
    const all: { url: string; dest?: string }[] = await (
      await fetch('/__menu-link-test/requests')
    ).json();
    return all.filter((request) => request.url === path);
  }

  /**
   * Presses the new-tab key with Enter and checks the link loaded once, in a
   * new tab: a load in this tab is an `iframe` one, the test's own frame.
   */
  async function openInNewTab(path: string) {
    await userEvent.keyboard(`{${NEW_TAB_KEY}>}{Enter}{/${NEW_TAB_KEY}}`);
    await expect.poll(async () => (await requests(path)).length).not.toBe(0);
    // Read again, so a second load that came later still shows.
    expect(await requests(path)).toEqual([
      expect.objectContaining({ dest: 'document' }),
    ]);
  }

  function destination(component: string) {
    return `/__menu-link-test/${component}-${server.browser}`;
  }

  it('opens a highlighted CommandMenu link in a new tab and keeps the search focused', async () => {
    const path = destination('command-menu');
    const navigate = vi.fn();
    const onAction = vi.fn();
    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <CommandMenu onAction={onAction}>
          <CommandMenu.Item key="link" to={path}>
            Saved workbook
          </CommandMenu.Item>
        </CommandMenu>
      </Root>,
    );
    const search = screen.getByRole('searchbox');
    await userEvent.click(search);
    await userEvent.keyboard('{ArrowDown}');
    const link = screen.getByRole('menuitem', { name: 'Saved workbook' });
    await waitFor(() =>
      expect(search).toHaveAttribute('aria-activedescendant', link.id),
    );

    await openInNewTab(path);

    expect(navigate).not.toHaveBeenCalled();
    expect(onAction).toHaveBeenCalledExactlyOnceWith('link', {
      opensElsewhere: true,
    });
    expect(search).toHaveFocus();
  });

  it('opens a focused Menu link in a new tab', async () => {
    const path = destination('menu');
    const navigate = vi.fn();
    const onAction = vi.fn();
    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <Menu aria-label="Workbooks" onAction={onAction}>
          <Menu.Item key="link" to={path}>
            Saved workbook
          </Menu.Item>
        </Menu>
      </Root>,
    );
    await userEvent.tab();
    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Saved workbook' }),
      ).toHaveFocus(),
    );

    await openInNewTab(path);

    expect(navigate).not.toHaveBeenCalled();
    expect(onAction).toHaveBeenCalledExactlyOnceWith('link', {
      opensElsewhere: true,
    });
  });

  it('opens a highlighted SearchComboBox suggestion in a new tab and keeps the text and list', async () => {
    const path = destination('search-combo-box');
    const navigate = vi.fn();
    const onSelect = vi.fn();
    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <SearchComboBox label="Search" onSelect={onSelect}>
          <SearchComboBox.Item key="link" to={path}>
            Saved workbook
          </SearchComboBox.Item>
        </SearchComboBox>
      </Root>,
    );
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.fill(input, 'Saved');
    const option = await screen.findByRole('option', {
      name: 'Saved workbook',
    });
    await waitFor(() =>
      expect(input).toHaveAttribute('aria-activedescendant', option.id),
    );

    await openInNewTab(path);

    expect(navigate).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('Saved');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });
});
