import { RefObject } from 'react';

import { renderWithRoot, screen, waitFor } from '../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../test/touch';
import { Button } from '../Button/Button';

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

  it('leaves a tap on a button inside the trigger to the button', async () => {
    const onPress = vi.fn();

    renderWithRoot(
      <div style={{ padding: 40 }}>
        <TooltipProvider title="npm install">
          {(triggerProps, ref) => (
            <span {...triggerProps} ref={ref as RefObject<HTMLSpanElement>}>
              <span>npm install</span>{' '}
              <Button size="small" onPress={onPress}>
                Copy
              </Button>
            </span>
          )}
        </TooltipProvider>
      </div>,
    );

    await tapAt(centerOf(screen.getByRole('button', { name: 'Copy' })));

    await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // Had the button's tap opened the tooltip, this tap would close it.
    await tapAt(centerOf(screen.getByText('npm install')));

    expect(await screen.findByRole('tooltip')).toHaveTextContent('npm install');
  });
});
