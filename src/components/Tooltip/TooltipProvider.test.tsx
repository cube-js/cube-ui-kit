import { RefObject } from 'react';

import {
  act,
  fireEvent,
  hoverWithPointer,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import { Button } from '../Button/Button';
import { ItemAction } from '../ItemAction/ItemAction';
import { ItemTable } from '../ItemTable/ItemTable';
import { Radio } from '../RadioGroup/Radio';
import { Tag } from '../Tag/Tag';

import { TooltipProvider } from './TooltipProvider';

describe('<TooltipProvider />', () => {
  /**
   * The provider used to render its children bare and swap them into
   * `TooltipTrigger` from an effect of its own — an SSR guard that cost every
   * client-rendered tree a second commit, and its trigger a remount one task
   * after everything watching the mount had already called it finished.
   *
   * Anything holding the trigger by then was left with a node React had
   * detached: a Storybook play function that resolved a button and clicked it
   * a few `await`s later saw the click go nowhere at all — no pointer event
   * reached the document — and Chromatic failed on a menu that never opened.
   * `useIsSSR` answers on the first render on the client, so there is no
   * second commit to be late.
   */
  it('mounts its trigger in a single commit', () => {
    const nodes = new Set<HTMLElement>();

    renderWithRoot(
      <TooltipProvider title="Tip">
        {(triggerProps, ref?: RefObject<HTMLElement>) => (
          <button
            {...triggerProps}
            ref={(element: HTMLButtonElement | null) => {
              if (element) nodes.add(element);
              if (ref)
                (ref as { current: HTMLElement | null }).current = element;
            }}
            type="button"
          >
            Trigger
          </button>
        )}
      </TooltipProvider>,
    );

    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(nodes.size).toBe(1);
  });

  /**
   * A disabled tooltip renders nothing, but its trigger used to open anyway.
   * While open, React Aria stops every `Escape` at the document and describes
   * the trigger by the id of a tooltip that is not there. `Item` and `Radio`
   * keep a disabled auto tooltip mounted while their label fits, so this hit
   * every button radio and every tab with actions.
   */
  it('keeps a disabled tooltip closed', async () => {
    const onKeyDown = vi.fn();

    renderWithRoot(
      <div onKeyDown={(event) => onKeyDown(event.key)}>
        <button type="button">Elsewhere</button>
        <TooltipProvider isDisabled title="Tip">
          {(triggerProps, ref?: RefObject<HTMLElement>) => (
            <span
              {...triggerProps}
              ref={(element: HTMLSpanElement | null) => {
                if (ref)
                  (ref as { current: HTMLElement | null }).current = element;
              }}
            >
              Trigger
            </span>
          )}
        </TooltipProvider>
      </div>,
    );

    screen.getByRole('button').focus();
    await hoverWithPointer(screen.getByText('Trigger'));
    // Past the default open delay.
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)));

    expect(screen.getByText('Trigger')).not.toHaveAttribute('aria-describedby');

    await userEvent.keyboard('{Escape}');

    expect(onKeyDown).toHaveBeenCalledWith('Escape');
  });

  /**
   * The provider used to forward only `tooltipStyles` and `width` to the
   * tooltip, so a test had to find it by `role="tooltip"` — which works only
   * while exactly one is open and never says whose it is.
   */
  it('puts its qa on the rendered tooltip', async () => {
    renderWithRoot(
      <TooltipProvider title="Tip" qa="TriggerTooltip">
        <Button>Trigger</Button>
      </TooltipProvider>,
    );

    await userEvent.tab();

    await waitFor(() =>
      expect(screen.getByTestId('TriggerTooltip')).toHaveAttribute(
        'role',
        'tooltip',
      ),
    );
    expect(screen.getByTestId('TriggerTooltip')).toHaveTextContent('Tip');
  });

  it('takes the qa from a component’s tooltip object', async () => {
    renderWithRoot(
      <Button tooltip={{ title: 'Tip', qa: 'ButtonTooltip' }}>Trigger</Button>,
    );

    await userEvent.tab();

    await waitFor(() =>
      expect(screen.getByTestId('ButtonTooltip')).toHaveTextContent('Tip'),
    );
  });

  describe('on touch', () => {
    const tap = (target: Element) =>
      userEvent.pointer({ keys: '[TouchA]', target });

    const Plain = ({ title = 'Marketing leads have full access' }) => (
      <TooltipProvider title={title}>
        {(triggerProps, ref) => (
          <span
            {...triggerProps}
            ref={ref as RefObject<HTMLSpanElement>}
            tabIndex={0}
          >
            3 leads
          </span>
        )}
      </TooltipProvider>
    );

    /**
     * React Aria opens a tooltip on mouse hover or on visible focus. A tap
     * gives neither, so a tooltip on a trigger with no action never opened on
     * a phone.
     */
    it('opens on a tap on a trigger with no action', async () => {
      renderWithRoot(<Plain />);

      const trigger = screen.getByText('3 leads');

      await tap(trigger);

      const tooltip = await screen.findByRole('tooltip');

      expect(tooltip).toHaveTextContent('Marketing leads have full access');
      expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    });

    it('closes on a second tap and on a tap elsewhere', async () => {
      renderWithRoot(
        <>
          <Plain />
          <p>Elsewhere</p>
        </>,
      );

      const trigger = screen.getByText('3 leads');

      await tap(trigger);
      await screen.findByRole('tooltip');
      await tap(trigger);

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });

      await tap(trigger);
      await screen.findByRole('tooltip');
      await tap(screen.getByText('Elsewhere'));

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
    });

    // A tooltip a tap opened has no hover or focus to end, so `Escape` is
    // the keyboard's way out, as on a plain `InfoBadge`.
    it('closes on Escape', async () => {
      renderWithRoot(<Plain />);

      await tap(screen.getByText('3 leads'));
      await screen.findByRole('tooltip');
      await userEvent.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
    });

    it('tells the consumer it opened', async () => {
      const onOpenChange = vi.fn();

      renderWithRoot(
        <TooltipProvider title="Tip" onOpenChange={onOpenChange}>
          {(triggerProps, ref) => (
            <span {...triggerProps} ref={ref as RefObject<HTMLSpanElement>}>
              Trigger
            </span>
          )}
        </TooltipProvider>,
      );

      await tap(screen.getByText('Trigger'));

      expect(await screen.findByRole('tooltip')).toHaveTextContent('Tip');
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
    });

    // A row or a column header that opens, sorts or selects on a click keeps
    // doing so when the tap lands on a tooltip trigger in it.
    it('tells the consumer of each open and close once, and of no unmount', async () => {
      const onOpenChange = vi.fn();
      const { unmount } = renderWithRoot(
        <TooltipProvider title="Details" onOpenChange={onOpenChange}>
          {(triggerProps, ref) => (
            <span {...triggerProps} ref={ref as RefObject<HTMLSpanElement>}>
              Trigger
            </span>
          )}
        </TooltipProvider>,
      );
      const trigger = screen.getByText('Trigger');

      await tap(trigger);
      await tap(trigger);
      await waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
      );
      await tap(trigger);

      expect(onOpenChange.mock.calls).toEqual([[true], [false], [true]]);

      unmount();
      // Longer than the delayed close of a tooltip that is still mounted.
      await wait(600);

      expect(onOpenChange).toHaveBeenCalledTimes(3);
    });

    it('leaves the next hover its delay after it closes', async () => {
      renderWithRoot(
        <>
          <Tag tooltip="Tapped">Tag</Tag>
          <Button tooltip="Hovered">Save</Button>
          <p>Elsewhere</p>
        </>,
      );

      await tap(screen.getByText('Tag'));
      await screen.findByRole('tooltip');
      await tap(screen.getByText('Elsewhere'));
      await waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
      );
      // React Stately keeps tooltips instant for a while after one closes.
      await act(() => wait(600));

      await hoverWithPointer(screen.getByRole('button'));

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Hovered');
    });

    it('lets the tap reach a click handler around it', async () => {
      const onRowClick = vi.fn();

      renderWithRoot(
        <div onClick={onRowClick}>
          <Plain />
        </div>,
      );

      await tap(screen.getByText('3 leads'));

      expect(await screen.findByRole('tooltip')).toBeInTheDocument();
      expect(onRowClick).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['before', true],
      ['after', false],
    ])(
      'keeps a trigger’s own onClick spread %s the trigger props',
      async (_, isBefore) => {
        const onClick = vi.fn();

        renderWithRoot(
          <TooltipProvider title="Tip">
            {(triggerProps, ref) =>
              isBefore ? (
                <span
                  onClick={onClick}
                  {...triggerProps}
                  ref={ref as RefObject<HTMLSpanElement>}
                >
                  Row
                </span>
              ) : (
                <span
                  {...triggerProps}
                  ref={ref as RefObject<HTMLSpanElement>}
                  onClick={onClick}
                >
                  Row
                </span>
              )
            }
          </TooltipProvider>,
        );

        await userEvent.click(screen.getByText('Row'));

        expect(onClick).toHaveBeenCalledTimes(1);

        await tap(screen.getByText('Row'));

        expect(onClick).toHaveBeenCalledTimes(2);
        expect(await screen.findByRole('tooltip')).toHaveTextContent('Tip');
      },
    );

    it('closes on a tap on the tooltip, which the row around never gets', async () => {
      const onRowClick = vi.fn();

      renderWithRoot(
        <div onClick={onRowClick}>
          <Plain />
        </div>,
      );

      await tap(screen.getByText('3 leads'));

      const tooltip = await screen.findByRole('tooltip');

      // The tap on the trigger reaches the row; the one on the tooltip doesn't.
      onRowClick.mockClear();
      await tap(tooltip);

      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
      expect(onRowClick).not.toHaveBeenCalled();
    });

    // An element around the trigger would break a parent's `:first-child`
    // and `> *` rules.
    it('renders the trigger as a direct child of its parent', () => {
      renderWithRoot(
        <div data-qa="Parent">
          <Plain />
        </div>,
      );

      expect(screen.getByText('3 leads').parentElement).toBe(
        screen.getByTestId('Parent'),
      );
    });

    // A touch that turned into a scroll fired no click; a later click from
    // the keyboard or a script is not a tap.
    it('ignores a click that follows no tap', async () => {
      renderWithRoot(<Plain />);

      const trigger = screen.getByText('3 leads');

      fireEvent.pointerDown(trigger, { pointerType: 'touch' });
      fireEvent.click(trigger, { detail: 0 });

      await act(async () => {});
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('ignores a touch that turned into a scroll', async () => {
      renderWithRoot(<Plain />);

      const trigger = screen.getByText('3 leads');

      fireEvent.pointerDown(trigger, { pointerType: 'touch' });
      fireEvent.pointerCancel(trigger, { pointerType: 'touch' });
      fireEvent.click(trigger, { detail: 1 });

      await act(async () => {});
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('opens only the innermost tooltip on a tap', async () => {
      renderWithRoot(
        <TooltipProvider title="Outer">
          {(triggerProps, ref) => (
            <span {...triggerProps} ref={ref as RefObject<HTMLSpanElement>}>
              Leads: <Plain />
            </span>
          )}
        </TooltipProvider>,
      );

      await tap(screen.getByText('3 leads'));

      const tooltips = await screen.findAllByRole('tooltip');

      expect(tooltips).toHaveLength(1);
      expect(tooltips[0]).toHaveTextContent('Marketing leads');
    });

    // `ItemAction` is a control in the render-function form: the most common
    // one in UI Kit. A `Button` child goes through the element form.
    it.each([
      [
        'a render-function trigger',
        (onPress: () => void) => (
          <ItemAction tooltip="Tip" icon={<span />} onPress={onPress} />
        ),
      ],
      [
        'an element trigger',
        (onPress: () => void) => (
          <TooltipProvider title="Tip">
            <Button onPress={onPress}>Open members</Button>
          </TooltipProvider>
        ),
      ],
    ])(
      'leaves a tap on %s that is a button to the button',
      async (_, render) => {
        const onPress = vi.fn();

        renderWithRoot(render(onPress));

        await tap(screen.getByRole('button'));

        expect(onPress).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      },
    );

    // A link or a menu item around a plain trigger keeps its tap, so the
    // tooltip never cancels a navigation or a selection.
    it('leaves a tap to a control around the trigger', async () => {
      const onClick = vi.fn();

      renderWithRoot(
        <button type="button" onClick={onClick}>
          <Plain />
        </button>,
      );

      await tap(screen.getByText('3 leads'));

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    // A sortable header sorts on a tap; one with no action has nothing to run.
    it.each([
      ['opens on a tap in a table header with no action', false],
      ['leaves a tap in a sortable table header to the sort', true],
    ])('%s', async (_, isSortable) => {
      renderWithRoot(
        <ItemTable
          aria-label="Leads"
          data={[{ id: 'r0', leads: 3 }]}
          columns={[{ key: 'leads', title: <Plain />, isSortable }]}
        />,
      );

      await tap(screen.getByText('3 leads'));

      if (isSortable) {
        expect(screen.getByRole('columnheader')).toHaveAttribute('aria-sort');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } else {
        expect(await screen.findByRole('tooltip')).toHaveTextContent(
          'Marketing leads have full access',
        );
      }
    });

    /**
     * The reason a control is refused, on a wrapper around it (Cloud's
     * `RefusedControl`). A natively disabled control fires no `click`, so the
     * tap ends on `pointerup`.
     */
    describe('around a disabled control', () => {
      const Refused = ({ title, label }: { title: string; label: string }) => (
        <TooltipProvider title={title}>
          {(triggerProps, ref) => (
            <div {...triggerProps} ref={ref as RefObject<HTMLDivElement>}>
              <Radio.Group isDisabled type="button" aria-label={label}>
                <Radio value="on">{label}</Radio>
              </Radio.Group>
            </div>
          )}
        </TooltipProvider>
      );

      it('toggles on a tap on a natively disabled control', async () => {
        renderWithRoot(<Refused title="Why" label="Freeze" />);

        const radio = screen.getByRole('radio');

        expect(radio).toBeDisabled();
        await tap(radio);
        expect(await screen.findByRole('tooltip')).toHaveTextContent('Why');

        await tap(radio);
        await waitFor(() => {
          expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        });
      });

      it('toggles on a tap on an `aria-disabled` control', async () => {
        renderWithRoot(<ItemAction isDisabled tooltip="Why" icon={<span />} />);

        const action = screen.getByRole('button');

        expect(action).toHaveAttribute('aria-disabled', 'true');
        await tap(action);
        expect(await screen.findByRole('tooltip')).toHaveTextContent('Why');

        await tap(action);
        await waitFor(() => {
          expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        });
      });

      it('ignores a touch that turned into a scroll', async () => {
        renderWithRoot(<Refused title="Why" label="Freeze" />);

        const radio = screen.getByRole('radio');

        fireEvent.pointerDown(radio, { pointerType: 'touch' });
        fireEvent.pointerCancel(radio, { pointerType: 'touch' });
        fireEvent.pointerUp(radio, { pointerType: 'touch' });

        await act(async () => {});
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });

      // React Aria waits for the `click` of a press outside, which a natively
      // disabled control never fires.
      it('closes on a tap on another disabled control', async () => {
        renderWithRoot(
          <>
            <Refused title="First reason" label="First" />
            <Refused title="Second reason" label="Second" />
          </>,
        );

        await tap(screen.getByRole('radio', { name: 'First' }));
        await screen.findByRole('tooltip');
        await tap(screen.getByRole('radio', { name: 'Second' }));

        await waitFor(() => {
          const tooltips = screen.getAllByRole('tooltip');

          expect(tooltips).toHaveLength(1);
          expect(tooltips[0]).toHaveTextContent('Second reason');
        });
      });
    });

    // `CopySnippet`'s copy and show buttons sit inside its trigger.
    it('leaves a tap to a control inside the trigger', async () => {
      const onClick = vi.fn();

      renderWithRoot(
        <TooltipProvider title="Full content">
          {(triggerProps, ref) => (
            <span {...triggerProps} ref={ref as RefObject<HTMLSpanElement>}>
              Code{' '}
              <button type="button" onClick={onClick}>
                Copy
              </button>
            </span>
          )}
        </TooltipProvider>,
      );

      await tap(screen.getByRole('button', { name: 'Copy' }));

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

      await tap(screen.getByText(/Code/));

      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Full content',
      );
    });

    it.each([
      ['a focus-only tooltip', { title: 'Tip', trigger: 'focus' as const }],
      ['a tooltip with nothing to show', { title: null }],
      ['a disabled tooltip', { title: 'Tip', isDisabled: true }],
    ])('leaves the tap of %s to what is around it', async (_, props) => {
      const onRowClick = vi.fn();

      // What is around it here is a row with a tooltip of its own: the inner
      // trigger must not count as the innermost one and keep the tap from it.
      renderWithRoot(
        <TooltipProvider title="Row tip">
          {(rowProps, rowRef) => (
            <div
              {...rowProps}
              ref={rowRef as RefObject<HTMLDivElement>}
              onClick={onRowClick}
            >
              <TooltipProvider {...props}>
                {(triggerProps, ref) => (
                  <span
                    {...triggerProps}
                    ref={ref as RefObject<HTMLSpanElement>}
                  >
                    Trigger
                  </span>
                )}
              </TooltipProvider>
            </div>
          )}
        </TooltipProvider>,
      );

      await tap(screen.getByText('Trigger'));

      expect(onRowClick).toHaveBeenCalledTimes(1);

      const tooltips = await screen.findAllByRole('tooltip');

      expect(tooltips).toHaveLength(1);
      expect(tooltips[0]).toHaveTextContent('Row tip');
    });

    // A plain `InfoBadge` and a `Tag` with a tooltip of their own take every
    // tap on what they wrap, so a tooltip inside opens no second one.
    it('leaves a tap inside a Tag with its own tooltip to the Tag', async () => {
      renderWithRoot(
        <Tag tooltip="Tag tip">
          <Plain />
        </Tag>,
      );

      await tap(screen.getByText('3 leads'));

      const tooltips = await screen.findAllByRole('tooltip');

      expect(tooltips).toHaveLength(1);
      expect(tooltips[0]).toHaveTextContent('Tag tip');
    });
  });
});
