import {
  act,
  fireEvent,
  render,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';
import { Disclosure } from '../Disclosure/Disclosure';
import { Menu } from '../Menu/Menu';

import { ItemButton } from './ItemButton';

describe('<ItemButton /> aria-pressed', () => {
  /**
   * `isSelected` used to reach the DOM as `aria-selected`, which is not a
   * state of role `button`, so screen readers ignored it and a toggle built
   * from `ItemButton` read as a plain button. The docs promise `aria-pressed`.
   */
  it('derives aria-pressed from isSelected, without aria-selected', () => {
    render(
      <ItemButton isSelected qa="On">
        Hi
      </ItemButton>,
    );

    const button = screen.getByTestId('On');

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).not.toHaveAttribute('aria-selected');
  });

  it('reports an unpressed toggle rather than omitting the state', () => {
    render(
      <ItemButton isSelected={false} qa="Off">
        Hi
      </ItemButton>,
    );

    expect(screen.getByTestId('Off')).toHaveAttribute('aria-pressed', 'false');
  });

  it('adds nothing when isSelected is not used', () => {
    render(<ItemButton qa="Plain">Hi</ItemButton>);

    expect(screen.getByTestId('Plain')).not.toHaveAttribute('aria-pressed');
  });

  it('lets an explicit aria-pressed win', () => {
    render(
      <ItemButton isSelected aria-pressed={false} qa="Explicit">
        Hi
      </ItemButton>,
    );

    expect(screen.getByTestId('Explicit')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('keeps aria-selected for a call site that sets its own role', () => {
    render(
      <ItemButton isSelected role="tab" qa="Tab">
        Hi
      </ItemButton>,
    );

    const tab = screen.getByTestId('Tab');

    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(tab).not.toHaveAttribute('aria-pressed');
  });

  it('adds no aria-pressed to a link', () => {
    render(
      <ItemButton isSelected to="/docs" qa="Link">
        Docs
      </ItemButton>,
    );

    expect(screen.getByTestId('Link')).not.toHaveAttribute('aria-pressed');
  });

  it('adds no aria-pressed to a trigger that reports aria-expanded', () => {
    renderWithRoot(
      <Disclosure defaultExpanded>
        <Disclosure.Trigger>Section</Disclosure.Trigger>
        <Disclosure.Content>Body</Disclosure.Content>
      </Disclosure>,
    );

    const trigger = screen.getByTestId('DisclosureTrigger');

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).not.toHaveAttribute('aria-pressed');
  });
});

describe('<ItemButton /> props meant for useAction', () => {
  /**
   * `useAction` consumes `navigationOptions`, but `ItemButton` left it in the
   * props it spreads onto `Item`, so it also landed on the element as
   * `navigationOptions="[object Object]"` and React warned about an unknown
   * prop (CUB-5269).
   */
  it('keeps navigationOptions off the DOM element', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    renderWithRoot(
      <ItemButton
        to="/workbooks"
        navigationOptions={{ state: { from: 'sidebar' } }}
        qa="Link"
      >
        Workbooks
      </ItemButton>,
    );

    const link = screen.getByTestId('Link');

    expect(link).not.toHaveAttribute('navigationOptions');
    expect(link).not.toHaveAttribute('navigationoptions');
    expect(
      consoleError.mock.calls.some((args) =>
        String(args[0]).includes('navigationOptions'),
      ),
    ).toBe(false);

    consoleError.mockRestore();
  });

  it('keeps the deprecated label off the DOM element', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderWithRoot(
      <ItemButton label="Workbooks" qa="Labelled">
        Workbooks
      </ItemButton>,
    );

    expect(screen.getByTestId('Labelled')).not.toHaveAttribute('label');

    warn.mockRestore();
  });
});

describe('<ItemButton /> disabled', () => {
  it('shows its focus ring while disabled with a tooltip', async () => {
    renderWithRoot(
      <ItemButton
        isDisabled
        type="outline"
        tooltip="Not enough permissions"
        qa="Locked"
      >
        Locked
      </ItemButton>,
    );

    // The tooltip keeps it a Tab stop, so the ring has to show where focus is.
    // The default `item` type has no ring: rows show focus with their fill.
    await userEvent.tab();

    const button = screen.getByTestId('Locked');

    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('data-focused');
  });

  it('does not click its container with Enter while disabled with a tooltip', async () => {
    const onClick = vi.fn();

    renderWithRoot(
      <div onClick={onClick}>
        <ItemButton isDisabled tooltip="Not enough permissions">
          Locked
        </ItemButton>
      </div>,
    );

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');

    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('<ItemButton /> tooltip description', () => {
  it('keeps its own aria-describedby while the tooltip is open', async () => {
    renderWithRoot(
      <>
        <p id="hint">Opens the editor</p>
        <ItemButton aria-describedby="hint" tooltip="Edit the row">
          Edit
        </ItemButton>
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

describe('<ItemButton /> menu', () => {
  const ITEMS = [
    <Menu.Item key="rename">Rename</Menu.Item>,
    <Menu.Item key="delete">Delete</Menu.Item>,
  ];

  /** A `contextmenu` on `element` with `button`; whether the browser's menu would show. */
  function rightClickWith(element: Element, button: number) {
    let isBrowserMenu = true;

    act(() => {
      isBrowserMenu = fireEvent.contextMenu(element, {
        button,
        clientX: 20,
        clientY: 20,
      });
    });

    return isBrowserMenu;
  }

  /** A right-click on `element`; whether the browser's menu would show. */
  function rightClick(element: Element) {
    return rightClickWith(element, 2);
  }

  it('shows a ⋮ action after the row’s other actions, which opens the menu', async () => {
    const onAction = vi.fn();

    renderWithRoot(
      <ItemButton
        qa="Row"
        actions={<ItemButton.Action aria-label="Edit" />}
        menu={ITEMS}
        menuProps={{ onAction }}
      >
        Row
      </ItemButton>,
    );

    const edit = screen.getByRole('button', { name: 'Edit' });
    const more = screen.getByRole('button', { name: 'Actions' });

    expect(
      edit.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await userEvent.click(more);
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Rename' }),
    );

    expect(onAction).toHaveBeenCalledWith('rename', { opensElsewhere: false });
    // The ⋮ alone: a right-click keeps the browser's menu.
    expect(rightClick(screen.getByTestId('Row'))).toBe(true);
  });

  it('opens beside the row by default, and where menuPlacement says', async () => {
    const { rerender } = renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS}>
        Row
      </ItemButton>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));

    expect(await screen.findByTestId('Popover')).toHaveAttribute(
      'data-placement',
      'right',
    );

    await userEvent.keyboard('{Escape}');
    rerender(
      <ItemButton qa="Row" menu={ITEMS} menuPlacement="bottom end">
        Row
      </ItemButton>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));

    await waitFor(() => {
      expect(screen.getByTestId('Popover')).toHaveAttribute(
        'data-placement',
        'bottom',
      );
    });
  });

  it('opens the same menu on a right-click with contextMenu, and the ⋮ menu on Shift+F10', async () => {
    renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS} contextMenu>
        Row
      </ItemButton>,
    );

    expect(rightClick(screen.getByTestId('Row'))).toBe(false);
    expect(await screen.findByRole('menu')).toHaveTextContent('Rename');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    act(() => screen.getByTestId('Row').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Actions' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('shows no ⋮ with contextMenu="context-only", and opens on a right-click and Shift+F10', async () => {
    renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS} contextMenu="context-only">
        Row
      </ItemButton>,
    );

    expect(
      screen.queryByRole('button', { name: 'Actions' }),
    ).not.toBeInTheDocument();

    act(() => screen.getByTestId('Row').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    expect(await screen.findByRole('menu')).toHaveTextContent('Rename');
  });

  it('opens a right-click menu at the pointer, and a keyboard one where menuPlacement says', async () => {
    renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS} contextMenu="context-only">
        Row
      </ItemButton>,
    );

    expect(rightClick(screen.getByTestId('Row'))).toBe(false);
    expect(await screen.findByTestId('Popover')).toHaveAttribute(
      'data-placement',
      'bottom',
    );

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    act(() => screen.getByTestId('Row').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    await waitFor(() => {
      expect(screen.getByTestId('Popover')).toHaveAttribute(
        'data-placement',
        'right',
      );
    });
  });

  it('opens a long-press menu above the finger, not where menuPlacement says', () => {
    vi.useFakeTimers();

    try {
      const TOUCH = {
        pointerType: 'touch',
        pointerId: 2,
        isPrimary: true,
        button: 0,
        width: 10,
        height: 10,
        pressure: 0.5,
        clientX: 10,
        clientY: 10,
      };

      renderWithRoot(
        <ItemButton qa="Row" menu={ITEMS} contextMenu>
          Row
        </ItemButton>,
      );

      fireEvent.pointerDown(screen.getByTestId('Row'), TOUCH);
      act(() => vi.advanceTimersByTime(600));
      fireEvent.pointerUp(screen.getByTestId('Row'), TOUCH);

      expect(screen.getByTestId('Popover')).toHaveAttribute(
        'data-placement',
        'top',
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens no menu while disabled', () => {
    renderWithRoot(
      <ItemButton isDisabled qa="Row" menu={ITEMS} contextMenu>
        Row
      </ItemButton>,
    );

    expect(rightClick(screen.getByTestId('Row'))).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens its context menu on a link row, which a link inside it would not', async () => {
    renderWithRoot(
      <ItemButton qa="Row" to="#records/1" menu={ITEMS} contextMenu>
        Record
      </ItemButton>,
    );

    const row = screen.getByTestId('Row');

    expect(row.tagName).toBe('A');
    expect(rightClick(row)).toBe(false);
    expect(await screen.findByRole('menu')).toHaveTextContent('Rename');
  });

  it('opens a context-only menu on Shift+F10 even with its own onKeyDown', async () => {
    renderWithRoot(
      <ItemButton
        qa="Row"
        menu={ITEMS}
        contextMenu="context-only"
        // React Aria stops the key's propagation once there is a handler.
        onKeyDown={() => {}}
      >
        Row
      </ItemButton>,
    );

    act(() => screen.getByTestId('Row').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    expect(await screen.findByRole('menu')).toHaveTextContent('Rename');
  });

  it('names its context menu "Actions" by default', async () => {
    renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS} contextMenu="context-only">
        Row
      </ItemButton>,
    );

    rightClick(screen.getByTestId('Row'));

    expect(
      await screen.findByRole('menu', { name: 'Actions' }),
    ).toBeInTheDocument();
  });

  // The ⋮ names the menu it opens; the context menu takes the same name, so
  // one menu has one name whichever way it opens.
  it('names its context menu after the ⋮', async () => {
    renderWithRoot(
      <ItemButton
        qa="Row"
        menu={ITEMS}
        menuTriggerProps={{ 'aria-label': 'File actions' }}
        contextMenu
      >
        Row
      </ItemButton>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'File actions' }));
    expect(
      await screen.findByRole('menu', { name: 'File actions' }),
    ).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    rightClick(screen.getByTestId('Row'));
    expect(
      await screen.findByRole('menu', { name: 'File actions' }),
    ).toBeInTheDocument();
  });

  it('opens no menu on Shift+F10 when its ⋮ is disabled', async () => {
    renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS} menuTriggerProps={{ isDisabled: true }}>
        Row
      </ItemButton>,
    );

    act(() => screen.getByTestId('Row').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  // A row whose items come later (after a permission check) keeps its button
  // element, and the focus on it, as `actions={null}` does.
  it('keeps its button, and the focus on it, when menu items arrive', () => {
    const { rerender } = renderWithRoot(
      <ItemButton qa="Row" menu={[]}>
        Row
      </ItemButton>,
    );
    const button = screen.getByTestId('Row');

    act(() => button.focus());
    rerender(
      <ItemButton qa="Row" menu={ITEMS}>
        Row
      </ItemButton>,
    );

    expect(screen.getByTestId('Row')).toBe(button);
    expect(button).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument();
  });

  it('keeps the ⋮ menu closed when the ⋮ comes back after leaving while open', async () => {
    const { rerender } = renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS}>
        Row
      </ItemButton>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    await screen.findByRole('menu');

    rerender(
      <ItemButton qa="Row" menu={[]}>
        Row
      </ItemButton>,
    );
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    rerender(
      <ItemButton qa="Row" menu={ITEMS}>
        Row
      </ItemButton>,
    );

    expect(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('swallows the key’s own contextmenu after Shift+F10 opens the ⋮ menu', async () => {
    renderWithRoot(
      <ItemButton qa="Row" menu={ITEMS} contextMenu>
        Row
      </ItemButton>,
    );

    act(() => screen.getByTestId('Row').focus());
    // Held while the echo arrives: the guard's time limit starts at the release.
    await userEvent.keyboard('{Shift>}{F10>}');
    await screen.findByRole('menu');

    // Where a browser sends it on the key's release: focus is in the menu.
    expect(rightClickWith(screen.getByRole('menu'), 0)).toBe(false);
    await userEvent.keyboard('{/F10}{/Shift}');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('opens its context menu on a long press, on a plain row and on a link row', () => {
    vi.useFakeTimers();

    try {
      const TOUCH = {
        pointerType: 'touch',
        pointerId: 2,
        isPrimary: true,
        button: 0,
        width: 10,
        height: 10,
        pressure: 0.5,
        clientX: 10,
        clientY: 10,
      };
      const { rerender } = renderWithRoot(
        <ItemButton qa="Row" menu={ITEMS} contextMenu="context-only">
          Row
        </ItemButton>,
      );

      fireEvent.pointerDown(screen.getByTestId('Row'), TOUCH);
      act(() => vi.advanceTimersByTime(600));
      fireEvent.pointerUp(screen.getByTestId('Row'), TOUCH);

      expect(screen.getByRole('menu')).toBeInTheDocument();

      act(() => {
        rerender(
          <ItemButton
            qa="Row"
            to="#records/1"
            menu={ITEMS}
            contextMenu="context-only"
          >
            Row
          </ItemButton>,
        );
      });
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
      act(() => vi.advanceTimersByTime(600));

      fireEvent.pointerDown(screen.getByTestId('Row'), TOUCH);
      act(() => vi.advanceTimersByTime(600));
      fireEvent.pointerUp(screen.getByTestId('Row'), TOUCH);

      expect(screen.getByTestId('Row').tagName).toBe('A');
      expect(screen.getByRole('menu')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('leaves a link among its actions to the browser', () => {
    renderWithRoot(
      <ItemButton
        qa="Row"
        menu={ITEMS}
        contextMenu
        actions={<a href="#docs">Docs</a>}
      >
        Row
      </ItemButton>,
    );

    expect(rightClick(screen.getByRole('link', { name: 'Docs' }))).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows no ⋮ for a menu with no items', () => {
    renderWithRoot(
      <ItemButton qa="Row" menu={[]}>
        Row
      </ItemButton>,
    );

    expect(
      screen.queryByRole('button', { name: 'Actions' }),
    ).not.toBeInTheDocument();
  });
});
