/**
 * Needs a browser for a press inside an `<iframe>`: only a real press lands in
 * the frame's own document and moves focus into it, which jsdom can't do.
 */
import { CalendarDate } from '@internationalized/date';
import { userEvent } from 'vitest/browser';

import { act, renderWithRoot, screen, waitFor, within } from '../test';

import { Button } from './Button/Button';
import { DateRangePicker } from './DatePicker/DateRangePicker';
import { Dialog } from './Dialog/Dialog';
import { DialogTrigger } from './Dialog/DialogTrigger';
import { Menu } from './Menu/Menu';
import { MenuTrigger } from './Menu/MenuTrigger';
import { EXIT_DURATION } from './Modal/Overlay';
import { Select } from './Select/Select';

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

/** Presses the frame, and checks the press reached it rather than an overlay. */
async function pressInFrame(title = 'App') {
  const frame = screen.getByTitle(title);

  await userEvent.click(frame);
  await waitFor(() => expect(document.activeElement).toBe(frame));
}

/**
 * Time for a close, or a focus hand-back, that the press would cause. Longer
 * than the exit animation, so an overlay that closed has unmounted.
 */
const settle = () =>
  new Promise((resolve) => setTimeout(resolve, EXIT_DURATION + 150));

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
          <Dialog aria-label="Filters" styles={{ width: '15x' }}>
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

  // No press reaches a frame behind a modal, but an embed can still reload and
  // focus itself.
  it('when a frame behind a modal takes focus by script, for the panel it was opened from', async () => {
    renderWithRoot(
      <>
        <Frame />
        <DialogTrigger type="panel">
          <Button>Settings</Button>
          <Dialog aria-label="Settings" styles={{ width: '15x' }}>
            <DialogTrigger type="modal" isDismissable>
              <Button>Confirm</Button>
              <Dialog aria-label="Confirm">Confirm</Dialog>
            </DialogTrigger>
          </Dialog>
        </DialogTrigger>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await screen.findByRole('dialog', { name: 'Settings' });
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByRole('dialog', { name: 'Confirm' });

    await act(() => screen.getByTitle('App').focus());
    await settle();

    expect(screen.getByRole('dialog', { name: 'Confirm' })).toBeVisible();
    // The modal hides the page from assistive tech, the panel included.
    expect(
      screen.getByRole('dialog', { name: 'Settings', hidden: true }),
    ).toBeVisible();
  });

  it('when the frame is inside a tray opened from the overlay', async () => {
    renderWithRoot(
      <DialogTrigger type="panel">
        <Button>Settings</Button>
        <Dialog aria-label="Settings">
          <DialogTrigger type="tray">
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
    // The tray hides the page from assistive tech, the panel included.
    expect(
      screen.getByRole('dialog', { name: 'Settings', hidden: true }),
    ).toBeVisible();
  });

  // The child joins the stack even when an outside press never closes it.
  it.each([
    ['closes', true],
    ['never closes', false],
  ])(
    'when the frame is inside a popover opened from the overlay that %s on an outside press',
    async (_, isDismissable) => {
      renderWithRoot(
        <DialogTrigger type="popover">
          <Button>Settings</Button>
          <Dialog aria-label="Settings">
            <DialogTrigger type="popover" isDismissable={isDismissable}>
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
    },
  );
});

describe('Tab into an iframe', () => {
  /**
   * A panel doesn't trap focus: Tab past its last control moves on to what
   * follows its trigger. Tab moves focus without a press, so a frame there
   * leaves the panel open, as a button there does.
   */
  it('leaves an open overlay open', async () => {
    renderWithRoot(
      <>
        <DialogTrigger type="panel">
          <Button>Filters</Button>
          <Dialog aria-label="Filters" styles={{ width: '15x' }}>
            <Button>Apply</Button>
          </Dialog>
        </DialogTrigger>
        <div style={{ paddingLeft: 200 }}>
          <Frame />
        </div>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
    await screen.findByRole('dialog', { name: 'Filters' });
    await act(() => screen.getByRole('button', { name: 'Apply' }).focus());

    await userEvent.keyboard('{Tab}');
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTitle('App')),
    );
    await settle();

    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  });

  /**
   * This calendar keeps focus in its field and closes when Tab leaves the field,
   * but the field reads focus moving into a frame as focus going nowhere.
   */
  it('closes an overlay that closes when focus leaves it, as Tab to a button does', async () => {
    renderWithRoot(
      <>
        <DateRangePicker
          hideTrigger
          aria-label="Range"
          qa="Range"
          defaultValue={{
            start: new CalendarDate(2025, 6, 10),
            end: new CalendarDate(2025, 6, 20),
          }}
        />
        <Frame />
      </>,
    );
    const segments = within(screen.getByTestId('Range')).getAllByRole(
      'spinbutton',
    );
    const calendar = () =>
      document.querySelector('[data-qa="CalendarPopover"]');

    await userEvent.click(segments[segments.length - 1]);
    await waitFor(() => expect(calendar()).not.toBeNull());

    await userEvent.keyboard('{Tab}');
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTitle('App')),
    );

    await waitFor(() => expect(calendar()).toBeNull());
  });
});
