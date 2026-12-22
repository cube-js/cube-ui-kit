import { IconDots, IconEdit } from '@tabler/icons-react';

import { ItemActionProvider } from '../../providers/ItemActionContext';
import {
  hoverWithPointer,
  render,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';
import { Banner } from '../Banner/Banner';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';

import { ItemAction } from './ItemAction';

describe('<ItemAction />', () => {
  describe('loading state', () => {
    it('should not run the action again while loading', async () => {
      const onPress = vi.fn();

      render(
        <ItemAction isLoading onPress={onPress}>
          Connect
        </ItemAction>,
      );

      const action = screen.getByRole('button');

      await userEvent.click(action);

      expect(action).toHaveFocus();

      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');

      expect(onPress).not.toHaveBeenCalled();
      expect(action).toHaveAttribute('aria-disabled', 'true');
      expect(action).toHaveAttribute('data-disabled');
    });

    it('should stay disabled while loading even with isDisabled={false}', async () => {
      const onPress = vi.fn();

      // A computed `isDisabled` is indistinguishable from an explicit `false`,
      // so letting it win would silently bring the double press back.
      render(
        <ItemAction isLoading isDisabled={false} onPress={onPress}>
          Connect
        </ItemAction>,
      );

      const action = screen.getByRole('button');

      await userEvent.click(action);

      expect(onPress).not.toHaveBeenCalled();
      expect(action).toHaveAttribute('aria-disabled', 'true');
    });

    it('should keep focus when it starts loading', async () => {
      const { rerender } = render(<ItemAction>Connect</ItemAction>);

      await userEvent.tab();

      rerender(<ItemAction isLoading>Connect</ItemAction>);

      const action = screen.getByRole('button');

      // The native attribute would make the browser move focus to the body,
      // losing a keyboard user's place mid-press. jsdom keeps focus either way,
      // so the attribute is what this checks.
      expect(action).not.toBeDisabled();
      expect(action).toHaveFocus();
    });

    it('should leave the tab order while loading', async () => {
      render(
        <>
          <ItemAction isLoading>Connect</ItemAction>
          <button>Next</button>
        </>,
      );

      await userEvent.tab();

      expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });

    it('should keep its focus ring while loading', async () => {
      const { rerender } = render(<ItemAction>Connect</ItemAction>);

      await userEvent.tab();

      // Focus stays on the action, so the ring that shows where it is stays too.
      rerender(<ItemAction isLoading>Connect</ItemAction>);
      expect(screen.getByRole('button')).toHaveAttribute('data-focused');

      rerender(<ItemAction>Connect</ItemAction>);
      expect(screen.getByRole('button')).toHaveAttribute('data-focused');
    });

    it('should press again once loading ends', async () => {
      const onPress = vi.fn();

      const { rerender } = render(
        <ItemAction isLoading onPress={onPress}>
          Connect
        </ItemAction>,
      );

      rerender(
        <ItemAction isLoading={false} onPress={onPress}>
          Connect
        </ItemAction>,
      );

      await userEvent.click(screen.getByRole('button'));

      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('should give the spinner the icon padding on a label-only action', () => {
      render(<ItemAction isLoading>Connect</ItemAction>);

      // The spinner takes the icon slot, so it needs the icon's padding even
      // though the action has no `icon` of its own.
      expect(screen.getByRole('button')).toHaveAttribute('data-has-icon');
    });

    it('should show the tooltip while loading', async () => {
      const onPress = vi.fn();

      renderWithRoot(
        <ItemAction
          isLoading
          icon={<IconEdit />}
          tooltip="Edit"
          onPress={onPress}
        />,
      );

      const action = screen.getByRole('button', { name: 'Edit' });

      expect(action).not.toBeDisabled();
      expect(action).toHaveAttribute('aria-disabled', 'true');

      await hoverWithPointer(action);

      await waitFor(() => {
        expect(screen.getByRole('tooltip')).toHaveTextContent('Edit');
      });

      await userEvent.click(action);

      expect(onPress).not.toHaveBeenCalled();
    });

    it('should not fade twice when loading inside a disabled row', () => {
      render(
        <ItemActionProvider isDisabled>
          <ItemAction isLoading isDisabled={false}>
            Connect
          </ItemAction>
        </ItemActionProvider>,
      );

      // The row has already faded the color the action paints from.
      expect(screen.getByRole('button')).toHaveAttribute(
        'data-inherit-disabled',
      );
    });
  });

  describe('disabled state', () => {
    it('should use the native attribute when there is no tooltip', () => {
      render(<ItemAction isDisabled>Label</ItemAction>);

      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should show the tooltip while disabled', async () => {
      renderWithRoot(
        <ItemAction isDisabled icon={<IconEdit />} tooltip="Edit" />,
      );

      const action = screen.getByRole('button', { name: 'Edit' });

      // The native attribute makes the browser drop the events the tooltip
      // trigger listens to, so a disabled action with a tooltip is marked
      // with `aria-disabled` instead.
      expect(action).not.toBeDisabled();
      expect(action).toHaveAttribute('aria-disabled', 'true');
      expect(action).toHaveAttribute('data-disabled');

      await hoverWithPointer(action);

      await waitFor(() => {
        expect(screen.getByRole('tooltip')).toHaveTextContent('Edit');
      });
    });

    it('should stay a Tab stop that runs nothing while labelled and disabled with a tooltip', async () => {
      const onPress = vi.fn();

      renderWithRoot(
        <ItemAction
          isDisabled
          tooltip="Restore Marketing first"
          onPress={onPress}
        >
          Restore
        </ItemAction>,
      );

      const action = screen.getByRole('button', { name: 'Restore' });

      expect(action).not.toBeDisabled();
      expect(action).toHaveAttribute('aria-disabled', 'true');

      await userEvent.tab();

      expect(action).toHaveFocus();

      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      await userEvent.click(action);

      expect(onPress).not.toHaveBeenCalled();
    });

    it('should show its focus ring while disabled with a tooltip and once enabled', async () => {
      const { rerender } = renderWithRoot(
        <ItemAction isDisabled icon={<IconEdit />} tooltip="Edit" />,
      );

      await userEvent.tab();

      const action = screen.getByRole('button', { name: 'Edit' });

      expect(action).toHaveFocus();
      expect(action).toHaveAttribute('data-focused');

      rerender(<ItemAction icon={<IconEdit />} tooltip="Edit" />);

      expect(action).toHaveFocus();
      expect(action).toHaveAttribute('data-focused');
    });

    it('should stay inert while disabled with a tooltip', async () => {
      const onPress = vi.fn();

      renderWithRoot(
        <ItemAction
          isDisabled
          icon={<IconEdit />}
          tooltip="Edit"
          onPress={onPress}
        />,
      );

      const action = screen.getByRole('button', { name: 'Edit' });

      await userEvent.click(action);

      expect(action).toHaveFocus();

      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');

      expect(onPress).not.toHaveBeenCalled();
    });

    it.each([
      ['ArrowDown', '{ArrowDown}'],
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])(
      'should not open its menu with %s while disabled with a tooltip',
      async (_name, key) => {
        renderWithRoot(
          <MenuTrigger>
            <ItemAction isDisabled icon={<IconDots />} tooltip="More" />
            <Menu aria-label="Actions">
              <Menu.Item key="copy">Copy</Menu.Item>
            </Menu>
          </MenuTrigger>,
        );

        await userEvent.tab();

        expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();

        await userEvent.keyboard(key);

        // `MenuTrigger` hands the trigger its own key handler, which ignores
        // the trigger's disabled state; without the native attribute it has to
        // be dropped.
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      },
    );

    it('should keep a disabled link in the tab order', async () => {
      const onPress = vi.fn();

      render(
        <ItemAction isDisabled to="/somewhere" onPress={onPress}>
          Open
        </ItemAction>,
      );

      const link = screen.getByRole('link');

      // `disabled` is not valid on an anchor, so only ARIA announces the state.
      expect(link).toHaveAttribute('aria-disabled', 'true');
      expect(link).not.toHaveAttribute('disabled');

      await userEvent.tab();

      expect(link).toHaveFocus();
      expect(link).toHaveAttribute('data-focused');

      await userEvent.click(link);

      expect(onPress).not.toHaveBeenCalled();
    });

    it('should keep an action disabled by its row natively disabled', () => {
      render(
        <ItemActionProvider isDisabled>
          <ItemAction icon={<IconEdit />} tooltip="Edit" />
        </ItemActionProvider>,
      );

      // A disabled row or field takes its actions out of the tab order, as a
      // disabled fieldset does.
      expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
    });

    it('should keep a labelled action with a tooltip natively disabled in a disabled row', () => {
      render(
        <ItemActionProvider isDisabled>
          <ItemAction tooltip="Restore Marketing first">Restore</ItemAction>
        </ItemActionProvider>,
      );

      expect(screen.getByRole('button', { name: 'Restore' })).toBeDisabled();
    });

    it('should stay natively disabled when it and its row are both disabled', () => {
      render(
        <ItemActionProvider isDisabled>
          <ItemAction isDisabled icon={<IconEdit />} tooltip="Edit" />
        </ItemActionProvider>,
      );

      const action = screen.getByRole('button', { name: 'Edit' });

      // The row has already faded the color the action paints from, and takes
      // it out of the tab order.
      expect(action).toBeDisabled();
      expect(action).toHaveAttribute('data-inherit-disabled');
    });

    it('should let isDisabled={false} override a disabled row', async () => {
      const onPress = vi.fn();

      render(
        <ItemActionProvider isDisabled>
          <ItemAction isDisabled={false} onPress={onPress}>
            Label
          </ItemAction>
        </ItemActionProvider>,
      );

      await userEvent.click(screen.getByRole('button'));

      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('tab order', () => {
    it('should leave the tab order with excludeFromTabOrder', async () => {
      render(
        <>
          <button>Before</button>
          <ItemAction
            excludeFromTabOrder
            icon={<IconEdit />}
            aria-label="Edit"
          />
          <button>After</button>
        </>,
      );

      await userEvent.tab();
      await userEvent.tab();

      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute(
        'tabindex',
        '-1',
      );
    });

    it('should let an explicit tabIndex win over excludeFromTabOrder', () => {
      render(
        <ItemAction
          excludeFromTabOrder
          tabIndex={0}
          icon={<IconEdit />}
          aria-label="Edit"
        />,
      );

      expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute(
        'tabindex',
        '0',
      );
    });
  });

  describe('tooltip of a labelled action', () => {
    const REASON = 'Restore Marketing first';

    // `Banner.Action` wraps the action, so it stands for the re-exports.
    const CASES = [
      ['an enabled ItemAction', ItemAction, false],
      ['a disabled ItemAction', ItemAction, true],
      ['an enabled Banner.Action', Banner.Action, false],
      ['a disabled Banner.Action', Banner.Action, true],
    ] as const;

    it.each(CASES)(
      'shows on hover on %s',
      async (_name, Action, isDisabled) => {
        renderWithRoot(
          <Action isDisabled={isDisabled} tooltip={REASON}>
            Restore
          </Action>,
        );

        await hoverWithPointer(screen.getByRole('button'));

        expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);
      },
    );

    it.each(CASES)(
      'shows on keyboard focus and describes %s',
      async (_name, Action, isDisabled) => {
        renderWithRoot(
          <Action isDisabled={isDisabled} tooltip={REASON}>
            Restore
          </Action>,
        );

        await userEvent.tab();

        expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);

        const action = screen.getByRole('button', { name: 'Restore' });

        expect(action).toHaveFocus();
        await waitFor(() => expect(action).toHaveAccessibleDescription(REASON));
      },
    );

    it.each([
      ['appears', false, undefined, false, REASON],
      ['appears as it gets disabled', false, undefined, true, REASON],
      ['clears as it gets enabled', true, REASON, false, undefined],
    ])(
      'keeps focus when the tooltip %s',
      async (_name, wasDisabled, before, isDisabled, after) => {
        const { rerender } = renderWithRoot(
          <ItemAction isDisabled={wasDisabled} tooltip={before}>
            Restore
          </ItemAction>,
        );

        await userEvent.tab();

        const action = screen.getByRole('button', { name: 'Restore' });

        expect(action).toHaveFocus();

        rerender(
          <ItemAction isDisabled={isDisabled} tooltip={after}>
            Restore
          </ItemAction>,
        );

        expect(screen.getByRole('button', { name: 'Restore' })).toBe(action);
        expect(action).toHaveFocus();
      },
    );

    it('keeps an explicit aria-label', () => {
      renderWithRoot(
        <ItemAction aria-label="Restore Q3 report" tooltip={REASON}>
          Restore
        </ItemAction>,
      );

      expect(
        screen.getByRole('button', { name: 'Restore Q3 report' }),
      ).toBeInTheDocument();
    });
  });

  describe('tooltip description', () => {
    it('keeps its own aria-describedby while the tooltip is open', async () => {
      renderWithRoot(
        <>
          <p id="hint">Opens the editor</p>
          <ItemAction
            aria-describedby="hint"
            icon={<IconEdit />}
            tooltip="Edit"
          />
        </>,
      );

      await userEvent.tab();

      const tooltip = await screen.findByRole('tooltip');

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute(
          'aria-describedby',
          `hint ${tooltip.id}`,
        );
      });
    });
  });
});
