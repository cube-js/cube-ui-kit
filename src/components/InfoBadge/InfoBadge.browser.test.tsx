import { renderWithRoot, screen, waitFor } from '../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../test/touch';
import { Button } from '../Button/Button';
import { TextInput } from '../TextInput/TextInput';

describe('<InfoBadge /> on a touch screen', () => {
  useTouchEmulation();

  /**
   * A tooltip a tap opened stays open until it is dismissed, and the natural
   * way to dismiss it is to tap it. The tooltip ignored pointer events, so
   * that tap pressed whatever it covered: a field label's tooltip sits over
   * the field or button above.
   */
  it('closes on a tap on the tooltip without pressing what it covers', async () => {
    const onPress = vi.fn();

    renderWithRoot(
      <div style={{ padding: 80, width: 320 }}>
        <Button width="100%" height="6x" onPress={onPress}>
          Covered
        </Button>
        <TextInput label="Scopes" labelTooltip="Space-separated scopes." />
      </div>,
    );

    await tapAt(centerOf(screen.getByTestId('InfoBadge')));

    const tooltip = await screen.findByRole('tooltip');

    await waitFor(() =>
      expect(tooltip).toHaveAttribute('data-phase', 'entered'),
    );

    const point = centerOf(tooltip);
    const button = screen.getByRole('button').getBoundingClientRect();

    // The tooltip covers the button, so a tap that passed through would press it.
    expect(point.x).toBeGreaterThan(button.left);
    expect(point.x).toBeLessThan(button.right);
    expect(point.y).toBeGreaterThan(button.top);
    expect(point.y).toBeLessThan(button.bottom);

    await tapAt(point);

    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
    expect(onPress).not.toHaveBeenCalled();
  });

  /**
   * The badge is a Tab stop, so a tap focuses it. That focus is a pointer's,
   * not the keyboard's: no ring, and the tap, not the focus, opens the
   * tooltip, so the next tap still closes it.
   */
  it('shows no focus ring on a tap, which still toggles the tooltip', async () => {
    renderWithRoot(
      <div style={{ padding: 20, width: 320 }}>
        <TextInput label="Scopes" labelTooltip="Space-separated scopes." />
      </div>,
    );

    const badge = screen.getByTestId('InfoBadge');

    await tapAt(centerOf(badge));
    await screen.findByRole('tooltip');

    expect(badge).toHaveFocus();
    expect(badge).not.toHaveAttribute('data-focused');

    await tapAt(centerOf(badge));

    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });

  /**
   * A tap inside an `<iframe>` lands in the frame's own document, so the tap
   * outside the tooltip that closes it never reached the page.
   */
  it('closes on a tap inside an iframe', async () => {
    renderWithRoot(
      <div style={{ padding: 20, width: 320 }}>
        <iframe
          title="App"
          sandbox="allow-scripts"
          srcDoc="<body style='margin:0'><button style='width:100%;height:120px'>In frame</button></body>"
          style={{ display: 'block', width: 240, height: 120, border: 'none' }}
        />
        <TextInput label="Scopes" labelTooltip="Space-separated scopes." />
      </div>,
    );

    await tapAt(centerOf(screen.getByTestId('InfoBadge')));
    await screen.findByRole('tooltip');

    await tapAt(centerOf(screen.getByTitle('App')));

    // The tap reached the frame, not the tooltip, which closes on a tap too.
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTitle('App')),
    );
    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });
});
