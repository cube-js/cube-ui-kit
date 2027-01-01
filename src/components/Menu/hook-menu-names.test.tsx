import {
  act,
  fireEvent,
  renderWithRoot,
  screen,
  userEvent,
  within,
} from '../../test';

import { Menu } from './Menu';
import { useAnchoredMenu } from './use-anchored-menu';
import { useContextMenu } from './use-context-menu';

import type { CubeMenuProps } from './Menu';

/**
 * Neither hook has a trigger on the page, so nothing names the menu but the
 * props it gets. A reference to the missing trigger would also hide React
 * Aria's warning about a menu without a name.
 */

const REFERENCES = ['aria-labelledby', 'aria-controls', 'aria-describedby'];

type NameProps = Pick<
  CubeMenuProps<object>,
  'aria-label' | 'aria-labelledby' | 'aria-describedby'
>;

function AnchoredMenu(props: NameProps) {
  const { anchorRef, open, rendered } = useAnchoredMenu<CubeMenuProps<object>>(
    Menu,
    undefined,
    { ...props, children: <Menu.Item key="edit">Edit</Menu.Item> },
  );

  return (
    <div>
      <button
        ref={anchorRef as React.RefObject<HTMLButtonElement | null>}
        onClick={() => open()}
      >
        Target
      </button>
      {rendered}
    </div>
  );
}

function ContextMenu(props: NameProps) {
  const { targetRef, rendered } = useContextMenu<
    HTMLButtonElement,
    CubeMenuProps<object>
  >(Menu, undefined, {
    ...props,
    children: <Menu.Item key="edit">Edit</Menu.Item>,
  });

  return (
    <div>
      <button ref={targetRef}>Target</button>
      {rendered}
    </div>
  );
}

const HOOKS = [
  {
    hook: 'useAnchoredMenu',
    Fixture: AnchoredMenu,
    open: () => userEvent.click(screen.getByText('Target')),
  },
  {
    hook: 'useContextMenu',
    Fixture: ContextMenu,
    open: () => act(() => fireEvent.contextMenu(screen.getByText('Target'))),
  },
];

/** The references in the open menu's overlay that point at no element. */
function brokenReferences() {
  const overlay = screen.getByTestId('Popover');

  return [overlay, ...overlay.querySelectorAll('*')].flatMap((element) =>
    REFERENCES.flatMap((name) =>
      (element.getAttribute(name)?.split(/\s+/) ?? [])
        .filter((id) => !document.getElementById(id))
        .map((id) => `${element.getAttribute('role')} ${name}=${id}`),
    ),
  );
}

describe.each(HOOKS)('the name of a $hook menu', ({ Fixture, open }) => {
  it.each<[string, NameProps]>([
    ['aria-label', { 'aria-label': 'Report actions' }],
    ['aria-labelledby', { 'aria-labelledby': 'report-title' }],
  ])('comes from the consumer’s %s', async (_, props) => {
    renderWithRoot(
      <>
        <h2 id="report-title">Report actions</h2>
        <p id="report-help">Acts on the open report</p>
        <Fixture {...props} aria-describedby="report-help" />
      </>,
    );
    await open();

    const menu = screen.getByRole('menu', { name: 'Report actions' });

    expect(menu).toHaveAccessibleDescription('Acts on the open report');
    expect(within(menu).getByRole('menuitem')).toHaveAccessibleName('Edit');
    expect(brokenReferences()).toEqual([]);
  });

  it('is missing without one, and React Aria says so', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderWithRoot(<Fixture />);
    await open();

    expect(screen.getByRole('menu')).not.toHaveAttribute('aria-labelledby');
    expect(screen.getByRole('menu')).not.toHaveAttribute('aria-label');
    expect(brokenReferences()).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      'An aria-label or aria-labelledby prop is required for accessibility.',
    );
    warn.mockRestore();
  });
});
