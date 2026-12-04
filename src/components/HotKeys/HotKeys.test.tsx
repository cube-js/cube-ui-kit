import { Trans } from 'react-i18next';

import { renderWithRoot, screen } from '../../test';
import { readWithScreenReader } from '../../test/screen-reader';
import { Menu } from '../Menu';

import { HotKeys } from './HotKeys';

/**
 * Each rendered cap, as `[what it shows, what a screen reader says]`: the
 * drawing is hidden from screen readers, and the rest of the cap names it.
 */
const caps = () =>
  Array.from(screen.getByTestId('HotKeys').querySelectorAll('kbd'), (cap) => {
    const drawing = cap.querySelector('[aria-hidden="true"]');

    return [
      drawing?.textContent,
      Array.from(cap.childNodes, (node) =>
        node === drawing ? '' : node.textContent,
      ).join(''),
    ];
  });

/** What a screen reader says through the hint, from its caps' names. */
const reading = (names: string[]) => [
  'group',
  ...names.flatMap((name, index) => (index > 0 ? ['or', name] : [name])),
  'end of group',
];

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
      ['mod+↵', '⌘↵', 'Command Return'],
      ['mod+k', '⌘K', 'Command K'],
      ['cmd+shift+alt+ctrl+p', '⌃⌥⇧⌘P', 'Control Option Shift Command P'],
    ])('draws %s as one cap in Apple order', (keys, text, label) => {
      renderWithRoot(<HotKeys>{keys}</HotKeys>);

      expect(caps()).toEqual([[text, label]]);
    });

    it('speaks the Enter glyphs as Return, as it speaks `enter`', () => {
      renderWithRoot(<HotKeys>↵, ↩</HotKeys>);

      expect(caps()).toEqual([
        ['↵', 'Return'],
        ['↩', 'Return'],
      ]);
    });
  });

  describe('on Windows and Linux', () => {
    it.each([
      ['mod+shift+z', 'Ctrl+Shift+Z', 'Control Shift Z'],
      ['shift+mod+f', 'Ctrl+Shift+F', 'Control Shift F'],
      ['mod+Enter', 'Ctrl+Enter', 'Control Enter'],
      ['mod+↵', 'Ctrl+↵', 'Control Enter'],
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

  it('draws one cap per alternative with "or" between them', async () => {
    renderWithRoot(<HotKeys>mod+k, alt+k</HotKeys>);

    expect(caps()).toEqual([
      ['Ctrl+K', 'Control K'],
      ['Alt+K', 'Alt K'],
    ]);
    // Each cap's drawing is hidden, so only its name and the "or" are read.
    expect(await readWithScreenReader(screen.getByTestId('HotKeys'))).toEqual(
      reading(['Control K', 'Alt K']),
    );
  });

  it('hides the drawing from screen readers and the name from sight', () => {
    renderWithRoot(<HotKeys>↵</HotKeys>);

    const cap = screen.getByTestId('HotKeys').querySelector('kbd');
    const name = screen.getByText('Enter');

    // The name is the cap's text, not a label on a role.
    expect(cap).not.toHaveAttribute('role');
    expect(cap).not.toHaveAttribute('aria-label');
    expect(cap?.querySelector('[aria-hidden="true"]')).toHaveTextContent('↵');
    expect(cap).toContainElement(name);
    // The name is visually hidden with `position: absolute`. Unless the cap
    // holds it, it escapes a scroller that isn't positioned and makes an
    // outer one scroll: Chromium showed it, and jsdom has no layout to show it.
    expect(name).toHaveStyle({ position: 'absolute' });
    expect(cap).toHaveStyle({ position: 'relative' });
  });

  // Each glyph family HotKeys draws: the cap keeps the glyph the caller wrote,
  // so it is as wide as before, and a screen reader says the key's name.
  describe('speaks a glyph by its key name', () => {
    it.each([
      [
        'Enter',
        '↵, ↩',
        [
          ['↵', 'Enter'],
          ['↩', 'Enter'],
        ],
      ],
      [
        'Backspace and Delete',
        '⌫, ⌦',
        [
          ['⌫', 'Backspace'],
          ['⌦', 'Delete'],
        ],
      ],
      [
        'arrow',
        '↑↓, ←, →',
        [
          ['↑↓', 'Up Arrow, Down Arrow'],
          ['←', 'Left Arrow'],
          ['→', 'Right Arrow'],
        ],
      ],
      ['Space', '␣', [['␣', 'Space']]],
      // Apple's glyphs keep Apple's names, where `cmd` would say "Windows".
      ['modifier', '⌃⌥⇧⌘K', [['⌃⌥⇧⌘K', 'Control Option Shift Command K']]],
    ])('the %s glyphs', async (_, keys, expected) => {
      renderWithRoot(<HotKeys>{keys}</HotKeys>);

      expect(caps()).toEqual(expected);
      expect(await readWithScreenReader(screen.getByTestId('HotKeys'))).toEqual(
        reading(expected.map(([, name]) => name)),
      );
    });

    it('reads any other character as written', () => {
      renderWithRoot(<HotKeys>↑§</HotKeys>);

      expect(caps()).toEqual([['↑§', 'Up Arrow, §']]);
    });

    it('reads no pause for a space between glyphs', () => {
      renderWithRoot(<HotKeys>↑ ↓</HotKeys>);

      expect(caps()).toEqual([['↑ ↓', 'Up Arrow, Down Arrow']]);
    });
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
