import { cdp, page, userEvent } from 'vitest/browser';

import { renderWithRoot, screen, waitFor, within } from '../test';
import { OverlayCase, overlayCases } from '../test/overlays';
import { centerOf, nativePosition } from '../test/touch';

import { Button } from './Button/Button';
import { Menu } from './Menu/Menu';
import { useContextMenu } from './Menu/use-context-menu';

/**
 * What every overlay promises, checked in each one of `overlayCases`, on a
 * phone's screen.
 *
 * In a browser, because the steps are real keys, presses and wheel turns:
 * jsdom moves no focus into an iframe and lays nothing out.
 */

const PHONE = { width: 390, height: 844 };

function ContextTarget() {
  const { targetRef, rendered } = useContextMenu<HTMLDivElement>(() => (
    <Menu aria-label="Target actions">
      <Menu.Item key="edit">Edit</Menu.Item>
    </Menu>
  ));

  return (
    <div ref={targetRef}>
      Context target
      {rendered}
    </div>
  );
}

const PRESS_TARGETS = {
  'plain text': () => screen.getByText('Plain text'),
  'a Button': () => screen.getByText('Outside'),
  'the target of another context menu': () =>
    screen.getByText('Context target'),
  'an iframe': () => screen.getByTitle('Frame'),
};

/** Below everything a press outside lands on, so an open popover covers none. */
function renderOverlay({ render }: OverlayCase, rowCount = 3) {
  const rows = Array.from({ length: rowCount }, (_, i) => `Row ${i + 1}`);

  renderWithRoot(
    <div style={{ padding: 16 }}>
      <p>Plain text</p>
      <Button>Outside</Button>
      <ContextTarget />
      <iframe
        title="Frame"
        // Its document isn't the page's, as an embed's isn't.
        sandbox="allow-scripts"
        srcDoc="Frame"
        style={{ display: 'block', height: 40 }}
      />
      {render(rows)}
      <Button>After</Button>
    </div>,
  );
}

/**
 * The open overlay, found by its name. A dialog holds all of it. Around a menu
 * or a list there can be more, such as a search field, so take its popover.
 */
function getOverlay({ role, label }: OverlayCase) {
  const element = screen.getByRole(role, { name: label });

  if (role === 'dialog') return element;

  return element.closest<HTMLElement>(
    '[data-overlay-layer], [data-placement]',
  )!;
}

async function expectOpenWithFocus(overlay: OverlayCase) {
  await waitFor(() => {
    const element = getOverlay(overlay);

    if (overlay.keepsFocus) {
      expect(overlay.trigger()).toHaveFocus();
      expect(overlay.trigger()).toHaveAttribute('aria-expanded', 'true');
    } else {
      expect(element).toContainElement(document.activeElement as HTMLElement);
    }
  });
}

/** Out of the page: its exit has ended too. */
async function expectClosed({ role, label }: OverlayCase) {
  await waitFor(() =>
    expect(screen.queryByRole(role, { name: label, hidden: true })).toBeNull(),
  );
}

/** Closed, with the menu it was opened from. */
async function expectAllClosed(overlay: OverlayCase) {
  await expectClosed(overlay);
  await waitFor(() =>
    expect(document.querySelector('[data-overlay-layer]')).toBeNull(),
  );
}

async function openFromKeyboard(overlay: OverlayCase) {
  await overlay.showTrigger?.();
  overlay.trigger().focus();
  await userEvent.keyboard(overlay.openKeys);
  await expectOpenWithFocus(overlay);
}

/** What has focus, as the user knows it: a remounted element is the same. */
function describeFocus() {
  const { tagName, ariaLabel, textContent } = document.activeElement!;

  return [tagName, ariaLabel, textContent].join(' ');
}

function elementAt(x: number, y: number) {
  return document.elementFromPoint(x, y) as HTMLElement | null;
}

function setReducedMotion(value: 'reduce' | '') {
  return cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value }],
  });
}

beforeAll(() => page.viewport(PHONE.width, PHONE.height));
// Other specs in this project assume the default 414x896.
afterAll(() => page.viewport(414, 896));

// Away from the overlays: an item that opens under the pointer is hovered.
beforeEach(() =>
  cdp().send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    ...nativePosition(1, 1),
  }),
);

describe.each(overlayCases)('$name', (overlay) => {
  it('takes focus when it opens, also while it still closes, and Escape gives it back', async () => {
    renderOverlay(overlay);
    await openFromKeyboard(overlay);

    const firstFocus = describeFocus();
    let wasClosing = false;

    // A slow machine can miss the third of a second an exit takes: go again.
    for (let tries = 0; tries < 5 && !wasClosing; tries++) {
      const element = getOverlay(overlay);

      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(overlay.trigger()).toHaveFocus());

      window.addEventListener(
        'keydown',
        () => {
          wasClosing = element.isConnected;
        },
        { capture: true, once: true },
      );
      await userEvent.keyboard(overlay.openKeys);
      await expectOpenWithFocus(overlay);
      await waitFor(() => expect(describeFocus()).toBe(firstFocus));

      if (overlay.hasNoExit) break;
    }

    expect(wasClosing).toBe(!overlay.hasNoExit);

    await userEvent.keyboard('{Escape}');
    await expectClosed(overlay);
    // React Aria can give focus back a frame after the overlay is gone.
    await waitFor(() => expect(overlay.trigger()).toHaveFocus());
  });

  // Nothing below is about the exit, and without motion it takes no time.
  describe('with reduced motion', () => {
    beforeAll(() => setReducedMotion('reduce'));
    afterAll(() => setReducedMotion(''));

    it('closes on Tab and moves on, or keeps Tab inside', async ({ skip }) => {
      if (typeof overlay.tab === 'object') skip(overlay.tab.skip);

      renderOverlay(overlay);
      await openFromKeyboard(overlay);
      await userEvent.keyboard('{Tab}');

      if (overlay.tab === 'closes') {
        await expectAllClosed(overlay);
        await waitFor(() =>
          expect(screen.getByRole('button', { name: 'After' })).toHaveFocus(),
        );

        return;
      }

      const first = document.activeElement;

      // Once around.
      do {
        expect(getOverlay(overlay)).toContainElement(
          document.activeElement as HTMLElement,
        );
        await userEvent.keyboard('{Tab}');
      } while (document.activeElement !== first);
    });

    it.for(Object.entries(PRESS_TARGETS))(
      'closes on a press outside, on %s',
      async ([name, getTarget], { skip }) => {
        if (overlay.hasBackdrop && name !== 'plain text') {
          skip('the backdrop covers it, as it does the plain text');
        }

        renderOverlay(overlay);
        await openFromKeyboard(overlay);

        const target = getTarget();

        if (overlay.hasBackdrop) {
          const { x, y } = centerOf(target);

          // It covers the page a frame or two after focus moves in.
          await waitFor(() => expect(elementAt(x, y)).not.toBe(target));
        }

        // `force` presses what is there, where a click waits for the target.
        await userEvent.click(target, { force: overlay.hasBackdrop });
        await expectAllClosed(overlay);

        if (name === 'an iframe') {
          // Past the frame in which React Aria could take focus back.
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
          expect(target).toHaveFocus();
        }
      },
    );

    it('fits the screen, and scrolls to its last row', async () => {
      renderOverlay(overlay, 60);
      await openFromKeyboard(overlay);

      await waitFor(() => {
        const element = getOverlay(overlay);
        const box = element.getBoundingClientRect();

        expect(element).toBeVisible();
        expect(document.getAnimations()).toHaveLength(0);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(PHONE.width);
        expect(box.bottom).toBeLessThanOrEqual(PHONE.height);
      });

      if (overlay.hasNoRows) return;

      await waitFor(async () => {
        const element = getOverlay(overlay);

        await userEvent.wheel(element, { delta: { y: 5000 } });

        const row = within(element).getByText('Row 60');
        const { left, top, bottom } = row.getBoundingClientRect();

        // What the user sees there is the row, not what clips or covers it.
        expect(row).toContainElement(elementAt(left + 2, top + 2));
        expect(row).toContainElement(elementAt(left + 2, bottom - 2));
      });
    });
  });
});
