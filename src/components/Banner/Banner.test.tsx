import { render, renderWithRoot, screen, userEvent } from '../../test';

import { Banner } from './Banner';

describe('<Banner />', () => {
  it('should pin the dismiss button after the actions', async () => {
    const onDismiss = vi.fn();

    renderWithRoot(
      <Banner
        isDismissable
        actions={<Banner.Action>Upgrade</Banner.Action>}
        onDismiss={onDismiss}
      >
        Billing is overdue
      </Banner>,
    );

    const dismiss = screen.getByRole('button', { name: 'Hide banner' });

    // Its own zone keeps the top-right corner when the actions move below.
    expect(dismiss.closest('[data-element="PinnedActions"]')).not.toBeNull();
    expect(dismiss.closest('[data-element="Actions"]')).toBeNull();

    await userEvent.click(dismiss);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it.each(['danger', 'warning', 'note', 'success'] as const)(
    'hides the %s icon from screen readers',
    (theme) => {
      const { container } = render(
        <Banner theme={theme}>Billing is overdue</Banner>,
      );
      const icon = container.querySelector('svg');

      // The text carries the message; an exposed `<svg>` is read out as an
      // unnamed graphic.
      expect(icon).not.toBeNull();
      expect(icon!.closest('[aria-hidden="true"]')).not.toBeNull();
    },
  );
});
