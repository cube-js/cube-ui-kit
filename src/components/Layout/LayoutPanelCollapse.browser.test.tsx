import { useState } from 'react';
import { cdp, page } from 'vitest/browser';

import {
  act,
  userEvent as pointerUserEvent,
  renderWithRoot,
  screen,
  waitFor,
} from '../../test';

import { Layout } from './index';

import type {} from '@vitest/browser-playwright';

const DEFAULT_SIZE = 200;
const MIN_SIZE = 120;

function CollapsibleLayout({
  isCollapsible = true,
  keepsOpen = false,
  onOpenChange,
  onSizeChange,
}: {
  isCollapsible?: boolean;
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
        <Layout qa="layout">
          <Layout.Panel
            isResizable
            isCollapsible={isCollapsible}
            qa="panel"
            side="left"
            defaultSize={DEFAULT_SIZE}
            minSize={MIN_SIZE}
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

/** CDP coordinates include Vitest's iframe and its possible scale. */
function nativePosition(x: number, y: number) {
  const frame = window.frameElement as HTMLElement | null;
  const bounds = frame?.getBoundingClientRect();
  return {
    x:
      (bounds?.left ?? 0) +
      (x + (frame?.clientLeft ?? 0)) *
        (bounds && frame ? bounds.width / frame.offsetWidth : 1),
    y:
      (bounds?.top ?? 0) +
      (y + (frame?.clientTop ?? 0)) *
        (bounds && frame ? bounds.height / frame.offsetHeight : 1),
  };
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
  const rect = screen.getByRole('separator').getBoundingClientRect();

  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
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

    // The rest of the press moves nothing, and reports nothing.
    await dragTo({ x: edge + 10, y: start.y }, start.x + 50);
    await mouse('mouseReleased', start.x + 50, start.y);
    expect(onSizeChange).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledTimes(1);

    await act(async () => {
      screen.getByRole('button', { name: 'Open panel' }).click();
    });
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));
  });

  it('keeps the edge under the pointer when it comes back from past the minimum', async () => {
    const onSizeChange = vi.fn();

    renderWithRoot(<CollapsibleLayout onSizeChange={onSizeChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();
    const edge = layoutLeft();

    await dragTo(start, edge + 60);
    expect(panelWidth()).toBe(MIN_SIZE);

    // Still left of the minimum: the edge stays where it is.
    await dragTo({ x: edge + 60, y: start.y }, edge + 100);
    expect(panelWidth()).toBe(MIN_SIZE);

    await dragTo({ x: edge + 100, y: start.y }, start.x - 20);
    await mouse('mouseReleased', start.x - 20, start.y);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE - 20));
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(DEFAULT_SIZE - 20);
  });

  it('returns a panel its consumer keeps open to its size before the drag', async () => {
    const onOpenChange = vi.fn();

    renderWithRoot(<CollapsibleLayout keepsOpen onOpenChange={onOpenChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();

    await dragTo(start, layoutLeft() + 5);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    await mouse('mouseReleased', layoutLeft() + 5, start.y);
    expect(panelWidth()).toBe(DEFAULT_SIZE);
  });

  it('shows a hint while a press rests on the handle, and the release does not collapse', async () => {
    const onOpenChange = vi.fn();

    // Room for the hint beside the press, so it does not flip.
    await page.viewport(1024, 768);
    renderWithRoot(<CollapsibleLayout onOpenChange={onOpenChange} />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const { x, y } = await pressHandle();
    expect(screen.queryByRole('tooltip')).toBeNull();

    const hint = await screen.findByRole('tooltip', {}, { timeout: 1500 });
    expect(hint).toHaveTextContent(
      /Drag to resize\s*Click to collapse\s*Double-click to reset size/,
    );
    // It points at the press, not at the middle of the edge, from the side
    // away from the panel.
    const hintRect = hint.getBoundingClientRect();
    expect(hintRect.left).toBeGreaterThan(x - 1);
    expect(Math.abs(hintRect.y + hintRect.height / 2 - y)).toBeLessThan(2);

    await mouse('mouseReleased', x, y);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    await wait(500);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('panel')).toBeInTheDocument();
  });

  it('hides the hint once the held press starts to drag', async () => {
    renderWithRoot(<CollapsibleLayout />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const start = await pressHandle();
    await screen.findByRole('tooltip', {}, { timeout: 1500 });

    await dragTo(start, start.x + 30);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    expect(panelWidth()).toBe(DEFAULT_SIZE + 30);

    await mouse('mouseReleased', start.x + 30, start.y);
  });

  it('words the hint for touch', async () => {
    renderWithRoot(<CollapsibleLayout />);
    await waitFor(() => expect(panelWidth()).toBe(DEFAULT_SIZE));

    const separator = screen.getByRole('separator');
    const { x, y } = handlePoint();
    const pointer = pointerUserEvent.setup();

    await act(async () => {
      await pointer.pointer({
        keys: '[TouchA>]',
        target: separator,
        coords: { clientX: x, clientY: y, pageX: x, pageY: y },
      });
    });

    const hint = await screen.findByRole('tooltip', {}, { timeout: 1500 });
    expect(hint).toHaveTextContent(
      /Drag to resize\s*Tap to collapse\s*Double-tap to reset size/,
    );

    await act(async () => {
      await pointer.pointer({ keys: '[/TouchA]', target: separator });
    });
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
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
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(MIN_SIZE);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
