import { createRef, ReactNode, useState } from 'react';

import { act, renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { Button } from '../Button/Button';
import { DataTable } from '../DataTable/DataTable';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { ItemButton } from '../ItemButton/ItemButton';
import { ItemTable } from '../ItemTable/ItemTable';
import { Menu } from '../Menu/Menu';
import { Switch } from '../Switch/Switch';
import { TextInput } from '../TextInput/TextInput';

import { InfoBadge } from './InfoBadge';

describe('<InfoBadge />', () => {
  it('renders a non-interactive badge by default', () => {
    renderWithRoot(<InfoBadge tooltip="Some details" />);

    const badge = screen.getByTestId('InfoBadge');

    expect(badge).toBeInTheDocument();
    expect(badge.tagName).toBe('DIV');
    expect(badge).toHaveAttribute('aria-label', 'Some details');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  /**
   * The name sat on a `div` with no role, which screen readers ignore, and the
   * tooltip opened on hover only, so an `aria-label` that differed from the
   * tooltip hid the tooltip text from keyboard and screen reader users.
   */
  it('exposes a non-interactive badge as a named image', () => {
    renderWithRoot(<InfoBadge tooltip="Some details" />);

    const badge = screen.getByRole('img', { name: 'Some details' });

    expect(badge).toBe(screen.getByTestId('InfoBadge'));
  });

  it('describes a non-interactive badge by its tooltip when named otherwise', () => {
    renderWithRoot(
      <InfoBadge aria-label="3 warnings" tooltip="Two checks failed" />,
    );

    expect(
      screen.getByRole('img', { name: '3 warnings' }),
    ).toHaveAccessibleDescription('Two checks failed');
  });

  it('renders a link when `to` is provided', () => {
    renderWithRoot(<InfoBadge to="!https://docs.cube.dev" tooltip="Docs" />);

    const link = screen.getByRole('link');

    expect(link).toHaveAttribute('href', 'https://docs.cube.dev');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renders a button and calls `onPress` when `onPress` is provided', async () => {
    const onPress = vi.fn();

    renderWithRoot(<InfoBadge tooltip="Details" onPress={onPress} />);

    const button = screen.getByRole('button');

    await userEvent.click(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps a disabled interactive badge focusable, with its focus ring', async () => {
    const onPress = vi.fn();

    renderWithRoot(
      <InfoBadge isDisabled tooltip="Details" onPress={onPress} />,
    );

    await userEvent.tab();

    const button = screen.getByRole('button');

    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('data-focused');

    await userEvent.keyboard('{Enter}');

    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not propagate presses to a clickable container', async () => {
    const onContainerClick = vi.fn();
    const onPress = vi.fn();

    renderWithRoot(
      <div onClick={onContainerClick}>
        <InfoBadge tooltip="Details" onPress={onPress} />
      </div>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onContainerClick).not.toHaveBeenCalled();
  });

  it('does not propagate clicks of a non-interactive badge', async () => {
    const onContainerClick = vi.fn();

    renderWithRoot(
      <div onClick={onContainerClick}>
        <InfoBadge tooltip="Details" />
      </div>,
    );

    await userEvent.click(screen.getByTestId('InfoBadge'));

    expect(onContainerClick).not.toHaveBeenCalled();
  });

  it('does not toggle the field it labels', async () => {
    renderWithRoot(
      <Switch label="Enabled" labelSuffix={<InfoBadge tooltip="Details" />} />,
    );

    const switchInput = screen.getByRole('switch');

    expect(switchInput).not.toBeChecked();

    await userEvent.click(screen.getByTestId('InfoBadge'));

    expect(switchInput).not.toBeChecked();
  });

  it('shows the tooltip on hover', async () => {
    renderWithRoot(<InfoBadge tooltip="Some details" />);

    await userEvent.hover(screen.getByTestId('InfoBadge'));

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Some details');
    });
  });

  it('appends the learn-more hint to the tooltip when interactive', async () => {
    renderWithRoot(<InfoBadge to="!https://docs.cube.dev" tooltip="Docs" />);

    await userEvent.hover(screen.getByRole('link'));

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        'Docs Click to learn more.',
      );
    });
  });

  it('supports a custom tooltip suffix and opting out', async () => {
    const { unmount } = renderWithRoot(
      <InfoBadge
        to="!https://docs.cube.dev"
        tooltip="Docs"
        tooltipSuffix="Open the guide."
      />,
    );

    await userEvent.hover(screen.getByRole('link'));

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        'Docs Open the guide.',
      );
    });

    unmount();

    renderWithRoot(
      <InfoBadge
        to="!https://docs.cube.dev"
        tooltip="Docs"
        tooltipSuffix={null}
      />,
    );

    await userEvent.hover(screen.getByRole('link'));

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Docs');
    });
  });

  it('names the badge explicitly when the tooltip is not plain text', () => {
    renderWithRoot(
      <InfoBadge
        tooltip={
          <>
            Rich <b>content</b>
          </>
        }
      />,
    );

    expect(screen.getByTestId('InfoBadge')).toHaveAttribute(
      'aria-label',
      'More information',
    );
  });

  // The name is derived from a plain-string tooltip, so the cases that matter
  // are the ones where the title stays a string: a static badge, or an
  // interactive one whose "learn more" suffix is switched off.
  it.each([
    ['static', {}],
    ['interactive', { to: '!https://docs.cube.dev', tooltipSuffix: null }],
    ['interactive with a suffix', { onPress: () => {} }],
  ])(
    'still lets the deprecated `label` override the name when %s',
    (_, props) => {
      // The prop says it is deprecated, once per spec file: nothing else may
      // warn here, whichever case says it.
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      renderWithRoot(
        <InfoBadge {...props} label="Region docs" tooltip="Where it runs." />,
      );

      expect(screen.getByTestId('InfoBadge')).toHaveAttribute(
        'aria-label',
        'Region docs',
      );
      expect(
        warn.mock.calls.filter(
          ([, message]) =>
            message !==
            'The "label" property of InfoBadge is deprecated. Use "aria-label" instead.',
        ),
      ).toEqual([]);
      warn.mockRestore();
    },
  );

  it.each([
    ['static', {}],
    ['interactive', { onPress: () => {}, tooltipSuffix: null }],
    ['interactive with a suffix', { to: '!https://docs.cube.dev' }],
  ])('lets `aria-label` override the name when %s', (_, props) => {
    renderWithRoot(
      <InfoBadge
        {...props}
        aria-label="Region docs"
        tooltip="Where it runs."
      />,
    );

    expect(screen.getByTestId('InfoBadge')).toHaveAttribute(
      'aria-label',
      'Region docs',
    );
  });

  it('accepts a tooltip configuration object', async () => {
    renderWithRoot(
      <InfoBadge tooltip={{ title: 'Configured', placement: 'right' }} />,
    );

    await userEvent.hover(screen.getByTestId('InfoBadge'));

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent('Configured');
    });
  });

  it('forwards the ref to the badge element', () => {
    const ref = createRef<HTMLElement>();

    renderWithRoot(<InfoBadge ref={ref} tooltip="Details" />);

    expect(ref.current).toBe(screen.getByTestId('InfoBadge'));
  });

  it('forwards the ref to the badge element when interactive', () => {
    const ref = createRef<HTMLElement>();

    renderWithRoot(
      <InfoBadge ref={ref} to="!https://docs.cube.dev" tooltip="Docs" />,
    );

    expect(ref.current).toBe(screen.getByRole('link'));
  });

  /**
   * A plain badge took no focus, so a keyboard user could never open its
   * tooltip: Tab skipped every standalone badge and every field's label
   * tooltip.
   */
  describe('from the keyboard', () => {
    it('is a Tab stop that opens its tooltip on focus', async () => {
      renderWithRoot(
        <>
          <Button>Before</Button>
          <InfoBadge tooltip="Some details" />
          <Button>After</Button>
        </>,
      );

      const badge = screen.getByTestId('InfoBadge');

      await userEvent.tab();
      await userEvent.tab();

      expect(badge).toHaveFocus();
      expect(badge).toHaveAttribute('data-focused');

      const tooltip = await screen.findByRole('tooltip');

      expect(tooltip).toHaveTextContent('Some details');
      expect(badge).toHaveAttribute('aria-describedby', tooltip.id);

      await userEvent.tab();

      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      expect(badge).not.toHaveAttribute('data-focused');
      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
    });

    it('closes the tooltip on Escape and keeps focus', async () => {
      renderWithRoot(<InfoBadge tooltip="Some details" />);

      await userEvent.tab();
      await screen.findByRole('tooltip');
      await userEvent.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
      expect(screen.getByTestId('InfoBadge')).toHaveFocus();
    });

    it("is a Tab stop in a field's label, before the field", async () => {
      renderWithRoot(
        <TextInput label="Scopes" labelTooltip="Space-separated scopes." />,
      );

      await userEvent.tab();

      expect(screen.getByTestId('InfoBadge')).toHaveFocus();
      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Space-separated scopes.',
      );

      await userEvent.tab();

      expect(screen.getByRole('textbox', { name: 'Scopes' })).toHaveFocus();
    });

    /**
     * `isDisabled` set `disabled` on the badge's `div`. A browser ignores it
     * there, but React Aria's focus scope skips a `[tabindex][disabled]`
     * element, so inside a dialog Tab passed the badge by.
     */
    it('stays a Tab stop when disabled, in a dialog too', async () => {
      renderWithRoot(
        <DialogTrigger defaultOpen>
          <Button>Open</Button>
          <Dialog aria-label="Token">
            <Button>Before</Button>
            <InfoBadge isDisabled tooltip="Some details" />
          </Dialog>
        </DialogTrigger>,
      );

      const badge = await screen.findByTestId('InfoBadge');

      expect(badge).not.toHaveAttribute('disabled');
      expect(badge).toHaveAttribute('data-disabled');

      act(() => screen.getByRole('button', { name: 'Before' }).focus());
      await userEvent.tab();

      expect(badge).toHaveFocus();
    });

    it('shows no focus ring on a mouse click', async () => {
      renderWithRoot(<InfoBadge tooltip="Some details" />);

      const badge = screen.getByTestId('InfoBadge');

      await userEvent.click(badge);

      expect(badge).toHaveFocus();
      expect(badge).not.toHaveAttribute('data-focused');
    });

    it('does not press its container with Enter or Space', async () => {
      const onContainerKey = vi.fn();

      renderWithRoot(
        <div onKeyDown={onContainerKey} onKeyUp={onContainerKey}>
          <InfoBadge tooltip="Some details" />
        </div>,
      );

      await userEvent.tab();
      expect(screen.getByTestId('InfoBadge')).toHaveFocus();
      // The Tab key's own `keyup` lands on the badge.
      onContainerKey.mockClear();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');

      expect(onContainerKey).not.toHaveBeenCalled();
    });

    /**
     * A focusable element inside another control breaks it (axe
     * `nested-interactive`), so a nested badge takes no focus at all.
     */
    it.each([
      ['a button', (badge: ReactNode) => <button>Run {badge}</button>],
      ['a link', (badge: ReactNode) => <a href="#docs">Docs {badge}</a>],
      [
        'an option',
        (badge: ReactNode) => (
          <div role="listbox" aria-label="Members">
            <div role="option" aria-selected="false" tabIndex={-1}>
              Orders {badge}
            </div>
          </div>
        ),
      ],
      [
        'a menu item',
        (badge: ReactNode) => (
          <div role="menu" aria-label="Actions">
            <div role="menuitem" tabIndex={-1}>
              Stale {badge}
            </div>
          </div>
        ),
      ],
      [
        'a grid cell that takes focus',
        (badge: ReactNode) => (
          <div role="grid" aria-label="Rows">
            <div role="row">
              <div role="gridcell" tabIndex={-1}>
                Count {badge}
              </div>
            </div>
          </div>
        ),
      ],
      [
        'a native table cell that takes focus',
        (badge: ReactNode) => (
          <table aria-label="Rows">
            <tbody>
              <tr>
                <td tabIndex={-1}>Count {badge}</td>
              </tr>
            </tbody>
          </table>
        ),
      ],
      [
        'an ItemButton',
        (badge: ReactNode) => <ItemButton suffix={badge}>Orders</ItemButton>,
      ],
    ])('takes no focus inside %s', async (_, render) => {
      renderWithRoot(render(<InfoBadge tooltip="Some details" />));

      expect(screen.getByTestId('InfoBadge')).not.toHaveAttribute('tabindex');
    });

    it('drops its Tab stop when the row around it turns actionable after mount', async () => {
      function Table() {
        const [isActionable, setActionable] = useState(false);

        return (
          <>
            <Button onPress={() => setActionable(true)}>Make actionable</Button>
            <ItemTable
              aria-label="Rows"
              data={[{ id: 'r0', name: 'Orders' }]}
              columns={[
                {
                  key: 'name',
                  title: 'Name',
                  isRowHeader: true,
                  render: (row: { name: string }) => (
                    <>
                      {row.name} <InfoBadge tooltip="Some details" />
                    </>
                  ),
                },
              ]}
              onRowAction={isActionable ? () => {} : undefined}
            />
          </>
        );
      }

      renderWithRoot(<Table />);

      const badge = screen.getByTestId('InfoBadge');

      expect(badge).toHaveAttribute('tabindex', '0');

      await userEvent.click(
        screen.getByRole('button', { name: 'Make actionable' }),
      );

      expect(badge.closest('[role="row"]')).toHaveAttribute('tabindex');
      await waitFor(() => expect(badge).not.toHaveAttribute('tabindex'));
    });

    it('follows a header that starts and stops taking focus', async () => {
      function Header() {
        const [isFocusable, setFocusable] = useState(false);

        return (
          <>
            <Button onPress={() => setFocusable((value) => !value)}>
              Toggle
            </Button>
            <table aria-label="Rows">
              <thead>
                <tr>
                  <th tabIndex={isFocusable ? -1 : undefined}>
                    Count <InfoBadge tooltip="Some details" />
                  </th>
                </tr>
              </thead>
            </table>
          </>
        );
      }

      renderWithRoot(<Header />);

      const badge = screen.getByTestId('InfoBadge');
      const toggle = screen.getByRole('button', { name: 'Toggle' });

      expect(badge).toHaveAttribute('tabindex', '0');

      await userEvent.click(toggle);
      await waitFor(() => expect(badge).not.toHaveAttribute('tabindex'));

      await userEvent.click(toggle);
      await waitFor(() => expect(badge).toHaveAttribute('tabindex', '0'));
    });

    /**
     * With cell navigation off, a header that isn't sortable, has no menu and
     * can't be dragged takes focus from a click only, so its badge keeps its
     * own Tab stop.
     */
    describe('in a table header', () => {
      const badgeTitle = (
        <>
          Orders <InfoBadge tooltip="Some details" />
        </>
      );
      const data = [{ id: 'r0', name: 'Paid', orders: 1 }];
      const columns = [
        { key: 'name', title: 'Name', isRowHeader: true },
        { key: 'orders', title: badgeTitle },
      ];

      it('is a Tab stop when only a click focuses the header', async () => {
        renderWithRoot(
          <ItemTable aria-label="Rows" data={data} columns={columns} />,
        );

        const badge = screen.getByTestId('InfoBadge');

        expect(badge.closest('th')).toHaveAttribute('tabindex', '-1');

        await userEvent.tab();

        expect(badge).toHaveFocus();
        expect(await screen.findByRole('tooltip')).toHaveTextContent(
          'Some details',
        );
      });

      it('is a Tab stop in the header of a column group', () => {
        renderWithRoot(
          <DataTable
            aria-label="Rows"
            data={data}
            cellSelectionMode="none"
            columns={[
              { key: 'name', title: 'Name' },
              { key: 'group', title: badgeTitle, children: [columns[1]] },
            ]}
          />,
        );

        const badges = screen.getAllByTestId('InfoBadge');

        expect(badges).toHaveLength(2);

        for (const badge of badges) {
          expect(badge).toHaveAttribute('tabindex', '0');
        }
      });

      it.each([
        ['sortable', { isSortable: true }],
        [
          'one with a menu',
          { header: { menu: <Menu.Item key="hide">Hide</Menu.Item> } },
        ],
      ])('gives its Tab stop up once the header turns %s', async (_, extra) => {
        const table = (props: object) => (
          <ItemTable
            aria-label="Rows"
            data={data}
            columns={[columns[0], { ...columns[1], ...props }]}
          />
        );
        const { rerender } = renderWithRoot(table({}));
        const badge = () => screen.getByTestId('InfoBadge');

        expect(badge()).toHaveAttribute('tabindex', '0');

        rerender(table(extra));

        expect(badge().closest('th')).toHaveAttribute('tabindex', '0');
        await waitFor(() => expect(badge()).not.toHaveAttribute('tabindex'));
      });

      it('gives its Tab stop up once the header can be dragged', async () => {
        const table = (isColumnReorderable: boolean) => (
          <DataTable
            aria-label="Rows"
            data={data}
            columns={columns}
            cellSelectionMode="none"
            isColumnReorderable={isColumnReorderable}
          />
        );
        const { rerender } = renderWithRoot(table(false));
        const badge = () => screen.getByTestId('InfoBadge');

        expect(badge()).toHaveAttribute('tabindex', '0');

        rerender(table(true));

        expect(badge().closest('th')).toHaveAttribute('tabindex', '0');
        await waitFor(() => expect(badge()).not.toHaveAttribute('tabindex'));
      });

      it('takes no focus while cell navigation is on', async () => {
        const table = (cellSelectionMode: 'none' | 'range') => (
          <DataTable
            aria-label="Rows"
            data={data}
            columns={columns}
            cellSelectionMode={cellSelectionMode}
          />
        );
        const { rerender } = renderWithRoot(table('range'));
        const badge = () => screen.getByTestId('InfoBadge');

        // The header renders the same `tabindex` in both modes.
        expect(badge().closest('th')).toHaveAttribute('tabindex', '-1');
        expect(badge()).not.toHaveAttribute('tabindex');

        rerender(table('none'));

        expect(badge().closest('th')).toHaveAttribute('tabindex', '-1');
        await waitFor(() => expect(badge()).toHaveAttribute('tabindex', '0'));

        rerender(table('range'));

        await waitFor(() => expect(badge()).not.toHaveAttribute('tabindex'));
      });
    });

    it('becomes a Tab stop beside a control, not inside it', () => {
      renderWithRoot(
        <div role="group" aria-label="Region">
          <button>Run</button>
          <InfoBadge tooltip="Some details" />
        </div>,
      );

      expect(screen.getByTestId('InfoBadge')).toHaveAttribute('tabindex', '0');
    });
  });

  /**
   * React Aria opens a tooltip on mouse hover or on visible focus. Touch has
   * no hover, a tap's focus is not visible focus, and a press closes the
   * tooltip, so a tap on a phone opened nothing.
   */
  describe('on touch', () => {
    const tap = (target: Element) =>
      userEvent.pointer({ keys: '[TouchA]', target });

    it('opens the tooltip on a tap', async () => {
      renderWithRoot(<InfoBadge tooltip="Some details" />);

      const badge = screen.getByTestId('InfoBadge');

      await tap(badge);

      const tooltip = await screen.findByRole('tooltip');

      expect(tooltip).toHaveTextContent('Some details');
      expect(badge).toHaveAttribute('aria-describedby', tooltip.id);
    });

    // A natively disabled control fires no `click` for a tap inside it either.
    it('opens the tooltip on a tap inside a disabled control', async () => {
      renderWithRoot(
        <ItemButton isDisabled suffix={<InfoBadge tooltip="Some details" />}>
          Schema
        </ItemButton>,
      );

      expect(screen.getByRole('button')).toBeDisabled();
      await tap(screen.getByTestId('InfoBadge'));

      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Some details',
      );
    });

    it('closes the tooltip on a second tap', async () => {
      renderWithRoot(<InfoBadge tooltip="Some details" />);

      const badge = screen.getByTestId('InfoBadge');

      await tap(badge);
      await screen.findByRole('tooltip');
      await tap(badge);

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
      expect(badge).not.toHaveAttribute('aria-describedby');
    });

    it('closes the tooltip on a tap elsewhere', async () => {
      renderWithRoot(
        <>
          <InfoBadge tooltip="Some details" />
          <p>Elsewhere</p>
        </>,
      );

      await tap(screen.getByTestId('InfoBadge'));
      await screen.findByRole('tooltip');
      await tap(screen.getByText('Elsewhere'));

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
    });

    it('closes the tooltip on Escape', async () => {
      renderWithRoot(<InfoBadge tooltip="Some details" />);

      await tap(screen.getByTestId('InfoBadge'));
      await screen.findByRole('tooltip');
      await userEvent.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
    });

    it('opens the tooltip without toggling the field it labels', async () => {
      renderWithRoot(
        <Switch
          label="Enabled"
          labelSuffix={<InfoBadge tooltip="Details" />}
        />,
      );

      await tap(screen.getByTestId('InfoBadge'));

      expect(await screen.findByRole('tooltip')).toHaveTextContent('Details');
      expect(screen.getByRole('switch')).not.toBeChecked();
    });

    it("reports the tap to the tooltip's `onOpenChange`", async () => {
      const onOpenChange = vi.fn();

      renderWithRoot(
        <InfoBadge tooltip={{ title: 'Configured', onOpenChange }} />,
      );

      await tap(screen.getByTestId('InfoBadge'));

      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Configured',
      );
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
    });

    // Hover opens the tooltip for a mouse, and its press closes it.
    it('leaves a mouse click to hover', async () => {
      renderWithRoot(<InfoBadge tooltip="Some details" />);

      await userEvent.click(screen.getByTestId('InfoBadge'), {
        skipHover: true,
      });

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('does not open a disabled tooltip', async () => {
      const onOpenChange = vi.fn();

      renderWithRoot(
        <InfoBadge
          tooltip={{ title: 'Configured', isDisabled: true, onOpenChange }}
        />,
      );

      await tap(screen.getByTestId('InfoBadge'));

      expect(onOpenChange).not.toHaveBeenCalled();
    });

    /**
     * The tooltip a tap opened takes the tap that dismisses it, and it is
     * portaled out of the dialog, so the dialog counted that tap as outside
     * and closed with the form in it.
     */
    it('closes on a tap on the tooltip and keeps the dialog it sits in', async () => {
      const onDialogOpenChange = vi.fn();

      renderWithRoot(
        <DialogTrigger defaultOpen onOpenChange={onDialogOpenChange}>
          <Button>Open</Button>
          <Dialog aria-label="Token">
            <TextInput label="Scopes" labelTooltip="Space-separated scopes." />
          </Dialog>
        </DialogTrigger>,
      );

      await tap(await screen.findByTestId('InfoBadge'));
      await tap(await screen.findByRole('tooltip'));

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
      expect(onDialogOpenChange).not.toHaveBeenCalled();
    });

    it('treats a tooltip the consumer closes and reopens as its own', async () => {
      const onOpenChange = vi.fn();
      let setOpenFromOutside: (isOpen: boolean) => void = () => {};

      function Controlled() {
        const [isOpen, setOpen] = useState(false);

        setOpenFromOutside = setOpen;

        return (
          <>
            <InfoBadge
              tooltip={{
                title: 'Configured',
                isOpen,
                onOpenChange: (open: boolean) => {
                  onOpenChange(open);
                  setOpen(open);
                },
              }}
            />
            <p>Elsewhere</p>
          </>
        );
      }

      renderWithRoot(<Controlled />);

      await tap(screen.getByTestId('InfoBadge'));
      await screen.findByRole('tooltip');

      act(() => setOpenFromOutside(false));
      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });

      // The tap left focus on the badge, and React Aria closes the tooltip of
      // any trigger that loses focus. Moving focus off first leaves only the
      // tap's own close to check.
      act(() => screen.getByTestId('InfoBadge').blur());
      act(() => setOpenFromOutside(true));
      await screen.findByRole('tooltip');
      onOpenChange.mockClear();
      await userEvent.click(screen.getByText('Elsewhere'));

      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('leaves a tooltip a tap did not open to a click elsewhere', async () => {
      const onOpenChange = vi.fn();

      renderWithRoot(
        <>
          <InfoBadge
            tooltip={{ title: 'Configured', defaultOpen: true, onOpenChange }}
          />
          <p>Elsewhere</p>
        </>,
      );

      await screen.findByRole('tooltip');
      await userEvent.click(screen.getByText('Elsewhere'));

      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });
});
