import { page } from 'vitest/browser';

import { act, renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { Button } from '../Button/Button';
import { InfoBadge } from '../InfoBadge/InfoBadge';
import { Menu } from '../Menu/Menu';
import { Select } from '../Select/Select';
import { Tag } from '../Tag/Tag';

import { TooltipProvider } from './TooltipProvider';

import type { ReactElement, RefObject } from 'react';

/**
 * One tooltip shows at a time, whatever opens it. Runs in Chromium and WebKit:
 * a tap, a hover and focus each reach the page as a different run of events.
 */

const ROW = 'The agent no longer exists';
const BADGE = 'Pick another agent';

const tap = (target: Element) =>
  userEvent.pointer({ keys: '[TouchA]', target });

const getTips = () =>
  screen.queryAllByRole('tooltip').map((tooltip) => tooltip.textContent);

const expectTips = (...tips: string[]) =>
  waitFor(() => expect(getTips()).toEqual(tips), { timeout: 2000 });

const badge = <InfoBadge qa="Badge" tooltip={BADGE} />;

const LISTS: [name: string, role: string, list: ReactElement][] = [
  [
    'Menu',
    'menuitem',
    <Menu key="menu" aria-label="Agents" width="240px">
      <Menu.Item key="one" tooltip={ROW} rightIcon={badge}>
        One
      </Menu.Item>
      <Menu.Item key="two">Two</Menu.Item>
    </Menu>,
  ],
  [
    'Select',
    'option',
    <Select
      key="select"
      aria-label="Agent"
      defaultSelectedKey="one"
      width="240px"
    >
      <Select.Item key="one" tooltip={ROW} rightIcon={badge}>
        One
      </Select.Item>
      <Select.Item key="two">Two</Select.Item>
    </Select>,
  ],
];

/** Opens the list and focuses its first item, from the keyboard. */
async function focusItem(role: string, list: ReactElement) {
  renderWithRoot(<div style={{ padding: 100 }}>{list}</div>);

  // Not `Tab`: WebKit skips buttons unless the user turns that on.
  const trigger = screen.queryByRole('button');

  if (trigger) {
    act(() => trigger.focus());
    await userEvent.keyboard('{Enter}');
  } else {
    await userEvent.tab();
  }

  await waitFor(() => expect(screen.getAllByRole(role)[0]).toHaveFocus());
}

beforeEach(async () => page.viewport(1000, 800));

describe('a tap that opens a tooltip', () => {
  it.each(LISTS)(
    'closes the one focus opened on the item, in a %s',
    async (_, role, list) => {
      await focusItem(role, list);
      await expectTips(ROW);

      const target = screen.getAllByTestId('Badge').at(-1)!;

      await tap(target);
      await expectTips(BADGE);

      await tap(target);
      await expectTips();
    },
  );

  it.each<[string, ReactElement]>([
    ['InfoBadge', <InfoBadge key="1" qa="Target" tooltip="Opened" />],
    [
      'Tag',
      <Tag key="2" qa="Target" tooltip="Opened">
        Tag
      </Tag>,
    ],
    [
      'disabled Button',
      <Button key="3" isDisabled qa="Target" tooltip="Opened">
        Export
      </Button>,
    ],
    [
      'TooltipProvider',
      <TooltipProvider key="4" title="Opened">
        {(props, ref) => (
          <span
            {...props}
            ref={ref as RefObject<HTMLSpanElement>}
            data-qa="Target"
          >
            Text
          </span>
        )}
      </TooltipProvider>,
    ],
  ])('closes another, and closes for another: %s', async (_, target) => {
    renderWithRoot(
      <div style={{ padding: 100, display: 'grid', gap: 80 }}>
        {target}
        <Button tooltip="Focused">Save</Button>
        <p>Elsewhere</p>
      </div>,
    );

    const button = screen.getByRole('button', { name: 'Save' });

    // A key first, so the focus is the keyboard's and opens the tooltip.
    await userEvent.keyboard('{ArrowDown}');
    act(() => button.focus());
    await expectTips('Focused');

    await tap(screen.getByTestId('Target'));
    await expectTips('Opened');

    act(() => button.blur());
    await userEvent.keyboard('{ArrowDown}');
    act(() => button.focus());
    await expectTips('Focused');

    await tap(screen.getByTestId('Target'));
    await expectTips('Opened');
    await tap(screen.getByText('Elsewhere'));
    await expectTips();
  });
});
