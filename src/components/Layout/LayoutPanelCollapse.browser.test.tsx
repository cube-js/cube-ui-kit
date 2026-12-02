import { useState } from 'react';
import { cdp, page, userEvent } from 'vitest/browser';

import { act, renderWithRoot, screen, waitFor } from '../../test';
import {
  centerOf,
  nativePosition,
  touchHold,
  useTouchEmulation,
} from '../../test/touch';

import { Layout } from './index';

import type {} from '@vitest/browser-playwright';

const DEFAULT_SIZE = 200;
const MIN_SIZE = 120;

function CollapsibleLayout({
  isCollapsible = true,
  hasTransition = false,
  keepsOpen = false,
  defaultSize = DEFAULT_SIZE,
  minSize = MIN_SIZE,
  onOpenChange,
  onSizeChange,
  sizeStorageKey,
}: {
  isCollapsible?: boolean;
  hasTransition?: boolean;
  /** `null` renders the panel with no `defaultSize`. */
  defaultSize?: number | null;
  sizeStorageKey?: string;
  minSize?: number;
  /** A consumer that refuses to close the panel. */
  keepsOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  onSizeChange?: (size: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open panel</button>
      <div style={{ width: 600, height: 300, margin: 40, display: 'grid' }}>
        <Layout qa="layout" hasTransition={hasTransition}>
          <Layout.Panel
            isResizable
            isCollapsible={isCollapsible}
            qa="panel"
            side="left"
            defaultSize={defaultSize ?? undefined}
            sizeStorageKey={sizeStorageKey}
            minSize={minSize}
            isOpen={isOpen}
            onSizeChange={onSizeChange}
            onOpenChange={(nextIsOpen) => {
              onOpenChange?.(nextIsOpen);
              if (!keepsOpen) setIsOpen(nextIsOpen);
            }}
          >
            Panel
          </Layout.Panel>
          <Layout.Content>Main</Layout.Content>
        </Layout>
      </div>
    </>
  );
}

// Real input: the browser itself turns presses into clicks and double clicks.
async function mouse(
  type: 'mouseMoved' | 'mousePressed' | 'mouseReleased',
  x: number,
  y: number,
  { isDown = false, clickCount = 1 } = {},
) {
  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', {
      type,
      button: type === 'mouseMoved' && !isDown ? 'none' : 'left',
      buttons: type === 'mousePressed' || isDown ? 1 : 0,
      clickCount,
      ...nativePosition(x, y),
    });
  });
}

function handlePoint() {
  return centerOf(screen.getByRole('separator'));
}

function restPoint() {
  const { x, y } = centerOf(screen.getByText('Main'));

  return nativePosition(x, y);
}

function layoutLeft() {
  return screen.getByTestId('layout').getBoundingClientRect().left;
}

function panelWidth() {
  return screen.getByTestId('panel').offsetWidth;
}

async function pressHandle({ clickCount = 1 } = {}) {
  const { x, y } = handlePoint();

  await mouse('mouseMoved', x, y);
  await mouse('mousePressed', x, y, { clickCount });

  return { x, y };
}

async function clickHandle({ clickCount = 1 } = {}) {
  const { x, y } = await pressHandle({ clickCount });

  await mouse('mouseReleased', x, y, { clickCount });
}

/** Moves a pressed pointer to `toX` in steps, as a hand would. */
async function dragTo(from: { x: number; y: number }, toX: number) {
  const steps = 10;

  for (let step = 1; step <= steps; step++) {
    await mouse(
      'mouseMoved',
      from.x + ((toX - from.x) * step) / steps,
      from.y,
      {
        isDown: true,
      },
    );
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Layout.Panel isCollapsible', () => {
  it('collapses the panel on a click on its handle, keeping its size', async () => {
    const onOpenChange = vi.fn();
    const onSizeChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout
        onOpenChange={onOpenChange}
        onSizeChange={onSizeChange}
      />,
    );
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    await clickHandle();
    // It waits for a second click that would make it a double one.
    expect(screen.getByTestId('panel')).toBeInTheDocument();

    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onSizeChange).not.toHaveBeenCalled();

    await act(async () => {
      screen.getByRole('button', { name: 'Open panel' }).click();
    });
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));
  });

  it('resets the size on a double click instead of collapsing', async () => {
    const onOpenChange = vi.fn();
    const onSizeChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout
        onOpenChange={onOpenChange}
        onSizeChange={onSizeChange}
      />,
    );
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();
    await dragTo(start, start.x + 80);
    await mouse('mouseReleased', start.x + 80, start.y);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE + 80));
    onSizeChange.mockClear();

    await clickHandle({ clickCount: 1 });
    await clickHandle({ clickCount: 2 });

    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(DEFAULT_SIZE);

    await wait(500);
    expect(screen.getByTestId('panel')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('holds the panel at its minimum, then collapses it near the Layout edge', async () => {
    const onOpenChange = vi.fn();
    const onSizeChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout
        onOpenChange={onOpenChange}
        onSizeChange={onSizeChange}
      />,
    );
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();
    const edge = layoutLeft();

    // Past the minimum, but not yet near the edge: the panel holds.
    await dragTo(start, edge + 40);
    expect(panelWidth()).toBe(MIN_SIZE);
    // The minimum is no limit for a collapsible panel: both ways stay open.
    expect(getComputedStyle(screen.getByRole('separator')).cursor).toBe(
      'col-resize',
    );
    expect(onOpenChange).not.toHaveBeenCalled();

    await dragTo({ x: edge + 40, y: start.y }, edge + 10);
    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);

    // The rest of the press moves nothing; the release reports the drag to
    // the minimum, as any drag's end.
    await dragTo({ x: edge + 10, y: start.y }, start.x + 50);
    await mouse('mouseReleased', start.x + 50, start.y);
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(MIN_SIZE);
    expect(onOpenChange).toHaveBeenCalledTimes(1);

    // It opens again at its defaultSize, from its first frame, and says so.
    const widths: number[] = [];
    let isSampling = true;
    const sample = () => {
      const panel = screen.queryByTestId('panel');

      if (panel) widths.push(panel.offsetWidth);
      if (isSampling) requestAnimationFrame(sample);
    };

    requestAnimationFrame(sample);
    await act(async () => {
      screen.getByRole('button', { name: 'Open panel' }).click();
    });
    await wait(200);
    isSampling = false;

    expect(widths.length).toBeGreaterThan(0);
    expect(new Set(widths)).toEqual(new Set([DEFAULT_SIZE]));
    expect(onSizeChange).toHaveBeenLastCalledWith(DEFAULT_SIZE);
    expect(onSizeChange).toHaveBeenCalledTimes(2);
  });

  it('opens at its defaultSize when mounted again after a drag collapsed it', async () => {
    const key = 'layout-panel-collapse-spec';

    onTestFinished(() => localStorage.removeItem(key));

    const view = renderWithRoot(<CollapsibleLayout sizeStorageKey={key} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();

    await dragTo(start, layoutLeft() + 10);
    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    await mouse('mouseReleased', layoutLeft() + 10, start.y);

    // A route change while it is closed: the panel mounts again, open.
    view.unmount();
    renderWithRoot(<CollapsibleLayout sizeStorageKey={key} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));
  });

  it('leaves a panel its consumer keeps open at the size it was dragged to', async () => {
    const onOpenChange = vi.fn();
    const onSizeChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout
        keepsOpen
        onOpenChange={onOpenChange}
        onSizeChange={onSizeChange}
      />,
    );
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();

    await dragTo(start, layoutLeft() + 5);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(panelWidth()).toBe(MIN_SIZE);

    await mouse('mouseReleased', layoutLeft() + 5, start.y);
    await wait(200);
    expect(panelWidth()).toBe(MIN_SIZE);
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(MIN_SIZE);
  });

  it('slides the panel and the content beside it out from the minimum, even when the release lands with the collapsing move', async () => {
    renderWithRoot(<CollapsibleLayout hasTransition />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const layout = screen.getByTestId('layout');
    const inner = layout.querySelector(':scope > [data-element="Inner"]')!;
    const insets: number[] = [];
    const widths: number[] = [];
    let isSampling = true;
    const sample = () => {
      insets.push(
        inner.getBoundingClientRect().left -
          layout.getBoundingClientRect().left,
      );
      widths.push(
        screen.queryByTestId('panel')?.getBoundingClientRect().width ?? 0,
      );
      if (isSampling) requestAnimationFrame(sample);
    };

    const start = await pressHandle();
    const edge = layoutLeft();

    await dragTo(start, edge + 40);
    await waitFor(() => expect(panelWidth()).toBe(MIN_SIZE));

    requestAnimationFrame(sample);
    // The collapsing move and the release in one go: nothing renders between.
    await act(async () => {
      await Promise.all([
        cdp().send('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          button: 'left',
          buttons: 1,
          ...nativePosition(edge + 10, start.y),
        }),
        cdp().send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          button: 'left',
          buttons: 0,
          clickCount: 1,
          ...nativePosition(edge + 10, start.y),
        }),
      ]);
    });
    await wait(800);
    isSampling = false;

    // Never back toward the size before the drag.
    expect(Math.max(...insets)).toBeLessThanOrEqual(MIN_SIZE + 1);
    expect(Math.max(...widths)).toBeLessThanOrEqual(MIN_SIZE + 1);
    expect(insets.at(-1)).toBe(0);
  });

  it('collapses at the minimum when one move takes the pointer from above it to the edge, and opens there without a defaultSize', async () => {
    const onSizeChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout defaultSize={null} onSizeChange={onSizeChange} />,
    );
    // The panel's own fallback size.
    await waitFor(() => expect(panelWidth()).toBe(280));

    const start = await pressHandle();
    const edge = layoutLeft();

    // A small move first, so the press is a drag; then a fling to the edge.
    await mouse('mouseMoved', start.x - 10, start.y, { isDown: true });
    await mouse('mouseMoved', edge + 10, start.y, { isDown: true });
    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    await mouse('mouseReleased', edge + 10, start.y);
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(MIN_SIZE);

    await act(async () => {
      screen.getByRole('button', { name: 'Open panel' }).click();
    });
    await waitFor(() => expect(panelWidth()).toBe(MIN_SIZE));
  });

  it('shows a hint once the mouse rests on the handle, beside the pointer', async () => {
    // Room for the hint beside the pointer, so it does not flip.
    await page.viewport(1024, 768);
    renderWithRoot(<CollapsibleLayout />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const { x, y } = handlePoint();

    await mouse('mouseMoved', x, y);
    expect(screen.queryByRole('tooltip')).toBeNull();

    const hint = await screen.findByRole('tooltip', {}, { timeout: 1500 });
    expect(hint).toHaveTextContent(
      /Drag to resize\s*Click to collapse\s*Double-click to reset size/,
    );
    // It points at the pointer, not at the middle of the edge, from the side
    // away from the panel.
    const hintRect = hint.getBoundingClientRect();
    expect(hintRect.left).toBeGreaterThan(x - 1);
    expect(Math.abs(hintRect.y + hintRect.height / 2 - y)).toBeLessThan(2);

    // Gone when the pointer leaves.
    await mouse('mouseMoved', x + 100, y);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });

  it('hides the hint on a press, until the pointer leaves the handle', async () => {
    renderWithRoot(<CollapsibleLayout />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const { x, y } = handlePoint();

    await mouse('mouseMoved', x, y);
    await screen.findByRole('tooltip', {}, { timeout: 1500 });

    await mouse('mousePressed', x, y);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    // One fast move: the pointer leaves the handle before the handle follows.
    await mouse('mouseMoved', x + 40, y, { isDown: true });
    await mouse('mouseReleased', x + 40, y);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE + 40));

    // Back on the handle, which moved with it: no hint after the drag.
    await wait(1000);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('closes the hint with Escape, and lets the next Escape reach the page', async () => {
    renderWithRoot(<CollapsibleLayout />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const escapes = vi.fn();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') escapes();
    };

    window.addEventListener('keydown', onKeyDown);
    onTestFinished(() => window.removeEventListener('keydown', onKeyDown));

    const { x, y } = handlePoint();

    await mouse('mouseMoved', x, y);
    await screen.findByRole('tooltip', {}, { timeout: 1500 });

    // An open tooltip takes the first Escape, as every tooltip does.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());

    await userEvent.keyboard('{Escape}');
    expect(escapes).toHaveBeenCalledTimes(1);

    // Still resting on the handle: the hint stays closed.
    await wait(1000);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('ignores a click no pointer press made', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(<CollapsibleLayout onOpenChange={onOpenChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    // A real click first: a later click no press made must not act as one.
    await clickHandle();
    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    await act(async () => {
      screen.getByRole('button', { name: 'Open panel' }).click();
    });
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    // A screen reader's default action, or `click()`.
    await act(async () => {
      screen.getByRole('separator').click();
    });
    await wait(500);

    expect(screen.getByTestId('panel')).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('does not count a press that slides along the edge as a click', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(<CollapsibleLayout onOpenChange={onOpenChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const { x, y } = await pressHandle();

    for (let step = 1; step <= 5; step++) {
      await mouse('mouseMoved', x, y + step * 2, { isDown: true });
    }
    await mouse('mouseReleased', x, y + 10);
    await wait(500);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(panelWidth()).toBe(DEFAULT_SIZE);
  });

  it('opens a panel resting near the Layout edge by a drag away from it', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout
        defaultSize={16}
        minSize={0}
        onOpenChange={onOpenChange}
      />,
    );
    await waitFor(() => expect(panelWidth()).toBe(16));

    const start = await pressHandle();

    // A jitter toward the edge first: no drag yet, so no collapse.
    await mouse('mouseMoved', start.x - 2, start.y, { isDown: true });
    await dragTo({ x: start.x - 2, y: start.y }, start.x + 60);
    await mouse('mouseReleased', start.x + 60, start.y);

    expect(onOpenChange).not.toHaveBeenCalled();
    await waitFor(() => expect(panelWidth()).toBe(76));
  });

  it('keeps the edge of a panel without isCollapsible under the pointer past its minimum and back', async () => {
    const onSizeChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout isCollapsible={false} onSizeChange={onSizeChange} />,
    );
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();
    const edge = layoutLeft();

    await dragTo(start, edge + 20);
    expect(panelWidth()).toBe(MIN_SIZE);

    // Back, but still short of the minimum: the edge waits for the pointer.
    await dragTo({ x: edge + 20, y: start.y }, edge + 100);
    expect(panelWidth()).toBe(MIN_SIZE);

    await dragTo({ x: edge + 100, y: start.y }, start.x - 20);
    await mouse('mouseReleased', start.x - 20, start.y);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE - 20));
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(DEFAULT_SIZE - 20);
  });

  it('leaves a panel without isCollapsible open at its minimum', async () => {
    const onOpenChange = vi.fn();
    const onSizeChange = vi.fn();

    renderWithRoot(
      <CollapsibleLayout
        isCollapsible={false}
        onOpenChange={onOpenChange}
        onSizeChange={onSizeChange}
      />,
    );
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    await clickHandle();
    const start = await pressHandle();
    await dragTo(start, layoutLeft() + 5);
    // The one way left, at a limit that is one.
    expect(getComputedStyle(screen.getByRole('separator')).cursor).toBe(
      'e-resize',
    );
    await mouse('mouseReleased', layoutLeft() + 5, start.y);
    await wait(500);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(panelWidth()).toBe(MIN_SIZE);
    // Once: reported from a state updater, a release right after the last
    // move made React run it twice.
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(MIN_SIZE);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

// Last in the file: Chromium keeps `hover: none` once touch emulation is off.
describe('Layout.Panel isCollapsible under a finger', () => {
  useTouchEmulation();

  it('shows no hint under a finger, and a press that rests then lifts collapses the panel as a tap does', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(<CollapsibleLayout onOpenChange={onOpenChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const point = handlePoint();

    // A touch has no hover: a finger resting on the handle shows nothing.
    await touchHold(point, 800, () => {
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('collapses on a drag by a finger that is not the first one down', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(<CollapsibleLayout onOpenChange={onOpenChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    // A finger resting on the content, then one on the handle.
    const rest = { ...restPoint(), id: 0 };
    const handle = handlePoint();
    const edge = layoutLeft();
    const finger = (x: number) => ({ ...nativePosition(x, handle.y), id: 1 });
    const touch = (type: string, touchPoints: object[]) =>
      act(async () => {
        await cdp().send('Input.dispatchTouchEvent', { type, touchPoints });
      });

    await touch('touchStart', [rest]);
    await touch('touchStart', [rest, finger(handle.x)]);
    for (let step = 1; step <= 10; step++) {
      await touch('touchMove', [
        rest,
        finger(handle.x + ((edge + 10 - handle.x) * step) / 10),
      ]);
    }
    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    await touch('touchEnd', [rest]);
    await touch('touchEnd', []);

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('ignores a click no press made after a touch the browser cancelled', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(<CollapsibleLayout onOpenChange={onOpenChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const { x, y } = handlePoint();

    // A press that ends with no click leaves its record behind.
    await act(async () => {
      await cdp().send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [nativePosition(x, y)],
      });
      await cdp().send('Input.dispatchTouchEvent', {
        type: 'touchCancel',
        touchPoints: [],
      });
    });
    await act(async () => {
      screen.getByRole('separator').click();
    });
    await wait(500);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('panel')).toBeInTheDocument();
  });

  it('follows the first finger when a second one lands on the handle during a drag', async () => {
    renderWithRoot(<CollapsibleLayout isCollapsible={false} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = handlePoint();
    const edge = layoutLeft();
    const first = (x: number) => ({ ...nativePosition(x, start.y), id: 0 });
    const touch = (type: string, touchPoints: object[]) =>
      act(async () => {
        await cdp().send('Input.dispatchTouchEvent', { type, touchPoints });
      });

    await touch('touchStart', [first(start.x)]);
    for (let step = 1; step <= 10; step++) {
      await touch('touchMove', [
        first(start.x + ((edge + 20 - start.x) * step) / 10),
      ]);
    }
    expect(panelWidth()).toBe(MIN_SIZE);

    // A second finger on the handle, at its minimum, lower down.
    const second = {
      ...nativePosition(handlePoint().x, start.y + 40),
      id: 1,
    };

    await touch('touchStart', [first(edge + 20), second]);
    for (let step = 1; step <= 5; step++) {
      await touch('touchMove', [first(edge + 20 + step * 16), second]);
    }

    // The first finger is still short of the minimum: the edge waits for it.
    expect(panelWidth()).toBe(MIN_SIZE);

    await touch('touchEnd', [first(edge + 100)]);
    await touch('touchEnd', []);
  });
});
