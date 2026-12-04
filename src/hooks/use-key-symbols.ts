import { useI18n } from '../i18n/use-i18n';

import { useIsDarwin } from './use-is-darwin';

/** A key name a screen reader speaks, under `hotKeys.keys` in the locales. */
type KeyName =
  | 'command'
  | 'control'
  | 'option'
  | 'shift'
  | 'windows'
  | 'alt'
  | 'return'
  | 'enter'
  | 'escape'
  | 'space'
  | 'backspace'
  | 'delete'
  | 'up'
  | 'down'
  | 'left'
  | 'right';

interface Key {
  /** What the cap shows for this key. */
  symbol: string;
  /**
   * Its spoken name. A key without one is spoken as the cap shows it, with
   * each glyph in it spoken by its key's name (see `GLYPHS`).
   */
  name?: KeyName;
}

type Platform = 'mac' | 'pc';

/**
 * Each platform's modifiers, in the order its style guide writes them, with
 * the names an author may use for each: Apple's Control, Option, Shift,
 * Command (`⇧⌘Z`), and Microsoft's Windows, Ctrl, Alt, Shift (`Ctrl+Shift+Z`).
 */
const MODIFIERS: Record<Platform, [aliases: string[], key: Key][]> = {
  mac: [
    [['ctrl', 'control'], { symbol: '⌃', name: 'control' }],
    [['alt', 'option'], { symbol: '⌥', name: 'option' }],
    [['shift'], { symbol: '⇧', name: 'shift' }],
    [['mod', 'meta', 'cmd', 'command'], { symbol: '⌘', name: 'command' }],
  ],
  pc: [
    [
      ['meta', 'win', 'windows', 'cmd', 'command'],
      { symbol: 'Win', name: 'windows' },
    ],
    [['mod', 'ctrl', 'control'], { symbol: 'Ctrl', name: 'control' }],
    [['alt', 'option'], { symbol: 'Alt', name: 'alt' }],
    [['shift'], { symbol: 'Shift', name: 'shift' }],
  ],
};

const RETURN: Record<Platform, Required<Key>> = {
  mac: { symbol: '↩', name: 'return' },
  pc: { symbol: 'Enter', name: 'enter' },
};

/* keys that look the same on every platform */
const KEYS: Record<string, Key> = {
  esc: { symbol: 'Esc', name: 'escape' },
  escape: { symbol: 'Esc', name: 'escape' },
  space: { symbol: '␣', name: 'space' },
  backspace: { symbol: '⌫', name: 'backspace' },
  delete: { symbol: '⌦', name: 'delete' },
  up: { symbol: '↑', name: 'up' },
  arrowup: { symbol: '↑', name: 'up' },
  down: { symbol: '↓', name: 'down' },
  arrowdown: { symbol: '↓', name: 'down' },
  left: { symbol: '←', name: 'left' },
  arrowleft: { symbol: '←', name: 'left' },
  right: { symbol: '→', name: 'right' },
  arrowright: { symbol: '→', name: 'right' },
};

/**
 * The glyphs HotKeys draws, which a caller may also write in place of a key's
 * name: the cap draws the glyph as written and speaks the key's name. A
 * modifier glyph is Apple's own, so it keeps its Apple name on every platform.
 */
const GLYPHS: Record<string, KeyName> = {
  '↵': 'enter',
  '↩': 'enter',
  '⌫': 'backspace',
  '⌦': 'delete',
  '↑': 'up',
  '↓': 'down',
  '←': 'left',
  '→': 'right',
  '␣': 'space',
  '⌘': 'command',
  '⇧': 'shift',
  '⌥': 'option',
  '⌃': 'control',
};

const MODIFIER_GLYPHS = MODIFIERS.mac.map(([, key]) => key.symbol);

/** Splits text around each glyph: "⌘K" → "⌘", "K"; "↑↓" → "↑", "↓". */
const GLYPH = new RegExp(`([${Object.keys(GLYPHS).join('')}])`);

export interface KeyCombination {
  /** The whole combination as one cap shows it: `⇧⌘Z` on macOS, `Ctrl+Shift+Z` elsewhere. */
  text: string;
  /** The keys' names in the order shown, for a screen reader: "Shift Command Z". */
  label: string;
}

/**
 * useKeySymbols
 * -------------
 * Turns an author string such as
 *   "mod+shift+z, ctrl+k"
 * into one entry per alternative, its modifiers sorted in the platform's order:
 *   macOS: ⇧⌘Z ("Shift Command Z"), ⌃K ("Control K")
 *   other: Ctrl+Shift+Z ("Control Shift Z"), Ctrl+K ("Control K")
 * Glyphs are drawn as written and spoken by name: "↑↓, ⌫" gives ↑↓
 * ("Up Arrow, Down Arrow") and ⌫ ("Backspace").
 */
export function useKeySymbols(combo: string): KeyCombination[] {
  const isDarwin = useIsDarwin(); // ⌘ by default during SSR
  const platform: Platform = isDarwin ? 'mac' : 'pc';
  const { t } = useI18n();

  const names: Record<KeyName, string> = {
    command: t('hotKeys.keys.command', 'Command'),
    control: t('hotKeys.keys.control', 'Control'),
    option: t('hotKeys.keys.option', 'Option'),
    shift: t('hotKeys.keys.shift', 'Shift'),
    windows: t('hotKeys.keys.windows', 'Windows'),
    alt: t('hotKeys.keys.alt', 'Alt'),
    return: t('hotKeys.keys.return', 'Return'),
    enter: t('hotKeys.keys.enter', 'Enter'),
    escape: t('hotKeys.keys.escape', 'Escape'),
    space: t('hotKeys.keys.space', 'Space'),
    backspace: t('hotKeys.keys.backspace', 'Backspace'),
    delete: t('hotKeys.keys.delete', 'Delete'),
    up: t('hotKeys.keys.up', 'Up Arrow'),
    down: t('hotKeys.keys.down', 'Down Arrow'),
    left: t('hotKeys.keys.left', 'Left Arrow'),
    right: t('hotKeys.keys.right', 'Right Arrow'),
  };

  /**
   * What a screen reader says for a key HotKeys has no name for, written as
   * the cap shows it: each glyph by its key's name, the rest as written. A
   * modifier glyph is held with the key after it ("⌘K": "Command K"); other
   * keys side by side are separate keys ("↑↓": "Up Arrow, Down Arrow").
   */
  const speak = (text: string) =>
    text
      .split(GLYPH)
      .map((piece) => piece.trim())
      .filter(Boolean)
      .map((piece, index, pieces) => {
        const name = GLYPHS[piece];
        // the Enter key is Return on a Mac, as it is when written `enter`
        const spoken = name
          ? names[name === 'enter' ? RETURN[platform].name : name]
          : piece;

        if (index === 0) return spoken;

        return MODIFIER_GLYPHS.includes(pieces[index - 1])
          ? ` ${spoken}`
          : `, ${spoken}`;
      })
      .join('');

  /** split on commas, trim each alternative */
  return combo
    .split(',')
    .map((raw) => raw.trim().toLowerCase())
    .filter(Boolean) // drop empty fragments
    .map((alternative) => {
      const parts = alternative
        .split('+')
        .map((part) => part.trim())
        .filter(Boolean);
      const modifiers = MODIFIERS[platform];
      const isModifier = (part: string) =>
        modifiers.some(([aliases]) => aliases.includes(part));
      const keys: Key[] = [
        // the platform's order, whatever order the author wrote them in
        ...modifiers
          .filter(([aliases]) => parts.some((part) => aliases.includes(part)))
          .map(([, key]) => key),
        ...parts
          .filter((part) => !isModifier(part))
          .map((part): Key =>
            part === 'enter' || part === 'return'
              ? RETURN[platform]
              : (KEYS[part] ?? { symbol: part.toUpperCase() }),
          ),
      ];

      return {
        text: keys.map((key) => key.symbol).join(platform === 'mac' ? '' : '+'),
        label: keys
          .map((key) => (key.name ? names[key.name] : speak(key.symbol)))
          .join(' '),
      };
    });
}
