import { Trans } from 'react-i18next';

import { renderWithRoot, screen } from '../../test';
import { Menu } from '../Menu';

import { HotKeys } from './HotKeys';

/** Each rendered cap, as `[what it shows, what a screen reader says]`. */
const caps = () =>
  Array.from(screen.getByTestId('HotKeys').querySelectorAll('kbd'), (cap) => [
    cap.textContent,
    cap.getAttribute('aria-label'),
  ]);

describe('<HotKeys />', () => {
  describe('on macOS', () => {
    // `useIsDarwin` reads the platform; jsdom reports none, which is Linux.
    beforeEach(() => {
      const platform = vi
        .spyOn(navigator, 'platform', 'get')
        .mockReturnValue('MacIntel');

      return () => platform.mockRestore();
    });

    it.each([
      ['mod+shift+z', '⇧⌘Z', 'Shift Command Z'],
      ['shift+mod+f', '⇧⌘F', 'Shift Command F'],
      ['mod+Enter', '⌘↩', 'Command Return'],
      ['mod+k', '⌘K', 'Command K'],
      ['cmd+shift+alt+ctrl+p', '⌃⌥⇧⌘P', 'Control Option Shift Command P'],
    ])('draws %s as one cap in Apple order', (keys, text, label) => {
      renderWithRoot(<HotKeys>{keys}</HotKeys>);

      expect(caps()).toEqual([[text, label]]);
    });
  });

  describe('on Windows and Linux', () => {
    it.each([
      ['mod+shift+z', 'Ctrl+Shift+Z', 'Control Shift Z'],
      ['shift+mod+f', 'Ctrl+Shift+F', 'Control Shift F'],
      ['mod+Enter', 'Ctrl+Enter', 'Control Enter'],
      [
        'shift+alt+meta+ctrl+p',
        'Win+Ctrl+Alt+Shift+P',
        'Windows Control Alt Shift P',
      ],
    ])('draws %s as one cap in Microsoft notation', (keys, text, label) => {
      renderWithRoot(<HotKeys>{keys}</HotKeys>);

      expect(caps()).toEqual([[text, label]]);
    });
  });

  it('names a single key in words', () => {
    renderWithRoot(<HotKeys>esc, space, up, /</HotKeys>);

    expect(caps()).toEqual([
      ['Esc', 'Escape'],
      ['␣', 'Space'],
      ['↑', 'Up Arrow'],
      ['/', '/'],
    ]);
  });

  it('draws one cap per alternative with "or" between them', () => {
    renderWithRoot(<HotKeys>mod+k, alt+k</HotKeys>);

    expect(caps()).toEqual([
      ['Ctrl+K', 'Control K'],
      ['Alt+K', 'Alt K'],
    ]);
    expect(screen.getByRole('group')).toHaveTextContent(/^Ctrl\+Kor\s*Alt\+K$/);
  });

  // A name on the group would stand in for the keys wherever a tooltip, a
  // menu item or a button reads its text from the hint: Chromium described
  // Redo as "Redo Keyboard shortcuts". jsdom's name computation reads the
  // caps' text instead, so it can't show that; the unnamed group is the fix.
  it('leaves the group unnamed, so text read from the hint says the keys', () => {
    renderWithRoot(
      <Menu aria-label="Edit">
        <Menu.Item key="redo" hotkeys="mod+shift+z">
          Redo
        </Menu.Item>
      </Menu>,
    );

    expect(screen.getByTestId('HotKeys')).not.toHaveAccessibleName();
  });

  it('names the group when asked to', () => {
    renderWithRoot(<HotKeys aria-label="Search">mod+k</HotKeys>);

    expect(screen.getByRole('group', { name: 'Search' })).toBeInTheDocument();
  });

  it('joins an array of text children before parsing', () => {
    renderWithRoot(<HotKeys>{['shift+', 'k, f', 1]}</HotKeys>);

    expect(caps()).toEqual([
      ['Shift+K', 'Shift K'],
      ['F1', 'F1'],
    ]);
  });

  it('renders in a <Trans> component slot', () => {
    renderWithRoot(
      <Trans
        i18nKey="hotkeys.test"
        defaults="Press <hotkeys>shift+k</hotkeys> to search"
        components={{ hotkeys: <HotKeys type="inherit" /> }}
      />,
    );

    expect(caps()).toEqual([['Shift+K', 'Shift K']]);
  });
});
