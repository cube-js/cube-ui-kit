import { RefObject } from 'react';

import { renderWithRoot, screen, waitFor } from '../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../test/touch';
import { Button } from '../Button/Button';
import { Radio } from '../RadioGroup/Radio';

import { TooltipProvider } from './TooltipProvider';

/**
 * The tap is decided on `pointerdown` and applied on the `click` Chromium sends
 * after the touch, which React Aria's press handling on the page must leave in
 * place. Only a real touch shows that: jsdom fires whatever events a spec
 * names.
 */
describe('<TooltipProvider /> render function on a touch screen', () => {
  useTouchEmulation();

  it('toggles its tooltip on a tap on a trigger with no action', async () => {
    renderWithRoot(
      <div style={{ padding: 40 }}>
        <TooltipProvider title="Marketing leads have full access">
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
      </div>,
    );

    const trigger = screen.getByText('3 leads');

    await tapAt(centerOf(trigger));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Marketing leads have full access',
    );

    await tapAt(centerOf(trigger));

    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });

  // Chromium sends a natively disabled control the pointer events of a tap and
  // no `click`, which no simulated event can vouch for.
  it('moves between the tooltips around disabled controls', async () => {
    renderWithRoot(
      <div style={{ padding: 40, display: 'grid', gap: 80 }}>
        {['Rows', 'Columns'].map((label) => (
          <TooltipProvider key={label} title={`${label} are locked`}>
            {(triggerProps, ref) => (
              <div {...triggerProps} ref={ref as RefObject<HTMLDivElement>}>
                <Radio.Group isDisabled type="button" aria-label={label}>
                  <Radio value="on">{label}</Radio>
                </Radio.Group>
              </div>
            )}
          </TooltipProvider>
        ))}
      </div>,
    );

    await tapAt(centerOf(screen.getByText('Rows')));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Rows are locked',
    );

    await tapAt(centerOf(screen.getByText('Columns')));

    await waitFor(() => {
      const tooltips = screen.getAllByRole('tooltip');

      expect(tooltips).toHaveLength(1);
      expect(tooltips[0]).toHaveTextContent('Columns are locked');
    });

    await tapAt(centerOf(screen.getByText('Columns')));

    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });

  it("toggles a disabled control's own tooltip", async () => {
    renderWithRoot(
      <div style={{ padding: 40 }}>
        <Button isDisabled tooltip="Nothing to export yet">
          Export
        </Button>
      </div>,
    );

    const button = screen.getByRole('button');

    await tapAt(centerOf(button));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Nothing to export yet',
    );

    await tapAt(centerOf(button));

    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });
});
