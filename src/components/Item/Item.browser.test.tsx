import { ReactNode, useState } from 'react';
import { userEvent } from 'vitest/browser';

import { act, renderWithRoot, screen, waitFor } from '../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../test/touch';
import { Button } from '../Button/Button';
import { ItemButton } from '../ItemButton/ItemButton';
import { ListBox } from '../ListBox/ListBox';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { Radio } from '../RadioGroup/Radio';
import { Text } from '../Text/Text';

import { CubeItemProps, Item } from './Item';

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

function slotOf(qa: string, element: string) {
  return screen
    .getByTestId(qa)
    .querySelector(`[data-element="${element}"]`) as HTMLElement;
}

function rectOf(element: Element) {
  const { left, right, width } = element.getBoundingClientRect();

  return { left, right, width };
}

/**
 * `hiddenActionsSpace="suffix"`: shown actions take the suffix's place and the
 * suffix fades out, so the label keeps the room it has at rest. Hiding the
 * suffix and growing the actions column instead (what a consumer could do
 * with a restyle) moves a long label by the difference, and a truncated name
 * re-flows under the pointer.
 */
describe('Item actions that take the suffix’s place', () => {
  const LONG_NAME = 'acme_corp_production_created_at_timestamp';

  function SuffixRow(props: Partial<CubeItemProps> & { onPress?: () => void }) {
    const { onPress, ...rest } = props;

    return (
      <Item
        qa="Row"
        width="240px"
        size="small"
        autoHideActions
        hiddenActionsSpace="suffix"
        suffix={<span>TIMESTAMPTZ</span>}
        actions={
          <Item.Action
            qa="RowAction"
            icon={<span>C</span>}
            aria-label="Copy name"
            onPress={onPress}
          />
        }
        {...rest}
      >
        {LONG_NAME}
      </Item>
    );
  }

  it('keeps the actions hidden and collapsed at rest, with the suffix shown', async () => {
    renderWithRoot(<SuffixRow />);
    await userEvent.hover(document.body);

    expect(rectOf(slotOf('Row', 'Actions')).width).toBe(0);
    expect(getComputedStyle(slotOf('Row', 'Suffix')).opacity).toBe('1');
  });

  it('shows the actions in the suffix’s place on hover, without moving the label', async () => {
    renderWithRoot(<SuffixRow />);
    await userEvent.hover(document.body);

    const labelAtRest = rectOf(slotOf('Row', 'Label'));

    await userEvent.hover(screen.getByTestId('Row'));

    await waitFor(() => {
      expect(getComputedStyle(slotOf('Row', 'Suffix')).opacity).toBe('0');
      expect(getComputedStyle(slotOf('Row', 'Actions')).opacity).toBe('1');
    });

    const suffix = rectOf(slotOf('Row', 'Suffix'));
    const action = rectOf(screen.getByTestId('RowAction'));

    expect(rectOf(slotOf('Row', 'Label'))).toEqual(labelAtRest);
    expect(action.left).toBeGreaterThanOrEqual(suffix.left);
    expect(action.right).toBeLessThanOrEqual(suffix.right);

    // The faded suffix no longer responds: the pointer beside the action
    // reaches the row, not the invisible suffix.
    const { top, height } = slotOf('Row', 'Suffix').getBoundingClientRect();
    const hit = document.elementFromPoint(suffix.left + 2, top + height / 2);

    expect(slotOf('Row', 'Suffix').contains(hit)).toBe(false);
    expect(screen.getByTestId('Row').contains(hit)).toBe(true);
  });

  it('keeps the label and pinned actions where they are as the actions show', async () => {
    renderWithRoot(<SuffixRow pinnedActions={<Item.CloseAction />} />);
    await userEvent.hover(document.body);

    const labelAtRest = rectOf(slotOf('Row', 'Label'));
    const pinnedAtRest = rectOf(slotOf('Row', 'PinnedActions'));

    await userEvent.hover(screen.getByTestId('Row'));
    await waitFor(() => {
      expect(getComputedStyle(slotOf('Row', 'Suffix')).opacity).toBe('0');
      expect(getComputedStyle(slotOf('Row', 'Actions')).opacity).toBe('1');
    });

    expect(rectOf(slotOf('Row', 'Label'))).toEqual(labelAtRest);
    expect(rectOf(slotOf('Row', 'PinnedActions'))).toEqual(pinnedAtRest);
  });

  it('keeps the label where it is while the actions hide again', async () => {
    renderWithRoot(<SuffixRow />);
    await userEvent.hover(document.body);

    const labelAtRest = rectOf(slotOf('Row', 'Label'));

    await userEvent.hover(screen.getByTestId('Row'));
    await waitFor(() =>
      expect(getComputedStyle(slotOf('Row', 'Suffix')).opacity).toBe('0'),
    );

    await userEvent.hover(document.body);

    // Every frame of the hiding transition, not only where it ends: actions
    // sent back to a column of their own narrow the label while they shrink.
    const labelWidths: number[] = [];

    for (let frame = 0; frame < 20; frame += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      labelWidths.push(rectOf(slotOf('Row', 'Label')).width);
    }

    expect(new Set(labelWidths)).toEqual(new Set([labelAtRest.width]));
  });

  it('reveals a hidden action that keyboard focus reaches, in the suffix’s place', async () => {
    renderWithRoot(<SuffixRow />);

    await userEvent.tab();

    expect(screen.getByTestId('RowAction')).toHaveFocus();
    await waitFor(() =>
      expect(getComputedStyle(slotOf('Row', 'Suffix')).opacity).toBe('0'),
    );

    const suffix = rectOf(slotOf('Row', 'Suffix'));
    const action = rectOf(screen.getByTestId('RowAction'));

    expect(action.left).toBeGreaterThanOrEqual(suffix.left);
    expect(action.right).toBeLessThanOrEqual(suffix.right);
  });

  it('works as `collapse` without a suffix', async () => {
    renderWithRoot(
      <>
        <SuffixRow qa="Row" suffix={undefined} />
        <SuffixRow
          qa="Collapse"
          suffix={undefined}
          hiddenActionsSpace="collapse"
        />
      </>,
    );

    // Each row is measured while it is the one hovered.
    const hoveredLabelWidth = async (qa: string) => {
      await userEvent.hover(screen.getByTestId(qa));
      await waitFor(() =>
        expect(rectOf(slotOf(qa, 'Actions')).width).toBeGreaterThan(0),
      );
      await waitFor(() =>
        expect(getComputedStyle(slotOf(qa, 'Actions')).opacity).toBe('1'),
      );

      return rectOf(slotOf(qa, 'Label')).width;
    };

    const collapseWidth = await hoveredLabelWidth('Collapse');

    expect(await hoveredLabelWidth('Row')).toBe(collapseWidth);
  });

  describe('on a touch screen', () => {
    useTouchEmulation();

    it('lets a tap at the hidden action’s place reach the row', async () => {
      const onPress = vi.fn();

      // The mouse an earlier test left over this spot would hover the new row
      // and show its action before the tap.
      await userEvent.hover(document.body);
      renderWithRoot(<SuffixRow onPress={onPress} />);

      expect(getComputedStyle(slotOf('Row', 'Actions')).opacity).toBe('0');

      const point = centerOf(screen.getByTestId('RowAction'));
      const hit = document.elementFromPoint(point.x, point.y);

      expect(slotOf('Row', 'Actions').contains(hit)).toBe(false);
      expect(screen.getByTestId('Row').contains(hit)).toBe(true);

      await tapAt(point);
      await settle();

      expect(onPress).not.toHaveBeenCalled();
    });
  });
});

/**
 * `suffixPlacement="after-label"`: the suffix follows the label and the free
 * space goes after it, so shown actions can take that space without moving
 * either. When space runs short, the label still truncates first.
 */
describe('Item suffix after the label', () => {
  function AfterLabelRow(props: Partial<CubeItemProps> & { qa: string }) {
    return (
      <Item
        width="300px"
        suffixPlacement="after-label"
        suffix={<span>Beta</span>}
        {...props}
      />
    );
  }

  it('puts the suffix right after the label, with the free space after it', () => {
    renderWithRoot(<AfterLabelRow qa="Row">Revenue</AfterLabelRow>);

    const row = rectOf(screen.getByTestId('Row'));
    const label = rectOf(slotOf('Row', 'Label'));
    const suffix = rectOf(slotOf('Row', 'Suffix'));

    expect(suffix.left).toBeCloseTo(label.right, 0);
    expect(row.right - suffix.right).toBeGreaterThan(100);
    // `$suffix-gap` defaults to `1x` here, so the suffix is off the label.
    expect(getComputedStyle(slotOf('Row', 'Suffix')).paddingLeft).toBe('8px');
  });

  it('keeps the suffix on the label’s line above a longer inline description', () => {
    renderWithRoot(
      <AfterLabelRow
        qa="Row"
        width="360px"
        description="Monthly recurring revenue by region"
      >
        Revenue
      </AfterLabelRow>,
    );

    const label = slotOf('Row', 'Label').getBoundingClientRect();
    const suffix = slotOf('Row', 'Suffix').getBoundingClientRect();
    const description = rectOf(slotOf('Row', 'Description'));

    expect(suffix.left).toBeCloseTo(label.right, 0);
    expect(suffix.top).toBeCloseTo(label.top, 0);
    expect(description.right).toBeGreaterThan(suffix.right);
  });

  it('keeps the row’s height when the actions take the suffix’s place on the label’s line', async () => {
    const description = 'Monthly recurring revenue by region';
    const actions = (
      <Item.Action qa="SuffixAction" icon={<span>C</span>} aria-label="Copy" />
    );

    renderWithRoot(
      <>
        <AfterLabelRow
          qa="Collapse"
          description={description}
          autoHideActions
          actions={<Item.Action icon={<span>C</span>} aria-label="Copy" />}
        >
          Revenue
        </AfterLabelRow>
        <AfterLabelRow
          qa="Suffix"
          description={description}
          autoHideActions
          hiddenActionsSpace="suffix"
          actions={actions}
        >
          Revenue
        </AfterLabelRow>
      </>,
    );

    const collapseHeight = screen
      .getByTestId('Collapse')
      .getBoundingClientRect().height;

    expect(screen.getByTestId('Suffix').getBoundingClientRect().height).toBe(
      collapseHeight,
    );

    act(() => screen.getByTestId('SuffixAction').focus());

    expect(screen.getByTestId('SuffixAction')).toHaveFocus();
    await waitFor(() =>
      expect(getComputedStyle(slotOf('Suffix', 'Suffix')).opacity).toBe('0'),
    );

    const label = slotOf('Suffix', 'Label').getBoundingClientRect();
    const action = screen.getByTestId('SuffixAction').getBoundingClientRect();

    expect(screen.getByTestId('Suffix').getBoundingClientRect().height).toBe(
      collapseHeight,
    );
    // On the label's line, not across the description's.
    expect(action.bottom).toBeLessThanOrEqual(label.bottom + 1);
  });

  it('keeps the description’s end padding and the suffix in line with the label’s text', () => {
    const description =
      'Monthly recurring revenue by region, plan and billing period';
    const textMiddle = (element: Element) => {
      const range = document.createRange();

      range.selectNodeContents(element);

      const { top, bottom } = range.getBoundingClientRect();

      return (top + bottom) / 2;
    };

    renderWithRoot(
      <>
        <Item qa="NoSuffix" width="300px" description={description}>
          Revenue
        </Item>
        <AfterLabelRow qa="Row" description={description}>
          Revenue
        </AfterLabelRow>
        <AfterLabelRow
          qa="RightIcon"
          description={description}
          rightIcon={<span>R</span>}
        >
          Revenue
        </AfterLabelRow>
      </>,
    );

    const endPadding = (qa: string) =>
      getComputedStyle(slotOf(qa, 'Description')).paddingRight;

    // The description runs to the row's end, so it keeps the end padding a
    // row without a suffix has, and gives it up to a right icon after it.
    expect(endPadding('Row')).toBe(endPadding('NoSuffix'));
    expect(endPadding('RightIcon')).toBe('0px');
    // Within sub-pixel rounding; centred in the whole line it sat 2px high.
    expect(
      Math.abs(
        textMiddle(slotOf('Row', 'Suffix')) -
          textMiddle(slotOf('Row', 'Label')),
      ),
    ).toBeLessThan(1);
  });

  it.each(['inline', 'block'] as const)(
    'fits a long %s description into a narrow row, the label giving way first',
    (descriptionPlacement) => {
      renderWithRoot(
        <>
          <AfterLabelRow qa="Short">Revenue</AfterLabelRow>
          <AfterLabelRow
            qa="Narrow"
            width="200px"
            description="Monthly recurring revenue by region, plan and billing period"
            descriptionPlacement={descriptionPlacement}
          >
            Monthly recurring revenue by plan
          </AfterLabelRow>
        </>,
      );

      const row = rectOf(screen.getByTestId('Narrow'));
      const label = rectOf(slotOf('Narrow', 'Label'));
      const suffix = rectOf(slotOf('Narrow', 'Suffix'));

      expect(rectOf(slotOf('Narrow', 'Description')).right).toBeLessThanOrEqual(
        row.right,
      );
      expect(suffix.right).toBeLessThanOrEqual(row.right);
      expect(suffix.width).toBe(rectOf(slotOf('Short', 'Suffix')).width);
      // Truncated, not collapsed: the label keeps what the suffix leaves.
      expect(label.width).toBeGreaterThan(row.width / 2);
    },
  );

  it('truncates the label before the suffix', () => {
    renderWithRoot(
      <>
        <AfterLabelRow qa="Short">Revenue</AfterLabelRow>
        <AfterLabelRow qa="Long">
          Monthly recurring revenue by region, plan and billing period
        </AfterLabelRow>
      </>,
    );

    const label = slotOf('Long', 'Label');

    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(rectOf(slotOf('Long', 'Suffix')).width).toBe(
      rectOf(slotOf('Short', 'Suffix')).width,
    );
    expect(rectOf(slotOf('Long', 'Suffix')).right).toBeLessThanOrEqual(
      rectOf(screen.getByTestId('Long')).right,
    );
  });

  it('lets shown actions take the free space without moving the label or the suffix', async () => {
    renderWithRoot(
      <AfterLabelRow
        qa="Row"
        autoHideActions
        actions={
          <Item.Action qa="RowAction" icon={<span>E</span>} aria-label="Edit" />
        }
      >
        Revenue
      </AfterLabelRow>,
    );
    await userEvent.hover(document.body);

    const labelAtRest = rectOf(slotOf('Row', 'Label'));
    const suffixAtRest = rectOf(slotOf('Row', 'Suffix'));

    await userEvent.hover(screen.getByTestId('Row'));
    await waitFor(() =>
      expect(getComputedStyle(slotOf('Row', 'Actions')).opacity).toBe('1'),
    );
    await waitFor(() =>
      expect(rectOf(slotOf('Row', 'Actions')).width).toBeGreaterThan(0),
    );

    expect(rectOf(slotOf('Row', 'Label'))).toEqual(labelAtRest);
    expect(rectOf(slotOf('Row', 'Suffix'))).toEqual(suffixAtRest);
  });

  it('follows the label on an ItemButton with actions too', () => {
    renderWithRoot(
      <ItemButton
        qa="Row"
        width="300px"
        suffixPlacement="after-label"
        suffix={<span>Beta</span>}
        actions={<ItemButton.Action icon={<span>E</span>} aria-label="Edit" />}
      >
        Revenue
      </ItemButton>,
    );

    const row = rectOf(screen.getByTestId('Row'));
    const label = rectOf(slotOf('Row', 'Label'));
    const suffix = rectOf(slotOf('Row', 'Suffix'));

    expect(suffix.left).toBeCloseTo(label.right, 0);
    expect(row.right - suffix.right).toBeGreaterThan(100);
  });
});

// A pressable item's label is not text to select (CUB-7176): a double-click
// beside it no longer picks it as the nearest word, and copying the text
// around it leaves it out. A static item's text is still copied with the rest.
describe('Item text selection', () => {
  it('leaves pressable labels out of a copied selection and keeps static text', () => {
    renderWithRoot(
      <div data-qa="Area">
        Before
        <Item>Static text</Item>
        <ItemButton>Button label</ItemButton>
        <Radio.ButtonGroup aria-label="Size" defaultValue="small">
          <Radio.Button value="small">Radio label</Radio.Button>
        </Radio.ButtonGroup>
        <ListBox aria-label="Fruits">
          <ListBox.Item key="apple">Option label</ListBox.Item>
        </ListBox>
        After
      </div>,
    );

    getSelection()?.selectAllChildren(screen.getByTestId('Area'));

    let copied = getSelection()?.toString() ?? '';

    expect(copied).toContain('Before');
    expect(copied).toContain('Static text');
    expect(copied).toContain('After');

    for (let label of ['Button label', 'Radio label', 'Option label']) {
      expect(copied).not.toContain(label);
    }
  });
});

/**
 * A cut-off label turns the automatic tooltip on, and an active tooltip used
 * to keep a disabled item focusable: the same ItemButton was a Tab stop in a
 * narrow window and skipped in a wide one. Only the caller's tooltip counts,
 * as in `Button`.
 */
describe('Item disabled focusability', () => {
  const LONG_LABEL = 'A label far too long to ever fit inside this narrow box';

  it('stays natively disabled whether or not its label is cut off', async () => {
    const content = (width: number) => (
      <div style={{ width }}>
        <ItemButton isDisabled>{LONG_LABEL}</ItemButton>
      </div>
    );
    const { rerender } = renderWithRoot(content(80));

    await settle();

    const button = screen.getByRole('button');
    const label = button.querySelector('[data-element="Label"]') as HTMLElement;

    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(button).toBeDisabled();

    rerender(content(1000));
    await settle();

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('keeps a tooltip of its own reachable while disabled', async () => {
    renderWithRoot(
      <ItemButton isDisabled tooltip="Not enough permissions">
        Save
      </ItemButton>,
    );

    await userEvent.keyboard('{Tab}');

    expect(screen.getByRole('button')).toHaveFocus();
    await waitFor(() =>
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        'Not enough permissions',
      ),
    );
  });
});
