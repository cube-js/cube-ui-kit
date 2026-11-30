import { ReactNode, useState } from 'react';
import { userEvent } from 'vitest/browser';

import { act, renderWithRoot, screen, waitFor } from '../../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../../test/touch';
import { Button } from '../../actions/Button/Button';
import { ItemButton } from '../../actions/ItemButton/ItemButton';
import { Menu } from '../../actions/Menu/Menu';
import { MenuTrigger } from '../../actions/Menu/MenuTrigger';
import { Text } from '../Text';

import { Item } from './Item';

/**
 * `Item`'s grid sets `gap: 0`, and `Label` drops its own inline padding for ANY
 * start or end content. So a `prefix` / `suffix` sits flush against the label,
 * while the same glyph in the `icon` slot looks spaced — that slot is a
 * `$size`-wide square which centres a smaller glyph.
 *
 * Flush is right for most content, because a prefix or suffix is usually a box
 * that carries its own presence: a checkbox in a `Tree` node, a kbd chip, a
 * badge. It is wrong for a BARE GLYPH, which is what CUB-4616 reports. Rather
 * than pick one and break the other, the spacing is a token the call site sets.
 *
 * jsdom lays nothing out, so this is only observable in a real browser.
 */
describe('Item start/end slot spacing', () => {
  function gapBetween(left: Element, right: Element) {
    return (
      right.getBoundingClientRect().left - left.getBoundingClientRect().right
    );
  }

  it('leaves no prefix gap by default', async () => {
    renderWithRoot(
      <Item qa="Default" prefix={<Text qa="Glyph">#</Text>}>
        <Text qa="Label">Revenue</Text>
      </Item>,
    );

    const gap = gapBetween(
      await screen.findByTestId('Glyph'),
      await screen.findByTestId('Label'),
    );

    expect(gap).toBe(0);
  });

  it('applies $prefix-gap when the call site sets it', async () => {
    renderWithRoot(
      <Item
        qa="Opted"
        styles={{ '$prefix-gap': '1x' }}
        prefix={<Text qa="Glyph">#</Text>}
      >
        <Text qa="Label">Revenue</Text>
      </Item>,
    );

    const gap = gapBetween(
      await screen.findByTestId('Glyph'),
      await screen.findByTestId('Label'),
    );

    expect(gap).toBeGreaterThan(0);
  });

  it('applies $prefix-gap next to an icon too, where the leading padding is dropped', async () => {
    renderWithRoot(
      <Item
        qa="WithIcon"
        styles={{ '$prefix-gap': '1x' }}
        icon={<Text>@</Text>}
        prefix={<Text qa="Glyph">#</Text>}
      >
        <Text qa="Label">Revenue</Text>
      </Item>,
    );

    const gap = gapBetween(
      await screen.findByTestId('Glyph'),
      await screen.findByTestId('Label'),
    );

    expect(gap).toBeGreaterThan(0);
  });

  it('leaves no suffix gap by default', async () => {
    renderWithRoot(
      <Item qa="DefaultSuffix" suffix={<Text qa="Glyph">42</Text>}>
        <Text qa="Label">Revenue</Text>
      </Item>,
    );

    const gap = gapBetween(
      await screen.findByTestId('Label'),
      await screen.findByTestId('Glyph'),
    );

    expect(gap).toBe(0);
  });

  it('applies $suffix-gap when the call site sets it', async () => {
    renderWithRoot(
      <Item
        qa="OptedSuffix"
        styles={{ '$suffix-gap': '1x' }}
        suffix={<Text qa="Glyph">42</Text>}
      >
        <Text qa="Label">Revenue</Text>
      </Item>,
    );

    const gap = gapBetween(
      await screen.findByTestId('Label'),
      await screen.findByTestId('Glyph'),
    );

    expect(gap).toBeGreaterThan(0);
  });

  it('keeps the outer gutters the tokens must not disturb', async () => {
    renderWithRoot(
      <Item
        qa="Gutters"
        styles={{ '$prefix-gap': '1x', '$suffix-gap': '1x' }}
        prefix={<Text qa="Pfx">#</Text>}
        suffix={<Text qa="Sfx">42</Text>}
      >
        <Text>Revenue</Text>
      </Item>,
    );

    const item = (await screen.findByTestId('Gutters')).getBoundingClientRect();
    const prefix = (await screen.findByTestId('Pfx')).getBoundingClientRect();
    const suffix = (await screen.findByTestId('Sfx')).getBoundingClientRect();

    expect(prefix.left - item.left).toBeGreaterThan(0);
    expect(item.right - suffix.right).toBeGreaterThan(0);
  });
});

/**
 * The description truncates exactly like the label, and used to be the one
 * part a hover could never reveal: an email cut off in a fixed-width cell had
 * no way to be read (CUB-4254). The row has one tooltip, and it shows only
 * what is cut off — repeating text the row already shows in full is noise.
 *
 * jsdom lays nothing out, so truncation is only observable in a real browser.
 */
describe('Item auto tooltip', () => {
  const NAME = 'Jane Doe';
  const LONG_NAME = 'Jane Doe-Smith of the Very Long Family Name';
  const EMAIL = 'participant.with.a.long.address@example-company.com';

  /** Renders a row, hovers it and returns its open tooltip. */
  async function hoverRow(label: string, description: string) {
    // The verdict lands in a microtask after the commit, and turning it on
    // remounts the row under `TooltipProvider`. Let both happen before looking
    // the row up, or the hover lands on a detached node.
    await act(async () => {
      renderWithRoot(
        <Item qa="Row" description={description} styles={{ width: '200px' }}>
          {label}
        </Item>,
      );
    });

    const row = screen.getByTestId('Row');

    // React Aria ignores a hover until a pointer move sets the modality.
    await userEvent.hover(document.body);
    await userEvent.hover(row);

    return screen.findByRole('tooltip');
  }

  it('shows a truncated description on its own when the label fits', async () => {
    const tooltip = await hoverRow(NAME, EMAIL);

    expect(tooltip.textContent).toBe(EMAIL);
  });

  it('leaves out a description that fits', async () => {
    const tooltip = await hoverRow(LONG_NAME, 'Admin');

    expect(tooltip.textContent).toBe(LONG_NAME);
  });

  /**
   * A label can become cut off while the pointer already rests on the row: a
   * hover-revealed action narrows it, or a drawer opening on hover widens the
   * row's container. The tooltip mounts only then, after React Aria's
   * `pointerenter` has come and gone, and a container narrowing under the
   * pointer left it closed until the pointer left and came back (CUB-8817).
   * Revealed actions already opened it in Chromium; that case is covered too.
   */
  describe('when the label gets cut off under a resting pointer', () => {
    const LABEL = 'Quarterly revenue by region';

    /** A box sized to the row at rest, so the label just fits until it shrinks. */
    async function renderInFittedBox(row: ReactNode, after?: ReactNode) {
      await act(async () => {
        renderWithRoot(
          <>
            <div data-qa="Box" style={{ display: 'inline-block' }}>
              {row}
            </div>
            {after}
          </>,
        );
      });

      const box = screen.getByTestId('Box');

      box.style.width = `${box.getBoundingClientRect().width}px`;

      return box;
    }

    /**
     * Rests the pointer near the row's start, where the row still is once its
     * box narrows to 80px. At the row's centre the narrowed row would move out
     * from under the pointer.
     */
    async function restPointerOnRow() {
      // React Aria ignores a hover until a pointer move sets the modality.
      await userEvent.hover(document.body);
      await userEvent.hover(screen.getByTestId('Row'), {
        position: { x: 10, y: 10 },
      });
    }

    async function expectTooltip(text: string) {
      await waitFor(
        () =>
          expect(
            screen.getAllByRole('tooltip').map((tip) => tip.textContent),
          ).toContain(text),
        { timeout: 3000 },
      );
    }

    function isLabelCut() {
      const label = screen
        .getByTestId('Row')
        .querySelector<HTMLElement>('[data-element="Label"]')!;

      return label.scrollWidth > label.clientWidth;
    }

    it('opens when hover-revealed actions cut the label off', async () => {
      await renderInFittedBox(
        <ItemButton
          qa="Row"
          autoHideActions
          actions={<ItemButton.Action aria-label="Pin" />}
        >
          {LABEL}
        </ItemButton>,
      );
      expect(isLabelCut()).toBe(false);

      await userEvent.hover(document.body);
      await userEvent.hover(screen.getByTestId('Row'));

      await waitFor(() => expect(isLabelCut()).toBe(true));
      expect(
        await screen.findByRole('tooltip', {}, { timeout: 3000 }),
      ).toHaveTextContent(LABEL);
    });

    it('opens when the container narrows while hovered, and closes on leave', async () => {
      const box = await renderInFittedBox(<Item qa="Row">{LABEL}</Item>);

      await restPointerOnRow();
      // Hovering a label that fits shows nothing.
      await act(() => new Promise((done) => setTimeout(done, 400)));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

      box.style.width = '80px';

      await expectTooltip(LABEL);
      expect(screen.getByTestId('Row').matches(':hover')).toBe(true);

      await userEvent.hover(document.body);

      await waitFor(
        () => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
        { timeout: 3000 },
      );
    });

    it('stays closed when the label gets cut off while the user types', async () => {
      const box = await renderInFittedBox(<Item qa="Row">{LABEL}</Item>);

      await restPointerOnRow();
      // The pointer rests on the row, but the user has moved on to the
      // keyboard: React Aria no longer counts it as a hover, and a tooltip
      // opened now would take their next Escape.
      await userEvent.keyboard('a');

      box.style.width = '80px';

      await waitFor(() => expect(isLabelCut()).toBe(true));
      await act(() => new Promise((done) => setTimeout(done, 600)));
      expect(screen.getByTestId('Row').matches(':hover')).toBe(true);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    /**
     * React Aria keeps a pressed trigger's tooltip closed until the pointer
     * comes back. A disabled button also drops its focus, as `SubmitButton`
     * does while it submits, so focus can't tell that a press happened.
     */
    it.each([
      ['keeps its focus', false],
      ['disables itself', true],
    ])(
      'stays closed when a press cuts the label off, and the button %s',
      async (_, disablesItself) => {
        function LoadingButton() {
          const [isLoading, setIsLoading] = useState(false);

          return (
            <Button
              qa="Row"
              isLoading={isLoading}
              isDisabled={disablesItself && isLoading}
              styles={{ width: '100%' }}
              onPress={() => setIsLoading(true)}
            >
              {LABEL}
            </Button>
          );
        }

        await renderInFittedBox(<LoadingButton />);
        expect(isLabelCut()).toBe(false);

        await restPointerOnRow();
        await userEvent.click(screen.getByTestId('Row'), {
          position: { x: 10, y: 10 },
        });

        await waitFor(() => expect(isLabelCut()).toBe(true));
        await act(() => new Promise((done) => setTimeout(done, 600)));
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      },
    );

    it('opens again once the pointer that pressed the row has left and come back', async () => {
      const box = await renderInFittedBox(<Item qa="Row">{LABEL}</Item>);

      await restPointerOnRow();
      await userEvent.click(screen.getByTestId('Row'), {
        position: { x: 10, y: 10 },
      });
      // Leaving ends the press, as it does for React Aria's own hover.
      await userEvent.hover(document.body);
      await restPointerOnRow();
      box.style.width = '80px';

      await expectTooltip(LABEL);
    });

    it('opens for a menu item, which takes focus on hover', async () => {
      const box = await renderInFittedBox(
        <Menu aria-label="Reports">
          <Menu.Item key="revenue" qa="Row">
            {LABEL}
          </Menu.Item>
        </Menu>,
      );

      await restPointerOnRow();
      box.style.width = '80px';

      await expectTooltip(LABEL);
    });

    /**
     * React Stately keeps one pending open for every tooltip. Closing the row's
     * tooltip after the pointer had reached the next row cancelled the open
     * that row's hover had just scheduled.
     */
    describe("still opens the next row's tooltip", () => {
      const NEXT = 'Monthly active users by plan';

      async function renderTwoRows() {
        const box = await renderInFittedBox(
          <Item qa="Row">{LABEL}</Item>,
          <Item qa="Next" styles={{ width: '10x' }}>
            {NEXT}
          </Item>,
        );

        await restPointerOnRow();
        box.style.width = '80px';
      }

      it('when the pointer moves on before the first one opened', async () => {
        await renderTwoRows();
        await waitFor(() => expect(isLabelCut()).toBe(true));
        // Two frames: the layer mounts once the resize has been measured.
        await act(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(done)),
            ),
        );

        await userEvent.hover(screen.getByTestId('Next'));

        await expectTooltip(NEXT);
      });

      it('when a click closed the first one', async () => {
        await renderTwoRows();
        await expectTooltip(LABEL);
        await userEvent.click(screen.getByTestId('Row'), {
          position: { x: 10, y: 10 },
        });
        // Past the cooldown, so the next row waits for its delay again.
        await act(() => new Promise((done) => setTimeout(done, 1000)));

        await userEvent.hover(screen.getByTestId('Next'));

        await expectTooltip(NEXT);
      });
    });
  });

  it('shows both when both are cut off, the description as secondary text', async () => {
    const tooltip = await hoverRow(LONG_NAME, EMAIL);
    const description = tooltip.querySelector('[data-element="Description"]')!;

    expect(tooltip.textContent).toBe(`${LONG_NAME}${EMAIL}`);
    expect(description.textContent).toBe(EMAIL);

    const style = getComputedStyle(description);

    expect(style.display).toBe('block');
    expect(style.fontWeight).toBe('400');
    expect(style.opacity).toBe('0.75');
  });
});

/** Past the click React Aria synthesizes 80 ms after a lift with no click. */
function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 300)));
}

describe('Item actions', () => {
  function MenuRow(props: {
    onPress: () => void;
    onAction: (key: unknown) => void;
  }) {
    return (
      <Menu aria-label="Rows" onAction={props.onAction}>
        <Menu.Item
          key="row"
          actions={
            <Menu.Item.Action qa="RowAction" onPress={props.onPress}>
              Settings
            </Menu.Item.Action>
          }
        >
          Row
        </Menu.Item>
      </Menu>
    );
  }

  describe('on a touch screen', () => {
    useTouchEmulation();

    /**
     * React Aria ends a touch press from a `pointerup` listener on the
     * document, which also marks the finger as off the action before the
     * `pointerleave` that follows the lift. The actions slot stopped
     * `pointerup` on its way there, so that leave ended the press as a miss.
     */
    it('runs an action on a tap', async () => {
      const onPress = vi.fn();

      renderWithRoot(
        <Item
          actions={
            <Item.Action qa="RowAction" onPress={onPress}>
              Settings
            </Item.Action>
          }
        >
          Name
        </Item>,
      );

      await tapAt(centerOf(screen.getByTestId('RowAction')));

      await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1), {
        timeout: 2000,
      });
    });

    it('opens an action’s menu on a tap', async () => {
      renderWithRoot(
        <Item
          actions={
            <MenuTrigger>
              <Item.Action qa="RowAction">More</Item.Action>
              <Menu>
                <Menu.Item key="rename">Rename</Menu.Item>
              </Menu>
            </MenuTrigger>
          }
        >
          Name
        </Item>,
      );

      await tapAt(centerOf(screen.getByTestId('RowAction')));

      // Bounded below the test timeout, so a menu that never opens reports
      // the missing menu rather than a timeout.
      expect(
        await screen.findByRole('menu', {}, { timeout: 2000 }),
      ).toBeInTheDocument();
    });

    it('runs a menu item’s action on a tap, not the item', async () => {
      const onPress = vi.fn();
      const onAction = vi.fn();

      renderWithRoot(<MenuRow onPress={onPress} onAction={onAction} />);

      await tapAt(centerOf(screen.getByTestId('RowAction')));

      await waitFor(() => expect(onPress).toHaveBeenCalled(), {
        timeout: 2000,
      });
      await settle();
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onAction).not.toHaveBeenCalled();
    });
  });

  /**
   * A menu item runs on a mouse release it was not pressed on, so a press can
   * start on its trigger and end on it. The slot keeps such a release from an
   * action off the row.
   */
  it('runs a menu item’s action on a click, not the item', async () => {
    const onPress = vi.fn();
    const onAction = vi.fn();

    renderWithRoot(<MenuRow onPress={onPress} onAction={onAction} />);

    await userEvent.click(screen.getByTestId('RowAction'));
    await settle();

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onAction).not.toHaveBeenCalled();
  });
});

/**
 * While a plain `Item`'s auto-hidden actions are hidden, their column must take
 * no width and no hit area: the docs promise it collapses to zero width, and
 * on a touch screen there is no hover to reveal an action before a tap lands
 * on it. `ItemButton` (the wrapper path) already behaves this way.
 */
describe('Item auto-hidden actions while hidden', () => {
  const LONG_NAME = 'acme-corp-production-us-east-1-primary-semantic-layer';

  function HiddenActionRow(props: { onPress?: () => void }) {
    return (
      <div style={{ width: 240 }}>
        <Item
          qa="Row"
          autoHideActions
          actions={
            <Item.Action qa="RowAction" onPress={props.onPress}>
              Deployment settings
            </Item.Action>
          }
        >
          {LONG_NAME}
        </Item>
      </div>
    );
  }

  function labelOf(qa: string) {
    return screen
      .getByTestId(qa)
      .querySelector('[data-element="Label"]') as HTMLElement;
  }

  function actionsOf(qa: string) {
    return screen
      .getByTestId(qa)
      .querySelector('[data-element="Actions"]') as HTMLElement;
  }

  it('gives the label the room of an Item without actions', () => {
    renderWithRoot(
      <>
        <HiddenActionRow />
        <div style={{ width: 240 }}>
          <Item qa="Plain">{LONG_NAME}</Item>
        </div>
      </>,
    );

    expect(actionsOf('Row').getBoundingClientRect().width).toBe(0);
    expect(labelOf('Row').getBoundingClientRect().width).toBe(
      labelOf('Plain').getBoundingClientRect().width,
    );
  });

  it('reveals a hidden action that keyboard focus reaches', async () => {
    renderWithRoot(<HiddenActionRow />);

    await userEvent.tab();

    expect(screen.getByTestId('RowAction')).toHaveFocus();
    await waitFor(() => {
      const actions = actionsOf('Row');

      expect(actions.getBoundingClientRect().width).toBeGreaterThan(0);
      expect(getComputedStyle(actions).opacity).toBe('1');
    });
  });

  describe('on a touch screen', () => {
    useTouchEmulation();

    it('lets a tap at the hidden action’s place reach the row', async () => {
      const onPress = vi.fn();

      renderWithRoot(<HiddenActionRow onPress={onPress} />);

      const point = centerOf(screen.getByTestId('RowAction'));
      const hit = document.elementFromPoint(point.x, point.y);

      expect(actionsOf('Row').contains(hit)).toBe(false);
      expect(screen.getByTestId('Row').contains(hit)).toBe(true);

      await tapAt(point);
      await settle();

      expect(onPress).not.toHaveBeenCalled();
    });
  });
});
