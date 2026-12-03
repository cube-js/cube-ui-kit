/**
 * Needs a browser for a press inside an `<iframe>`: only a real press lands in
 * the frame's own document and moves focus into it, which jsdom can't do.
 */
import { userEvent } from 'vitest/browser';

import { Button } from '../components/Button/Button';
import { Dialog } from '../components/Dialog/Dialog';
import { DialogTrigger } from '../components/Dialog/DialogTrigger';
import { Menu } from '../components/Menu/Menu';
import { MenuTrigger } from '../components/Menu/MenuTrigger';
import { Select } from '../components/Select/Select';
import { act, renderWithRoot, screen, waitFor } from '../test';

/**
 * A sandboxed frame, as an app or an embed runs in: its document isn't the
 * page's. Render it above the trigger, so the overlay opens below it and doesn't
 * cover it.
 */
function Frame({ title = 'App' }: { title?: string }) {
  return (
    <iframe
      title={title}
      sandbox="allow-scripts"
      srcDoc="<body style='margin:0'><button style='width:100%;height:120px'>In frame</button></body>"
      style={{ display: 'block', width: 240, height: 120, border: 'none' }}
    />
  );
}

async function pressInFrame(title = 'App') {
  await userEvent.click(screen.getByTitle(title));
}

/** Time for a close, or a focus hand-back, that the press would cause. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

function ActionsMenu() {
  return (
    <MenuTrigger>
      <Button>Actions</Button>
      <Menu aria-label="Actions">
        <Menu.Item key="edit">Edit</Menu.Item>
        <Menu.SubMenuTrigger>
          <Menu.Item key="share">Share</Menu.Item>
          <Menu aria-label="Share">
            <Menu.Item key="copy">Copy link</Menu.Item>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    </MenuTrigger>
  );
}

async function openActionsMenu() {
  await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
  await screen.findByRole('menu', { name: 'Actions' });
}

describe('a press inside an iframe outside an open overlay', () => {
  it('closes a menu, and leaves focus in the frame', async () => {
    renderWithRoot(
      <>
        <Frame />
        <ActionsMenu />
      </>,
    );
    await openActionsMenu();

    await pressInFrame();

    await waitFor(() =>
      expect(screen.queryByRole('menu', { name: 'Actions' })).toBeNull(),
    );
    await settle();
    expect(document.activeElement).toBe(screen.getByTitle('App'));
  });

  it('closes a menu and the submenu opened from it', async () => {
    renderWithRoot(
      <>
        <Frame />
        <ActionsMenu />
      </>,
    );
    await openActionsMenu();
    const share = screen.getByRole('menuitem', { name: 'Share' });
    await act(() => share.focus());
    await act(() => userEvent.keyboard('{ArrowRight}'));
    await screen.findByRole('menu', { name: 'Share' });

    await pressInFrame();

    await waitFor(() => {
      expect(screen.queryByRole('menu', { name: 'Share' })).toBeNull();
      expect(screen.queryByRole('menu', { name: 'Actions' })).toBeNull();
    });
  });

  it('closes a Select list, and leaves focus in the frame', async () => {
    renderWithRoot(
      <>
        <Frame />
        <Select label="Status">
          <Select.Item key="open">Open</Select.Item>
          <Select.Item key="done">Done</Select.Item>
        </Select>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: /status/i }));
    await screen.findByRole('listbox');

    await pressInFrame();

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await settle();
    expect(document.activeElement).toBe(screen.getByTitle('App'));
  });

  it('closes a popover dialog, and leaves focus in the frame', async () => {
    renderWithRoot(
      <>
        <Frame />
        <DialogTrigger type="popover">
          <Button>Details</Button>
          <Dialog aria-label="Details">Details</Dialog>
        </DialogTrigger>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    await screen.findByRole('dialog', { name: 'Details' });

    await pressInFrame();

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await settle();
    expect(document.activeElement).toBe(screen.getByTitle('App'));
  });

  it('closes a panel, and leaves focus in the frame', async () => {
    renderWithRoot(
      <>
        {/* Clear of the panel, which opens at the start edge. */}
        <div style={{ paddingLeft: 200 }}>
          <Frame />
        </div>
        <DialogTrigger type="panel">
          <Button>Filters</Button>
          <Dialog aria-label="Filters" styles={{ width: '120px' }}>
            Filters
          </Dialog>
        </DialogTrigger>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
    await screen.findByRole('dialog', { name: 'Filters' });

    await pressInFrame();

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await settle();
    expect(document.activeElement).toBe(screen.getByTitle('App'));
  });
});

describe('a press inside an iframe leaves an overlay open', () => {
  it('when the overlay closes on no outside press', async () => {
    renderWithRoot(
      <>
        <Frame />
        <DialogTrigger type="popover" isDismissable={false}>
          <Button>Details</Button>
          <Dialog aria-label="Details">Details</Dialog>
        </DialogTrigger>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    await screen.findByRole('dialog', { name: 'Details' });

    await pressInFrame();
    await settle();

    expect(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();
  });

  it('when the frame sits in a `data-popover-keep` area', async () => {
    renderWithRoot(
      <>
        <div data-popover-keep="">
          <Frame />
        </div>
        <ActionsMenu />
      </>,
    );
    await openActionsMenu();

    await pressInFrame();
    await settle();

    expect(screen.getByRole('menu', { name: 'Actions' })).toBeVisible();
  });

  it('when the frame is inside the overlay', async () => {
    renderWithRoot(
      <DialogTrigger type="popover">
        <Button>Preview</Button>
        <Dialog aria-label="Preview">
          <Frame title="Embed" />
        </Dialog>
      </DialogTrigger>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }));
    await screen.findByRole('dialog', { name: 'Preview' });

    await pressInFrame('Embed');
    await settle();

    expect(screen.getByRole('dialog', { name: 'Preview' })).toBeVisible();
  });

  it('when the frame is inside a popover opened from the overlay', async () => {
    renderWithRoot(
      <DialogTrigger type="popover">
        <Button>Settings</Button>
        <Dialog aria-label="Settings">
          <DialogTrigger type="popover">
            <Button>Preview</Button>
            <Dialog aria-label="Preview">
              <Frame title="Embed" />
            </Dialog>
          </DialogTrigger>
        </Dialog>
      </DialogTrigger>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await screen.findByRole('dialog', { name: 'Settings' });
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }));
    await screen.findByRole('dialog', { name: 'Preview' });

    await pressInFrame('Embed');
    await settle();

    expect(screen.getByRole('dialog', { name: 'Preview' })).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  });
});
