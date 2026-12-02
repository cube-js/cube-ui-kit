import { createRef } from 'react';

import { renderWithRoot, screen, userEvent } from '../../test';

import { PanelToggle } from './PanelToggle';

import type { FocusableRefValue } from '@react-types/shared';

describe('<PanelToggle />', () => {
  it('names itself after the left panel by default', () => {
    renderWithRoot(<PanelToggle />);

    const button = screen.getByRole('button', { name: 'Toggle left panel' });

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).not.toHaveAttribute('aria-pressed');
  });

  it.each([
    ['left', 'Toggle left panel'],
    ['top', 'Toggle top panel'],
    ['right', 'Toggle right panel'],
    ['bottom', 'Toggle bottom panel'],
  ] as const)('names itself after the %s panel', (side, name) => {
    renderWithRoot(<PanelToggle side={side} />);

    expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  it('reports the opposite state when pressed', async () => {
    const onOpenChange = vi.fn();
    const onPress = vi.fn();
    const { rerender } = renderWithRoot(
      <PanelToggle onOpenChange={onOpenChange} onPress={onPress} />,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);

    rerender(
      <PanelToggle isOpen onOpenChange={onOpenChange} onPress={onPress} />,
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(screen.getByRole('button'));

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('keeps its icon in place and grows the bar as the panel opens', () => {
    const { rerender } = renderWithRoot(<PanelToggle side="right" />);

    const icon = screen.getByTestId('SidebarIcon');
    const bar = icon.querySelector('[data-element="Bar"]');

    expect(icon).not.toHaveAttribute('data-open');

    rerender(<PanelToggle isOpen side="right" />);

    // The same icon, not a new one faded in over it: the bar's transition
    // resizes it.
    expect(screen.getAllByTestId('SidebarIcon')).toHaveLength(1);
    expect(screen.getByTestId('SidebarIcon')).toBe(icon);
    expect(icon.querySelector('[data-element="Bar"]')).toBe(bar);
    expect(icon).toHaveAttribute('data-open');
  });

  it('takes a name of its own', () => {
    renderWithRoot(<PanelToggle aria-label="Toggle navigation" />);

    expect(
      screen.getByRole('button', { name: 'Toggle navigation' }),
    ).toBeInTheDocument();
  });

  it('is named by its visible children', () => {
    renderWithRoot(<PanelToggle side="right">Filters</PanelToggle>);

    const button = screen.getByRole('button', { name: 'Filters' });

    expect(button).not.toHaveAttribute('aria-label');
  });

  it('passes its ref to the button', () => {
    const ref = createRef<FocusableRefValue<HTMLElement>>();

    renderWithRoot(<PanelToggle ref={ref} />);

    expect(ref.current?.UNSAFE_getDOMNode()).toBe(screen.getByRole('button'));
  });
});
