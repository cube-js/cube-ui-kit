import { useState } from 'react';

import { act, renderWithRoot, screen, userEvent, waitFor } from '../../test';

import { Tag } from './Tag';

const tap = (target: Element) =>
  userEvent.pointer({ keys: '[TouchA]', target });

/**
 * React Aria opens a tooltip on mouse hover or on visible focus. Touch has no
 * hover, a `Tag` takes no focus, and a press closes the tooltip, so a tap on a
 * phone opened nothing. A `Tag` is not interactive (only its close button is),
 * so a tap on it toggles a tooltip of its own, as on a plain `InfoBadge`.
 */
describe('<Tag /> tooltip on touch', () => {
  it('opens the tooltip on a tap', async () => {
    renderWithRoot(<Tag tooltip="Finance, Board pack">3 labels</Tag>);

    const tag = screen.getByTestId('Tag');

    await tap(tag);

    const tooltip = await screen.findByRole('tooltip');

    expect(tooltip).toHaveTextContent('Finance, Board pack');
    expect(tag).toHaveAttribute('aria-describedby', tooltip.id);
  });

  it('opens a configured tooltip on a tap', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(
      <Tag tooltip={{ title: 'Configured', onOpenChange }}>3 labels</Tag>,
    );

    await tap(screen.getByTestId('Tag'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Configured');
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it('closes the tooltip on a second tap', async () => {
    renderWithRoot(<Tag tooltip="Finance, Board pack">3 labels</Tag>);

    const tag = screen.getByTestId('Tag');

    await tap(tag);
    await screen.findByRole('tooltip');
    await tap(tag);

    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  it('closes the tooltip on a tap elsewhere', async () => {
    renderWithRoot(
      <>
        <Tag tooltip="Finance, Board pack">3 labels</Tag>
        <p>Elsewhere</p>
      </>,
    );

    await tap(screen.getByTestId('Tag'));
    await screen.findByRole('tooltip');
    await tap(screen.getByText('Elsewhere'));

    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  it('closes the tooltip on Escape', async () => {
    renderWithRoot(<Tag tooltip="Finance, Board pack">3 labels</Tag>);

    await tap(screen.getByTestId('Tag'));
    await screen.findByRole('tooltip');
    await userEvent.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  // A row that opens on a click should not open when the user only wanted the
  // tooltip of a Tag in it.
  it('keeps the tap from the row around it', async () => {
    const onRowPointerDown = vi.fn();
    const onRowMouseDown = vi.fn();
    const onRowClick = vi.fn();

    renderWithRoot(
      <div
        onPointerDown={onRowPointerDown}
        onMouseDown={onRowMouseDown}
        onClick={onRowClick}
      >
        <Tag tooltip="Finance, Board pack">3 labels</Tag>
      </div>,
    );

    await tap(screen.getByTestId('Tag'));
    await screen.findByRole('tooltip');

    expect(onRowPointerDown).not.toHaveBeenCalled();
    // The mouse events a browser fires after a tap.
    expect(onRowMouseDown).not.toHaveBeenCalled();
    expect(onRowClick).not.toHaveBeenCalled();
  });

  // `stopPropagation` alone doesn't stop a label from passing a click on to
  // its control.
  it('keeps the tap from the control of a label around it', async () => {
    renderWithRoot(
      <label>
        <input type="checkbox" aria-label="Pick" />
        <Tag tooltip="Finance, Board pack">3 labels</Tag>
      </label>,
    );

    await tap(screen.getByTestId('Tag'));

    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Pick' })).not.toBeChecked();
  });

  it('keeps a tap on the tooltip from the row around it', async () => {
    const onRowClick = vi.fn();

    renderWithRoot(
      <div onClick={onRowClick}>
        <Tag tooltip="Finance, Board pack">3 labels</Tag>
      </div>,
    );

    await tap(screen.getByTestId('Tag'));
    await tap(await screen.findByRole('tooltip'));

    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
    expect(onRowClick).not.toHaveBeenCalled();
  });

  // Hover opens the tooltip for a mouse, and a click on the Tag still belongs
  // to the row around it, as before.
  it('leaves a mouse click to hover and to the row', async () => {
    const onRowClick = vi.fn();

    renderWithRoot(
      <div onClick={onRowClick}>
        <Tag tooltip="Finance, Board pack">3 labels</Tag>
      </div>,
    );

    await userEvent.click(screen.getByTestId('Tag'), { skipHover: true });

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  // The automatic tooltip repeats a cut-off label, so it is no reason to take
  // a tap from the row: a truncated Tag in a row still opens the row.
  it.each([
    ['the default', undefined],
    ['an automatic object', { title: 'Cut-off text', auto: true }],
  ])('leaves a tap on a Tag with %s tooltip to the row', async (_, tooltip) => {
    const onRowClick = vi.fn();

    renderWithRoot(
      <div onClick={onRowClick}>
        <Tag tooltip={tooltip}>3 labels</Tag>
      </div>,
    );

    await tap(screen.getByTestId('Tag'));

    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  // The close button is the Tag's one action: a tap on it runs the action.
  it('closes the Tag on a tap on its close button without opening the tooltip', async () => {
    const onClose = vi.fn();
    const onOpenChange = vi.fn();

    renderWithRoot(
      <Tag
        isClosable
        tooltip={{ title: 'Finance, Board pack', onOpenChange }}
        onClose={onClose}
      >
        3 labels
      </Tag>,
    );

    await tap(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalledWith(true);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('does not open a disabled tooltip', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(
      <Tag tooltip={{ title: 'Configured', isDisabled: true, onOpenChange }}>
        3 labels
      </Tag>,
    );

    await tap(screen.getByTestId('Tag'));

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('follows a controlled tooltip', async () => {
    let setOpenFromOutside: (isOpen: boolean) => void = () => {};

    function Controlled() {
      const [isOpen, setOpen] = useState(false);

      setOpenFromOutside = setOpen;

      return (
        <Tag tooltip={{ title: 'Configured', isOpen, onOpenChange: setOpen }}>
          3 labels
        </Tag>
      );
    }

    renderWithRoot(<Controlled />);

    await tap(screen.getByTestId('Tag'));
    await screen.findByRole('tooltip');

    act(() => setOpenFromOutside(false));

    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });
});
