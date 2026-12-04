import { act } from '@testing-library/react';
import { ReactElement } from 'react';

import { ButtonSplit } from '../components/ButtonSplit/ButtonSplit';
import { ColorInput } from '../components/ColorInput/ColorInput';
import { ColorPicker } from '../components/ColorPicker/ColorPicker';
import { ColorSwatchGroup } from '../components/ColorSwatchGroup/ColorSwatchGroup';
import { CommandMenu } from '../components/CommandMenu/CommandMenu';
import { HotKeys } from '../components/HotKeys/HotKeys';
import { Layout } from '../components/Layout';
import { PanelToggle } from '../components/PanelToggle/PanelToggle';
import { TextInputMapper } from '../components/TextInputMapper/TextInputMapper';
import { Tree } from '../components/Tree/Tree';
import { renderWithRoot, screen, userEvent } from '../test';

import { getI18n } from './index';

/**
 * Accessible names a component sets itself, found by their German text. A
 * name left as an English literal would be read out in English to every
 * screen reader user, whatever their language.
 */
const CASES: [string, ReactElement, string, string][] = [
  [
    'ButtonSplit menu button',
    <ButtonSplit actions={[{ key: 'deploy', label: 'Deploy' }]} />,
    'button',
    'Weitere Optionen',
  ],
  [
    'CommandMenu list',
    <CommandMenu aria-label="Befehle">
      <CommandMenu.Item key="save">Speichern</CommandMenu.Item>
    </CommandMenu>,
    'menu',
    'Befehlsmenü',
  ],
  [
    'CommandMenu loading indicator',
    <CommandMenu isLoading aria-label="Befehle">
      <CommandMenu.Item key="save">Speichern</CommandMenu.Item>
    </CommandMenu>,
    'progressbar',
    'Befehle werden geladen',
  ],
  [
    'Layout.Panel resize handle',
    <Layout>
      <Layout.Panel isResizable side="left" size={200}>
        Inhalt
      </Layout.Panel>
    </Layout>,
    'separator',
    'Größe des linken Panels ändern',
  ],
  [
    'Layout.Pane resize handle',
    <Layout>
      <Layout.Pane isResizable>Inhalt</Layout.Pane>
    </Layout>,
    'separator',
    'Bereichsgröße ändern (rechts)',
  ],
  [
    'PanelToggle',
    <PanelToggle side="right" />,
    'button',
    'Rechtes Panel ein- oder ausblenden',
  ],
  [
    'Tree',
    <Tree treeData={[{ key: 'root', title: 'Wurzel' }]} />,
    'treegrid',
    'Baum',
  ],
  [
    'ColorInput trigger',
    <ColorInput aria-label="Markenfarbe" />,
    'button',
    'Farbauswahl öffnen',
  ],
  [
    'ColorSwatchGroup without a label',
    <ColorSwatchGroup colors={['#ff0000']} />,
    'radiogroup',
    'Farben',
  ],
  [
    'ColorSwatchGroup custom color',
    <ColorSwatchGroup allowCustom aria-label="Palette" colors={['#ff0000']} />,
    'button',
    'Benutzerdefinierte Farbe',
  ],
  [
    'TextInputMapper add button',
    <TextInputMapper aria-label="Variablen" />,
    'button',
    'Zuordnung',
  ],
];

describe('accessible names in another language', () => {
  beforeEach(async () => {
    await act(async () => {
      await getI18n().changeLanguage('de-DE');
    });
  });

  afterEach(async () => {
    await act(async () => {
      await getI18n().changeLanguage('en-US');
    });
  });

  it.each(CASES)('translates the %s', async (_, element, role, name) => {
    renderWithRoot(element);

    expect(await screen.findByRole(role, { name })).toBeInTheDocument();
  });

  it('translates the open ColorPicker', async () => {
    renderWithRoot(
      <ColorPicker aria-label="Markenfarbe" swatches={['#ff0000']} />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Markenfarbe/ }));

    expect(
      await screen.findByRole('dialog', { name: 'Farbauswahl' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Farbwert' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: 'Palette' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: 'Farbraum' }),
    ).toBeInTheDocument();
  });

  // A cap's drawing is hidden from screen readers, and its keys' names are
  // text inside it, for a key name and a glyph alike.
  it('translates the key names a HotKeys combination speaks', () => {
    renderWithRoot(<HotKeys>mod+shift+k, ↑↓</HotKeys>);

    expect(screen.getByText('Strg Umschalt K')).toBeInTheDocument();
    expect(
      screen.getByText('Pfeil nach oben, Pfeil nach unten'),
    ).toBeInTheDocument();
  });

  it('translates the word between two HotKeys combinations', () => {
    renderWithRoot(<HotKeys>mod+k, ctrl+k</HotKeys>);

    expect(screen.getByText('oder')).toBeInTheDocument();
  });
});
