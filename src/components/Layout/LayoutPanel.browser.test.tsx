import {
  CSSProperties,
  Profiler,
  ReactNode,
  useState,
  useSyncExternalStore,
} from 'react';
import { cdp, page, userEvent } from 'vitest/browser';

import {
  act,
  userEvent as pointerUserEvent,
  renderWithRoot,
  screen,
  waitFor,
} from '../../test';

import { Side } from './LayoutContext';
import { CubeLayoutPanelProps, LayoutPanelMode } from './LayoutPanel';

import { Layout } from './index';

import type {} from '@vitest/browser-playwright';

function ToggleLayout({
  side,
  initiallyOpen = false,
  openOverride,
  hasTransition = true,
  mode,
  transition,
  onSizeChange,
  layoutPointerEvents,
  ancestorPointerEvents,
  panelPointerEvents,
  layoutStyle,
  layoutClipMargin,
}: {
  side: Side;
  initiallyOpen?: boolean;
  openOverride?: boolean;
  hasTransition?: boolean;
  mode?: LayoutPanelMode;
  transition?: string;
  onSizeChange?: (size: number) => void;
  layoutPointerEvents?: 'none' | 'auto';
  ancestorPointerEvents?: 'none' | 'auto';
  panelPointerEvents?: 'none' | 'auto';
  layoutStyle?: CSSProperties;
  layoutClipMargin?: string;
}) {
  const [isOpen, setIsOpen] = useState(initiallyOpen);

  return (
    <>
      <button onClick={() => setIsOpen(!isOpen)}>Toggle panel</button>
      <div
        style={{
          width: 400,
          height: 240,
          margin: 80,
          display: 'grid',
          pointerEvents: ancestorPointerEvents,
        }}
      >
        <Layout
          qa="bounded-layout"
          hasTransition={hasTransition}
          minContentSize={100}
          style={layoutStyle}
          styles={{
            $transition: '1s',
            pointerEvents: layoutPointerEvents,
            overflowClipMargin: layoutClipMargin,
          }}
        >
          <button>Main content</button>
          <button
            data-qa="content-overflow"
            style={{
              position: 'absolute',
              // Keep the marker outside on an axis the content inset cannot move.
              ...(side === 'top'
                ? { top: 130, right: '100%' }
                : { top: -30, left: 130 }),
            }}
          >
            Content overflow
          </button>
          <Layout.Panel
            side={side}
            qa="sliding-panel"
            isOpen={openOverride ?? isOpen}
            onOpenChange={setIsOpen}
            mode={mode}
            minSize={50}
            defaultSize={100}
            isResizable
            onSizeChange={onSizeChange}
            styles={{
              overflow: 'visible',
              transition,
              pointerEvents: panelPointerEvents,
            }}
          >
            <button>Panel content</button>
            <button data-qa="panel-overflow" style={overflowPosition(side)}>
              Panel overflow
            </button>
          </Layout.Panel>
        </Layout>
      </div>
    </>
  );
}

function overflowPosition(side: Side): CSSProperties {
  const horizontal = side === 'left' || side === 'right';
  return {
    position: 'absolute',
    width: 24,
    height: 24,
    [side]: -24,
    ...(horizontal ? { top: '50%' } : { left: '50%' }),
  };
}

function hit(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return element.contains(
    document.elementFromPoint(
      rect.x + rect.width / 2,
      rect.y + rect.height / 2,
    ),
  );
}

async function expectIdleOverflow() {
  await waitFor(() =>
    expect(hit(screen.getByTestId('panel-overflow'))).toBe(true),
  );
}

async function freezeSlide() {
  const panel = await screen.findByTestId('sliding-panel');
  await waitFor(() => {
    expect(
      panel
        .getAnimations()
        .some((animation) => Number(animation.currentTime) > 0),
    ).toBe(true);
  });
  const elements = [panel, screen.getByTestId('PanelResizeHandler')];
  const animations = elements.flatMap((element) => element.getAnimations());
  animations.forEach((animation) => {
    animation.pause();
    animation.currentTime = Number(animation.effect!.getTiming().duration) / 2;
  });
  return { panel, animations };
}

async function expectSynchronizedSlide(side: Side) {
  const panel = await screen.findByTestId('sliding-panel');
  await waitFor(() => {
    expect(
      panel
        .getAnimations()
        .some(
          (animation) =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === 'transform' &&
            animation.startTime !== null,
        ),
    ).toBe(true);
  });
  const inner = screen
    .getByTestId('bounded-layout')
    .querySelector<HTMLElement>('[data-element="Inner"]')!;
  const handler = screen.getByTestId('PanelResizeHandler');
  const transition = (element: HTMLElement, property: string) =>
    element
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === property,
      )!;
  const panelStart = transition(panel, 'transform').startTime as number;
  expect(
    Math.abs((transition(inner, side).startTime as number) - panelStart),
  ).toBeLessThan(1);
  expect(
    Math.abs(
      (transition(handler, 'transform').startTime as number) - panelStart,
    ),
  ).toBeLessThan(1);
  return [panel, handler, inner].flatMap((element) => element.getAnimations());
}

function outsidePoint(side: Side, layout: DOMRect) {
  switch (side) {
    case 'left':
      return [layout.left - 2, layout.top + layout.height / 2];
    case 'right':
      return [layout.right + 2, layout.top + layout.height / 2];
    case 'top':
      return [layout.left + layout.width / 2, layout.top - 2];
    case 'bottom':
      return [layout.left + layout.width / 2, layout.bottom + 2];
  }
}

const DIALOG_SIZE_KEY = 'layout-panel-dialog-size';

const MOBILE_PANEL_QUERY = '(max-width: 919px)';

function subscribePanelViewport(listener: () => void) {
  const media = window.matchMedia(MOBILE_PANEL_QUERY);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

function getResponsivePanelMode(): LayoutPanelMode {
  return window.matchMedia(MOBILE_PANEL_QUERY).matches ? 'dialog' : 'default';
}

function ResponsivePanelLayout({
  onSizeChange,
}: {
  onSizeChange: (size: number) => void;
}) {
  const mode = useSyncExternalStore(
    subscribePanelViewport,
    getResponsivePanelMode,
  );

  return (
    <div style={{ width: '100vw', height: 640, display: 'grid' }}>
      <Layout qa="responsive-layout">
        <button>Page action</button>
        <Layout.Panel
          qa="responsive-panel"
          side="right"
          mode={mode}
          defaultSize={400}
          minSize={300}
          maxSize={800}
          isResizable
          sizeStorageKey={DIALOG_SIZE_KEY}
          onSizeChange={onSizeChange}
        >
          <button>Panel action</button>
        </Layout.Panel>
      </Layout>
    </div>
  );
}

function SizedPanelLayout({
  width,
  height = 640,
  mode = 'default',
  isDialogOpen = false,
  size,
  maxSize = 800,
  onSizeChange,
  layoutStyle,
}: {
  width: number;
  height?: number;
  mode?: LayoutPanelMode;
  isDialogOpen?: boolean;
  size?: number;
  maxSize?: number | string;
  layoutStyle?: CSSProperties;
  onSizeChange: (size: number) => void;
}) {
  return (
    <div style={{ width, height, display: 'grid' }}>
      <Layout qa="sized-layout" style={layoutStyle}>
        <button>Page action</button>
        <Layout.Panel
          qa="sized-panel"
          aria-label="Sized panel"
          side="right"
          mode={mode}
          size={size}
          defaultSize={400}
          minSize={300}
          maxSize={maxSize}
          isResizable
          sizeStorageKey={DIALOG_SIZE_KEY}
          onSizeChange={onSizeChange}
          isDialogOpen={isDialogOpen}
          dialogProps={{ type: 'fullscreenTakeover' }}
        >
          <button>Panel action</button>
        </Layout.Panel>
      </Layout>
    </div>
  );
}

async function settleLayout(width: number) {
  await waitFor(() =>
    expect(screen.getByTestId('sized-layout').offsetWidth).toBe(width),
  );
  // Let the real ResizeObserver and the effects responding to it settle.
  await act(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
}

// Stored sizing depends on actual host measurements, which jsdom cannot supply.
describe('Layout.Panel dialog size preservation', () => {
  beforeEach(() => localStorage.removeItem(DIALOG_SIZE_KEY));
  afterEach(() => localStorage.removeItem(DIALOG_SIZE_KEY));

  it.each([
    [null, false],
    [null, true],
    [400, false],
    [400, true],
    [560, false],
    [560, true],
  ] as const)(
    'preserves initial stored size %s through a mobile dialog with open=%s',
    async (storedSize, isDialogOpen) => {
      await page.viewport(1440, 900);
      if (storedSize !== null) {
        localStorage.setItem(DIALOG_SIZE_KEY, String(storedSize));
      }
      const onSizeChange = vi.fn();
      const view = renderWithRoot(
        <SizedPanelLayout
          width={390}
          mode="dialog"
          isDialogOpen={isDialogOpen}
          onSizeChange={onSizeChange}
        />,
      );
      await settleLayout(390);
      expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe(
        storedSize === null ? null : String(storedSize),
      );
      expect(onSizeChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('separator')).toBeNull();
      expect(
        screen
          .getByTestId('sized-layout')
          .style.getPropertyValue('--inset-right'),
      ).toBe('0px');

      for (const [width, height] of [
        [375, 450],
        [768, 640],
        [919, 640],
      ]) {
        view.rerender(
          <SizedPanelLayout
            width={width}
            height={height}
            mode="dialog"
            isDialogOpen={isDialogOpen}
            onSizeChange={onSizeChange}
          />,
        );
        await settleLayout(width);
      }

      view.rerender(
        <SizedPanelLayout width={1440} onSizeChange={onSizeChange} />,
      );
      await settleLayout(1440);
      expect(screen.getByTestId('sized-panel').offsetWidth).toBe(
        storedSize ?? 400,
      );
      expect(onSizeChange).not.toHaveBeenCalled();
      expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe(
        storedSize === null ? null : String(storedSize),
      );
    },
  );

  it('retains a resized width through simultaneous mode and host changes', async () => {
    await page.viewport(1440, 900);
    const onSizeChange = vi.fn();
    const view = renderWithRoot(
      <SizedPanelLayout width={920} onSizeChange={onSizeChange} />,
    );
    await settleLayout(920);
    const separator = screen.getByRole('separator');
    await act(async () => separator.focus());
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() =>
      expect(screen.getByTestId('sized-panel').offsetWidth).toBe(410),
    );
    expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('410');
    onSizeChange.mockClear();

    for (const [width, mode] of [
      [390, 'dialog'],
      [920, 'default'],
      [919, 'dialog'],
      [920, 'default'],
    ] as const) {
      view.rerender(
        <SizedPanelLayout
          width={width}
          mode={mode}
          onSizeChange={onSizeChange}
        />,
      );
      await settleLayout(width);
      expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('410');
      expect(onSizeChange).not.toHaveBeenCalled();
      if (mode === 'default') {
        expect(screen.getByTestId('sized-panel').offsetWidth).toBe(410);
      }
    }
  });

  it('preserves resized width when iframe measurement precedes responsive mode delivery', async () => {
    await page.viewport(1440, 900);
    localStorage.setItem(DIALOG_SIZE_KEY, '560');
    const onSizeChange = vi.fn();
    renderWithRoot(<ResponsivePanelLayout onSizeChange={onSizeChange} />);
    await waitFor(() =>
      expect(screen.getByTestId('responsive-panel').offsetWidth).toBe(560),
    );
    await act(async () => screen.getByRole('separator').focus());
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() =>
      expect(screen.getByTestId('responsive-panel').offsetWidth).toBe(570),
    );
    expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('570');
    onSizeChange.mockClear();

    for (let cycle = 0; cycle < 3; cycle += 1) {
      for (const width of [375, 390, 768, 919, 920, 390, 1440]) {
        await page.viewport(width, 745);
        await waitFor(() =>
          expect(screen.queryByRole('separator') !== null).toBe(width >= 920),
        );
        await act(async () => {
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        });
        expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('570');
        expect(onSizeChange).not.toHaveBeenCalled();
        if (width >= 920) {
          expect(screen.getByTestId('responsive-panel').offsetWidth).toBe(570);
        }
      }
    }
  });

  it.each(['callback replacement', 'unmount'] as const)(
    'retains pending clamp ownership through %s',
    async (change) => {
      await page.viewport(1440, 900);
      localStorage.setItem(DIALOG_SIZE_KEY, '560');
      const callbackA = vi.fn();
      const callbackB = vi.fn();
      const view = renderWithRoot(
        <SizedPanelLayout
          width={1440}
          maxSize="50%"
          onSizeChange={callbackA}
        />,
      );
      await settleLayout(1440);
      expect(screen.getByTestId('sized-panel').offsetWidth).toBe(560);

      const frames = new Map<number, FrameRequestCallback>();
      let frameId = 1000000;
      const requestFrame = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((callback) => {
          frameId += 1;
          frames.set(frameId, callback);
          return frameId;
        });
      const cancelFrame = vi
        .spyOn(window, 'cancelAnimationFrame')
        .mockImplementation((id) => frames.delete(id));

      try {
        view.rerender(
          <SizedPanelLayout
            width={700}
            maxSize="50%"
            onSizeChange={callbackA}
          />,
        );
        await waitFor(() => {
          const panel = screen.getByTestId('sized-panel');
          expect(panel.offsetWidth).toBe(350);
          expect(panel.style.getPropertyValue('--max-size')).toBe(
            'min(50%, 380px)',
          );
          expect(frames.size).toBeGreaterThan(0);
        });
        expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('560');
        expect(callbackA).not.toHaveBeenCalled();

        if (change === 'unmount') {
          view.unmount();
        } else {
          view.rerender(
            <SizedPanelLayout
              width={700}
              maxSize="50%"
              onSizeChange={callbackB}
            />,
          );
        }
        await act(async () => {
          const ready = [...frames.values()];
          frames.clear();
          ready.forEach((callback) => callback(performance.now()));
        });
        expect(callbackA).not.toHaveBeenCalled();
        if (change === 'unmount') {
          expect(callbackB).not.toHaveBeenCalled();
          expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('560');
        } else {
          expect(callbackB).toHaveBeenCalledExactlyOnceWith(350);
          expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('350');
        }
      } finally {
        view.unmount();
        requestFrame.mockRestore();
        cancelFrame.mockRestore();
      }
    },
  );

  it.each([
    [550, 800, 550],
    [900, 800, 800],
    [100, 800, 300],
    [550, '50%', 550],
  ] as const)(
    'applies controlled dialog size %s within maximum %s',
    async (size, maxSize, expected) => {
      await page.viewport(1440, 900);
      const onSizeChange = vi.fn();
      const view = renderWithRoot(
        <SizedPanelLayout
          width={390}
          mode="dialog"
          size={400}
          maxSize={maxSize}
          onSizeChange={onSizeChange}
        />,
      );
      await settleLayout(390);
      view.rerender(
        <SizedPanelLayout
          width={390}
          mode="dialog"
          size={size}
          maxSize={maxSize}
          onSizeChange={onSizeChange}
        />,
      );
      await settleLayout(390);
      view.rerender(
        <SizedPanelLayout
          width={1440}
          size={size}
          maxSize={maxSize}
          onSizeChange={onSizeChange}
        />,
      );
      await settleLayout(1440);
      expect(screen.getByTestId('sized-panel').offsetWidth).toBe(expected);
      expect(onSizeChange).not.toHaveBeenCalled();
      expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBeNull();
    },
  );

  it.each([true, false])(
    'preserves only resize gestures that start inline (started: %s)',
    async (startedInline) => {
      await page.viewport(1440, 900);
      const onSizeChange = vi.fn();
      const view = renderWithRoot(
        <SizedPanelLayout width={1440} onSizeChange={onSizeChange} />,
      );
      await settleLayout(1440);
      const separator = screen.getByRole('separator');
      const rect = separator.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      const pointer = pointerUserEvent.setup();
      await act(async () => {
        await pointer.pointer({
          keys: '[MouseLeft>]',
          target: separator,
          coords: { clientX: x, clientY: y, pageX: x, pageY: y },
        });
      });
      const expectedSize = startedInline ? 410 : 400;
      if (startedInline) {
        await act(async () => {
          await pointer.pointer({
            target: separator,
            coords: { clientX: x - 10, clientY: y, pageX: x - 10, pageY: y },
          });
        });
        await waitFor(() =>
          expect(screen.getByTestId('sized-panel').offsetWidth).toBe(410),
        );
      }
      view.rerender(
        <SizedPanelLayout
          width={390}
          mode="dialog"
          onSizeChange={onSizeChange}
        />,
      );
      await settleLayout(390);
      expect(screen.queryByRole('separator')).toBeNull();
      const hiddenPosition = {
        target: document.body,
        coords: { clientX: x - 50, clientY: y, pageX: x - 50, pageY: y },
      };
      await pointer.pointer(hiddenPosition);
      await pointer.pointer({ ...hiddenPosition, keys: '[/MouseLeft]' });
      view.rerender(
        <SizedPanelLayout width={1440} onSizeChange={onSizeChange} />,
      );
      await settleLayout(1440);
      expect(screen.getByTestId('sized-panel').offsetWidth).toBe(expectedSize);
      if (startedInline) {
        expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('410');
        expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(410);
      } else {
        expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBeNull();
        expect(onSizeChange).not.toHaveBeenCalled();
      }
    },
  );

  it('updates controlled size after a border-box-only host change', async () => {
    await page.viewport(1440, 900);
    const onSizeChange = vi.fn();
    const layoutStyle: CSSProperties = {
      width: 1000,
      height: 600,
      boxSizing: 'content-box',
    };
    const view = renderWithRoot(
      <SizedPanelLayout
        width={1440}
        size={400}
        layoutStyle={layoutStyle}
        onSizeChange={onSizeChange}
      />,
    );
    await settleLayout(1000);
    view.rerender(
      <SizedPanelLayout
        width={1440}
        size={550}
        layoutStyle={{
          ...layoutStyle,
          padding: 20,
          border: '2px solid transparent',
        }}
        onSizeChange={onSizeChange}
      />,
    );
    await settleLayout(1044);
    expect(screen.getByTestId('sized-panel').offsetWidth).toBe(550);
    expect(onSizeChange).not.toHaveBeenCalled();
    expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBeNull();
  });

  it('applies a new controlled size when returning from a narrow dialog host', async () => {
    await page.viewport(1440, 900);
    const onSizeChange = vi.fn();
    const view = renderWithRoot(
      <SizedPanelLayout
        width={390}
        mode="dialog"
        size={400}
        onSizeChange={onSizeChange}
      />,
    );
    await settleLayout(390);
    view.rerender(
      <SizedPanelLayout width={1440} size={550} onSizeChange={onSizeChange} />,
    );
    await settleLayout(1440);
    expect(screen.getByTestId('sized-panel').offsetWidth).toBe(550);
    expect(onSizeChange).not.toHaveBeenCalled();
    expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBeNull();
  });

  it('retains size with percentage bounds in dialog and clamps to real inline bounds on return', async () => {
    await page.viewport(1440, 900);
    localStorage.setItem(DIALOG_SIZE_KEY, '560');
    const onSizeChange = vi.fn();
    const view = renderWithRoot(
      <SizedPanelLayout
        width={390}
        mode="dialog"
        maxSize="50%"
        onSizeChange={onSizeChange}
      />,
    );
    await settleLayout(390);
    expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('560');
    expect(onSizeChange).not.toHaveBeenCalled();

    view.rerender(
      <SizedPanelLayout
        width={1440}
        maxSize="50%"
        onSizeChange={onSizeChange}
      />,
    );
    await settleLayout(1440);
    expect(screen.getByTestId('sized-panel').offsetWidth).toBe(560);
    view.rerender(
      <SizedPanelLayout
        width={700}
        maxSize="50%"
        onSizeChange={onSizeChange}
      />,
    );
    await settleLayout(700);
    expect(screen.getByTestId('sized-panel').offsetWidth).toBe(350);
    await waitFor(() =>
      expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('350'),
    );
    expect(onSizeChange).toHaveBeenLastCalledWith(350);
    view.rerender(
      <SizedPanelLayout width={1440} onSizeChange={onSizeChange} />,
    );
    await settleLayout(1440);
    expect(screen.getByTestId('sized-panel').offsetWidth).toBe(350);
    await userEvent.dblClick(screen.getByRole('separator'));
    await waitFor(() =>
      expect(screen.getByTestId('sized-panel').offsetWidth).toBe(400),
    );
    expect(localStorage.getItem(DIALOG_SIZE_KEY)).toBe('400');
    expect(onSizeChange).toHaveBeenLastCalledWith(400);
  });
});

const FIXED_SIZE_KEY = 'layout-panel-fixed-size';

function LayoutBox({
  width = 1000,
  height = 640,
  minContentSize,
  children,
}: {
  width?: number;
  height?: number;
  minContentSize?: number;
  children: ReactNode;
}) {
  return (
    <div data-qa="box" style={{ width, height, display: 'grid' }}>
      <Layout minContentSize={minContentSize}>
        <button>Page action</button>
        {children}
      </Layout>
    </div>
  );
}

function FixedPanel({
  side = 'left',
  ...props
}: Partial<CubeLayoutPanelProps>) {
  return (
    <Layout.Panel qa={`${side}-panel`} side={side} {...props}>
      <button>Panel action</button>
    </Layout.Panel>
  );
}

const panelWidth = (side: Side) =>
  screen.getByTestId(`${side}-panel`).offsetWidth;

const contentWidth = () =>
  screen
    .getByTestId('box')
    .querySelector<HTMLElement>('[data-element="Inner"]')!.offsetWidth;

/**
 * Real frames, past the one a clamp waits for. Returns what `read` gave on each
 * of the last ones, once: more than one value means the sizes keep changing.
 */
async function settleFrames<T>(read?: () => T, count = 6) {
  const values = new Set<string>();

  for (let frame = 0; frame < count + 6; frame += 1) {
    await new Promise(requestAnimationFrame);
    if (read && frame >= 6) values.add(JSON.stringify(read()));
  }

  return [...values].map((value) => JSON.parse(value) as T);
}

async function resizeBox(size: { width?: number; height?: number }) {
  const { style } = screen.getByTestId('box');

  if (size.width != null) style.width = `${size.width}px`;
  if (size.height != null) style.height = `${size.height}px`;
  await settleFrames();
}

// The room comes from a real ResizeObserver, which jsdom doesn't have.
describe('Layout.Panel fixed size', () => {
  beforeEach(async () => {
    localStorage.removeItem(FIXED_SIZE_KEY);
    await page.viewport(1440, 900);
  });
  afterEach(() => localStorage.removeItem(FIXED_SIZE_KEY));

  it('shrinks only while its Layout has no room, and reports nothing', async () => {
    const onSizeChange = vi.fn();
    renderWithRoot(
      <LayoutBox minContentSize={0}>
        <FixedPanel
          mode="sticky"
          size={420}
          minSize={0}
          maxSize="100%"
          sizeStorageKey={FIXED_SIZE_KEY}
          onSizeChange={onSizeChange}
        />
      </LayoutBox>,
    );
    await settleFrames();

    const widths = [panelWidth('left')];
    for (const width of [300, 1000, 60, 1000]) {
      await resizeBox({ width });
      widths.push(panelWidth('left'));
    }

    expect(widths).toEqual([420, 300, 420, 60, 420]);
    expect(onSizeChange).not.toHaveBeenCalled();
    expect(localStorage.getItem(FIXED_SIZE_KEY)).toBeNull();
  });

  it('opens at its full size after its Layout was narrow while it was closed', async () => {
    const renderBox = (isOpen: boolean) => (
      <LayoutBox minContentSize={0}>
        <FixedPanel size={420} minSize={0} maxSize="100%" isOpen={isOpen} />
      </LayoutBox>
    );
    const view = renderWithRoot(renderBox(false));
    await settleFrames();
    await resizeBox({ width: 300 });
    await resizeBox({ width: 1000 });

    for (const isOpen of [true, false, true]) {
      view.rerender(renderBox(isOpen));
      await settleFrames();
      expect(contentWidth()).toBe(isOpen ? 580 : 1000);
    }
    expect(panelWidth('left')).toBe(420);
  });

  it.each([
    ['defaultSize', { defaultSize: 420 }, 420],
    ['neither prop', {}, 280],
  ])('comes back to its size from %s', async (_, props, size) => {
    renderWithRoot(
      <LayoutBox>
        <FixedPanel {...props} />
      </LayoutBox>,
    );
    await settleFrames();
    expect(panelWidth('left')).toBe(size);

    await resizeBox({ width: 540 });
    expect([panelWidth('left'), contentWidth()]).toEqual([220, 320]);

    await resizeBox({ width: 1000 });
    expect([panelWidth('left'), contentWidth()]).toEqual([size, 1000 - size]);
  });

  it('comes back in height', async () => {
    renderWithRoot(
      <LayoutBox height={800}>
        <FixedPanel side="bottom" size={400} />
      </LayoutBox>,
    );
    await settleFrames();
    const heights = [screen.getByTestId('bottom-panel').offsetHeight];
    for (const height of [600, 800]) {
      await resizeBox({ height });
      heights.push(screen.getByTestId('bottom-panel').offsetHeight);
    }

    expect(heights).toEqual([400, 280, 400]);
  });

  it('comes back to a size that changed while its Layout was narrow', async () => {
    const renderBox = (size: number) => (
      <LayoutBox>
        <FixedPanel size={size} />
      </LayoutBox>
    );
    const view = renderWithRoot(renderBox(420));
    await resizeBox({ width: 600 });
    expect(panelWidth('left')).toBe(280);

    // Not through the box's `width` prop, which stays 1000 for React.
    view.rerender(renderBox(500));
    await settleFrames();
    expect(panelWidth('left')).toBe(280);

    await resizeBox({ width: 1000 });
    expect(panelWidth('left')).toBe(500);
  });

  it('keeps the width it was dragged to while it was resizable', async () => {
    const renderBox = (isResizable: boolean) => (
      <LayoutBox>
        <FixedPanel defaultSize={300} isResizable={isResizable} />
      </LayoutBox>
    );
    const view = renderWithRoot(renderBox(true));
    await settleFrames();
    await act(async () => screen.getByRole('separator').focus());
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await waitFor(() => expect(panelWidth('left')).toBe(350));

    view.rerender(renderBox(false));
    await resizeBox({ width: 600 });
    expect(panelWidth('left')).toBe(280);
    await resizeBox({ width: 1000 });
    expect(panelWidth('left')).toBe(350);
  });

  // Limits taken from the opposite panel's current width would flip between
  // two values here without end.
  it.each([
    ['equal sizes', 420, 420, [340, 340]],
    ['different sizes', 600, 200, [510, 170]],
  ] as const)(
    'shares the room between two panels of %s that do not fit',
    async (_, left, right, shared) => {
      const renderBox = (isRightOpen: boolean) => (
        <LayoutBox width={1300}>
          <FixedPanel size={left} minSize={0} />
          <FixedPanel
            side="right"
            size={right}
            minSize={0}
            isOpen={isRightOpen}
          />
        </LayoutBox>
      );
      const read = () => [
        panelWidth('left'),
        panelWidth('right'),
        contentWidth(),
      ];
      const view = renderWithRoot(renderBox(true));
      expect(await settleFrames(read)).toEqual([
        [left, right, 1300 - left - right],
      ]);

      // At once and step by step, to the same widths.
      await resizeBox({ width: 1000 });
      expect(await settleFrames(read, 40)).toEqual([[...shared, 320]]);
      await resizeBox({ width: 900 });
      await resizeBox({ width: 1100 });
      await resizeBox({ width: 1000 });
      expect(await settleFrames(read, 40)).toEqual([[...shared, 320]]);

      view.rerender(renderBox(false));
      expect(
        await settleFrames(() => [panelWidth('left'), contentWidth()]),
      ).toEqual([[left, 1000 - left]]);

      view.rerender(renderBox(true));
      await settleFrames();
      expect(read()).toEqual([...shared, 320]);
      await resizeBox({ width: 320 + left + right });
      expect(read()).toEqual([left, right, 320]);
    },
  );

  it('leaves the rest of the room to a resizable panel opposite it', async () => {
    const onSizeChange = vi.fn();
    renderWithRoot(
      <LayoutBox>
        <FixedPanel size={420} minSize={0} />
        <FixedPanel
          side="right"
          defaultSize={260}
          isResizable
          onSizeChange={onSizeChange}
        />
      </LayoutBox>,
    );
    const read = () => [
      panelWidth('left'),
      panelWidth('right'),
      contentWidth(),
    ];
    expect(await settleFrames(read)).toEqual([[420, 260, 320]]);

    // One drag to the minimum, then back past the maximum.
    const handle = screen.getByRole('separator');
    const rect = handle.getBoundingClientRect();
    const y = rect.y + rect.height / 2;
    const x = rect.x + rect.width / 2;
    const at = (clientX: number) => ({
      target: handle,
      coords: { clientX, clientY: y, pageX: clientX, pageY: y },
    });
    const pointer = pointerUserEvent.setup();
    await pointer.pointer({ keys: '[MouseLeft>]', ...at(x) });
    await pointer.pointer(at(x + 150));
    expect(await settleFrames(read)).toEqual([[420, 200, 380]]);
    await pointer.pointer(at(x - 150));
    expect(await settleFrames(read)).toEqual([[420, 260, 320]]);
    await pointer.pointer({ keys: '[/MouseLeft]', ...at(x - 150) });
    await settleFrames();
    expect(onSizeChange).toHaveBeenCalledExactlyOnceWith(260);

    // The resizable one gives way first, and keeps the size it was left at.
    await resizeBox({ width: 960 });
    expect(await settleFrames(read, 40)).toEqual([[420, 220, 320]]);
    await resizeBox({ width: 800 });
    expect(await settleFrames(read, 40)).toEqual([[280, 200, 320]]);
    await resizeBox({ width: 1000 });
    expect(await settleFrames(read, 40)).toEqual([[420, 200, 380]]);
  });

  // CSS holds a panel at a string `minSize`, so the content and the opposite
  // panel have to leave that much.
  it('leaves a resizable panel its minimum in any unit', async () => {
    renderWithRoot(
      <LayoutBox>
        <FixedPanel size={420} minSize={0} />
        <FixedPanel
          side="right"
          defaultSize={260}
          minSize="200px"
          isResizable
        />
      </LayoutBox>,
    );
    await settleFrames();
    await resizeBox({ width: 800 });

    expect(
      await settleFrames(() => [
        panelWidth('left'),
        panelWidth('right'),
        contentWidth(),
      ]),
    ).toEqual([[280, 200, 320]]);
  });

  // A Layout is measured on every step of a window resize or an animation
  // around it, so a step may render it once, with or without room.
  it.each([
    [
      'opposite panels',
      <>
        <FixedPanel size={420} />
        <FixedPanel side="right" size={420} />
      </>,
    ],
    [
      'a panel with a percentage maximum',
      <FixedPanel size={420} minSize={0} maxSize="30%" />,
    ],
    [
      'a sticky panel with a percentage maximum',
      <FixedPanel mode="sticky" size={420} minSize={0} maxSize="40%" />,
    ],
  ])(
    'renders once per step of a container resize with %s',
    async (_, panels) => {
      const onRender = vi.fn();
      renderWithRoot(
        <Profiler id="layout" onRender={onRender}>
          <LayoutBox width={1300}>{panels}</LayoutBox>
        </Profiler>,
      );
      await settleFrames();

      for (const width of [1200, 1000, 900, 1000, 1200]) {
        onRender.mockClear();
        await resizeBox({ width });
        expect(onRender).toHaveBeenCalledTimes(1);
      }
    },
  );
});

// jsdom cannot observe transformed painting or browser hit testing.
describe('Layout.Panel animation bounds', () => {
  // Native animation timelines expose a frame mismatch that jsdom cannot observe.
  it.each(['left', 'right', 'top', 'bottom'] as const)(
    'starts the %s panel, handler and content motion together on opening and closing',
    async (side) => {
      await page.viewport(800, 600);
      renderWithRoot(<ToggleLayout side={side} />);
      const toggle = screen.getByRole('button', { name: 'Toggle panel' });
      await userEvent.click(toggle);
      const entering = await expectSynchronizedSlide(side);
      await act(async () =>
        entering.forEach((animation) => animation.finish()),
      );
      await expectIdleOverflow();
      await userEvent.click(toggle);
      const exiting = await expectSynchronizedSlide(side);
      await act(async () => exiting.forEach((animation) => animation.finish()));
      await waitFor(() =>
        expect(screen.queryByTestId('sliding-panel')).toBeNull(),
      );
      expect(
        screen
          .getByTestId('bounded-layout')
          .style.getPropertyValue(`--inset-${side}`),
      ).toBe('0px');
    },
  );

  it.each(['disabled', 'dialog'] as const)(
    'initializes visual visibility when enabling an animated panel from %s mode',
    async (previousMode) => {
      await page.viewport(800, 600);
      const view = renderWithRoot(
        <ToggleLayout
          side="left"
          openOverride={false}
          hasTransition={previousMode !== 'disabled'}
          mode={previousMode === 'dialog' ? 'dialog' : 'default'}
        />,
      );
      view.rerender(<ToggleLayout side="left" openOverride />);
      await expectIdleOverflow();
      await waitFor(() =>
        expect(
          getComputedStyle(screen.getByTestId('sliding-panel'))
            .transitionProperty,
        ).toBe('transform'),
      );
      expect(
        screen
          .getByTestId('bounded-layout')
          .style.getPropertyValue('--inset-left'),
      ).toBe('100px');
      view.rerender(<ToggleLayout side="left" openOverride={false} />);
      const animations = await expectSynchronizedSlide('left');
      await act(async () =>
        animations.forEach((animation) => animation.finish()),
      );
      await waitFor(() =>
        expect(screen.queryByTestId('sliding-panel')).toBeNull(),
      );
      expect(
        screen
          .getByTestId('bounded-layout')
          .style.getPropertyValue('--inset-left'),
      ).toBe('0px');
    },
  );

  it.each(['close', 'sticky'] as const)(
    'clears content insets after changing side and %s during transition reconfiguration',
    async (change) => {
      await page.viewport(800, 600);
      const view = renderWithRoot(<ToggleLayout side="left" initiallyOpen />);
      await expectIdleOverflow();
      await waitFor(() =>
        expect(
          getComputedStyle(screen.getByTestId('sliding-panel'))
            .transitionProperty,
        ).toBe('transform'),
      );
      view.rerender(
        <ToggleLayout
          side="right"
          openOverride={change !== 'close'}
          mode={change === 'sticky' ? 'sticky' : 'default'}
        />,
      );
      if (change === 'close') {
        const { animations } = await freezeSlide();
        await act(async () =>
          animations.forEach((animation) => animation.finish()),
        );
        await waitFor(() =>
          expect(screen.queryByTestId('sliding-panel')).toBeNull(),
        );
      } else {
        await expectIdleOverflow();
      }
      const layout = screen.getByTestId('bounded-layout');
      expect(layout.style.getPropertyValue('--inset-left')).toBe('0px');
      expect(layout.style.getPropertyValue('--inset-right')).toBe('0px');
    },
  );

  it.each(['inline', 'stylesheet'] as const)(
    'contains motion with a configured %s clip margin and restores its latest value',
    async (source) => {
      await page.viewport(800, 600);
      const props = (margin: string) =>
        source === 'inline'
          ? { layoutStyle: { overflowClipMargin: margin } }
          : { layoutClipMargin: margin };
      const view = renderWithRoot(
        <ToggleLayout side="left" {...props('20px')} />,
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Toggle panel' }),
      );
      const { panel, animations } = await freezeSlide();
      await act(async () => new Promise(requestAnimationFrame));
      const layout = screen.getByTestId('bounded-layout');
      const [x, y] = outsidePoint('left', layout.getBoundingClientRect());
      expect(panel.contains(document.elementFromPoint(x, y))).toBe(false);
      expect(getComputedStyle(layout).overflowClipMargin).toBe('0px');
      view.rerender(<ToggleLayout side="left" {...props('40px')} />);
      expect(getComputedStyle(layout).overflowClipMargin).toBe('0px');
      await act(async () =>
        animations.forEach((animation) => animation.finish()),
      );
      await expectIdleOverflow();
      expect(getComputedStyle(layout).overflowClipMargin).toBe('40px');
    },
  );

  it.each([
    ['left', 'overflowInline'],
    ['bottom', 'overflowBlock'],
  ] as const)(
    'contains motion when %s logical overflow changes during the slide',
    async (side, property) => {
      await page.viewport(800, 600);
      const view = renderWithRoot(
        <ToggleLayout
          side={side}
          layoutStyle={{ overflow: 'visible', [property]: 'hidden' }}
        />,
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Toggle panel' }),
      );
      const { panel, animations } = await freezeSlide();
      view.rerender(
        <ToggleLayout
          side={side}
          layoutStyle={{ overflow: 'visible', [property]: 'visible' }}
        />,
      );
      const layout = screen.getByTestId('bounded-layout');
      expect(getComputedStyle(layout).overflowX).toBe('clip');
      expect(getComputedStyle(layout).overflowY).toBe('clip');
      const [x, y] = outsidePoint(side, layout.getBoundingClientRect());
      expect(panel.contains(document.elementFromPoint(x, y))).toBe(false);
      await act(async () =>
        animations.forEach((animation) => animation.finish()),
      );
      await expectIdleOverflow();
      expect(getComputedStyle(layout).overflowX).toBe('visible');
      expect(getComputedStyle(layout).overflowY).toBe('visible');
    },
  );

  it.each([
    { overflow: 'visible' },
    { overflow: 'visible', overflowX: 'auto', overflowY: 'visible' },
    { overflow: 'hidden scroll' },
  ] as CSSProperties[])(
    'temporarily contains motion and restores the latest inline overflow %o',
    async (layoutStyle) => {
      await page.viewport(800, 600);
      const view = renderWithRoot(
        <ToggleLayout side="left" layoutStyle={layoutStyle} />,
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Toggle panel' }),
      );
      const { animations } = await freezeSlide();
      const layout = screen.getByTestId('bounded-layout');
      expect(getComputedStyle(layout).overflowX).toBe('clip');
      expect(getComputedStyle(layout).overflowY).toBe('clip');

      // Styles updated during motion must win when the temporary clip is released.
      view.rerender(
        <ToggleLayout
          side="left"
          layoutStyle={{ overflow: 'auto', overflowX: 'hidden' }}
        />,
      );
      expect(getComputedStyle(layout).overflowX).toBe('clip');
      await act(async () =>
        animations.forEach((animation) => animation.finish()),
      );
      await waitFor(() => {
        expect(getComputedStyle(layout).overflowX).toBe('hidden');
        expect(getComputedStyle(layout).overflowY).toBe('auto');
      });
    },
  );

  it.each([
    ['auto', 'none'],
    ['none', 'auto'],
  ] as const)(
    'preserves an explicit panel pointer policy of %s',
    async (panelPointerEvents, layoutPointerEvents) => {
      await page.viewport(800, 600);
      renderWithRoot(
        <ToggleLayout
          side="left"
          initiallyOpen
          panelPointerEvents={panelPointerEvents}
          layoutPointerEvents={layoutPointerEvents}
        />,
      );
      const button = await screen.findByRole('button', {
        name: 'Panel content',
      });
      expect(getComputedStyle(button).pointerEvents).toBe(panelPointerEvents);
      expect(hit(button)).toBe(panelPointerEvents === 'auto');
      expect(hit(screen.getByRole('separator'))).toBe(
        layoutPointerEvents === 'auto',
      );
    },
  );

  it.each([
    ['Layout', true],
    ['Layout', false],
    ['ancestor', true],
    ['ancestor', false],
  ] as const)(
    'inherits disabled pointer input from %s with transitions %s',
    async (source, hasTransition) => {
      await page.viewport(800, 600);
      const pointerProps =
        source === 'Layout'
          ? { layoutPointerEvents: 'none' as const }
          : { ancestorPointerEvents: 'none' as const };
      const view = renderWithRoot(
        <ToggleLayout
          side="left"
          hasTransition={hasTransition}
          {...pointerProps}
        />,
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Toggle panel' }),
      );
      const animations = hasTransition ? (await freezeSlide()).animations : [];
      const button = await screen.findByRole('button', {
        name: 'Panel content',
      });
      const handler = screen.getByRole('separator');
      expect(getComputedStyle(button).pointerEvents).toBe('none');
      expect(getComputedStyle(handler).pointerEvents).toBe('none');
      expect(hit(button)).toBe(false);
      expect(hit(handler)).toBe(false);

      // Inherited policy can change while the slide is still in progress.
      view.rerender(<ToggleLayout side="left" hasTransition={hasTransition} />);
      await waitFor(() => {
        expect(getComputedStyle(button).pointerEvents).toBe('auto');
        expect(hit(handler)).toBe(true);
      });
      await act(async () =>
        animations.forEach((animation) => animation.finish()),
      );
      await expectIdleOverflow();
      view.rerender(
        <ToggleLayout
          side="left"
          hasTransition={hasTransition}
          {...pointerProps}
        />,
      );
      expect(getComputedStyle(button).pointerEvents).toBe('none');
      expect(hit(handler)).toBe(false);
    },
  );

  it.each(['left', 'right', 'top', 'bottom'] as const)(
    'contains the %s panel and handle during opening and closing',
    async (side) => {
      await page.viewport(800, 600);
      renderWithRoot(<ToggleLayout side={side} />);
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });

      for (const opening of [true, false]) {
        await userEvent.click(
          screen.getByRole('button', { name: 'Toggle panel' }),
        );
        const { panel, animations } = await freezeSlide();
        if (side === 'top') {
          // Content can settle while the panel is paused; overflow stays outside.
          await act(async () => {
            screen
              .getByTestId('bounded-layout')
              .querySelector('[data-element="Inner"]')!
              .getAnimations()
              .forEach((animation) => animation.finish());
          });
        }
        const layout = screen
          .getByTestId('bounded-layout')
          .getBoundingClientRect();
        const [x, y] = outsidePoint(side, layout);
        expect(panel.contains(document.elementFromPoint(x, y))).toBe(false);
        expect(hit(screen.getByTestId('content-overflow'))).toBe(false);
        const main = screen.getByRole('button', { name: 'Main content' });
        // A top panel can temporarily cover the button as the content inset moves.
        if (side !== 'top') expect(hit(main)).toBe(true);

        // At the offscreen end, the resize handle extends farther than the panel.
        animations.forEach((animation) => {
          animation.currentTime =
            Number(animation.effect!.getTiming().duration) *
            (opening ? 0.01 : 0.99);
        });
        expect(
          screen
            .getByTestId('PanelResizeHandler')
            .contains(document.elementFromPoint(x, y)),
        ).toBe(false);

        await act(async () => {
          animations.forEach((animation) => animation.finish());
        });
        await waitFor(() =>
          expect(
            opening
              ? screen.getByTestId('sliding-panel').getAnimations().length
              : screen.queryByTestId('sliding-panel'),
          ).toBe(opening ? 0 : null),
        );
        if (opening) await expectIdleOverflow();
        expect(hit(screen.getByTestId('content-overflow'))).toBe(true);
      }
    },
  );

  it('keeps clipping when an opening is reversed during exit preparation, then restores idle overflow', async () => {
    await page.viewport(800, 600);
    const view = renderWithRoot(<ToggleLayout side="left" />);
    await userEvent.click(screen.getByRole('button', { name: 'Toggle panel' }));
    const { animations } = await freezeSlide();

    view.rerender(<ToggleLayout side="left" openOverride={false} />);
    view.rerender(<ToggleLayout side="left" openOverride />);
    expect(hit(screen.getByTestId('panel-overflow'))).toBe(false);
    await act(async () => {
      animations.forEach((animation) => animation.finish());
    });
    await expectIdleOverflow();
  });

  it.each(['default', 'sticky'] as const)(
    'preserves panel interaction and resize behavior in %s mode',
    async (mode) => {
      await page.viewport(800, 600);
      const onSizeChange = vi.fn();
      renderWithRoot(
        <ToggleLayout
          side="left"
          initiallyOpen
          mode={mode}
          onSizeChange={onSizeChange}
        />,
      );
      await expectIdleOverflow();
      await userEvent.click(
        screen.getByRole('button', { name: 'Panel content' }),
      );
      expect(
        screen.getByRole('button', { name: 'Panel content' }),
      ).toHaveFocus();
      const handler = screen.getByRole('separator');
      expect(hit(handler)).toBe(true);
      await act(async () => {
        handler.focus();
      });
      await userEvent.keyboard('{ArrowRight}');
      await waitFor(() => expect(onSizeChange).toHaveBeenCalledWith(110));
      await userEvent.dblClick(handler);
      await waitFor(() => expect(onSizeChange).toHaveBeenLastCalledWith(100));
      await userEvent.click(
        screen.getByRole('button', { name: 'Main content' }),
      );
      expect(
        screen.getByRole('button', { name: 'Main content' }),
      ).toHaveFocus();
    },
  );

  it('preserves overlay backdrop and Escape dismissal', async () => {
    await page.viewport(800, 600);
    renderWithRoot(<ToggleLayout side="left" initiallyOpen mode="overlay" />);
    await expectIdleOverflow();
    expect(hit(screen.getByRole('separator'))).toBe(true);
    await userEvent.click(screen.getByTestId('PanelOverlay'));
    await waitFor(() =>
      expect(screen.queryByTestId('sliding-panel')).toBeNull(),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Toggle panel' }));
    await expectIdleOverflow();
    await act(async () => {
      const layout = screen.getByTestId('bounded-layout');
      layout.tabIndex = -1;
      layout.focus();
    });
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByTestId('sliding-panel')).toBeNull(),
    );
  });

  it.each(['disabled', 'none', 'reduced'] as const)(
    'does not leave clipping behind with %s motion',
    async (motion) => {
      await page.viewport(800, 600);
      const session = cdp();
      if (motion === 'reduced')
        await session.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        });
      try {
        renderWithRoot(
          <ToggleLayout
            side="right"
            hasTransition={motion !== 'disabled'}
            transition={motion === 'none' ? 'none' : undefined}
          />,
        );
        await userEvent.click(
          screen.getByRole('button', { name: 'Toggle panel' }),
        );
        await expectIdleOverflow();
        await userEvent.click(
          screen.getByRole('button', { name: 'Toggle panel' }),
        );
        await waitFor(() =>
          expect(screen.queryByTestId('sliding-panel')).toBeNull(),
        );
        await userEvent.click(
          screen.getByRole('button', { name: 'Main content' }),
        );
        expect(
          screen.getByRole('button', { name: 'Main content' }),
        ).toHaveFocus();
      } finally {
        if (motion === 'reduced')
          await session.send('Emulation.setEmulatedMedia', { features: [] });
      }
    },
  );

  it('keeps clipping until all simultaneous panels settle and cleans up on unmount', async () => {
    await page.viewport(800, 600);
    function Pair({
      open,
      removeLeft = false,
    }: {
      open: boolean;
      removeLeft?: boolean;
    }) {
      return (
        <div style={{ width: 500, height: 240, margin: 80, display: 'grid' }}>
          <Layout
            hasTransition
            minContentSize={100}
            styles={{ $transition: '1s' }}
          >
            {(['left', 'right'] as const)
              .filter((side) => side !== 'left' || !removeLeft)
              .map((side) => (
                <Layout.Panel
                  key={side}
                  side={side}
                  qa={`${side}-panel`}
                  isOpen={open}
                  defaultSize={100}
                  minSize={50}
                  styles={{ overflow: 'visible' }}
                >
                  <button
                    data-qa={`${side}-overflow`}
                    style={overflowPosition(side)}
                  >
                    Overflow
                  </button>
                </Layout.Panel>
              ))}
            <button>Main</button>
          </Layout>
        </div>
      );
    }
    const view = renderWithRoot(<Pair open={false} />);
    view.rerender(<Pair open />);
    const left = await screen.findByTestId('left-panel');
    await waitFor(() =>
      expect(left.getAnimations().some((a) => Number(a.currentTime) > 0)).toBe(
        true,
      ),
    );
    const animations = left.getAnimations();
    animations.forEach((a) => {
      a.pause();
      a.currentTime = 500;
    });
    const right = screen.getByTestId('right-panel');
    await waitFor(() => expect(right.getAnimations().length).toBe(0));
    expect(hit(screen.getByTestId('right-overflow'))).toBe(false);
    expect(hit(screen.getByTestId('left-overflow'))).toBe(false);
    view.rerender(<Pair open removeLeft />);
    expect(screen.queryByTestId('left-panel')).toBeNull();
    await waitFor(() =>
      expect(hit(screen.getByTestId('right-overflow'))).toBe(true),
    );
  });

  it('clips a nested panel at its own Layout bounds', async () => {
    await page.viewport(800, 600);
    function Nested({ open }: { open: boolean }) {
      return (
        <div style={{ width: 500, height: 300, margin: 80, display: 'grid' }}>
          <Layout>
            <div
              style={{ width: 250, height: 160, margin: 20, display: 'grid' }}
            >
              <Layout
                qa="nested-layout"
                hasTransition
                minContentSize={100}
                styles={{ $transition: '1s' }}
              >
                <Layout.Panel
                  side="right"
                  qa="nested-panel"
                  isOpen={open}
                  defaultSize={100}
                  minSize={50}
                >
                  Nested panel
                </Layout.Panel>
              </Layout>
            </div>
          </Layout>
        </div>
      );
    }
    const view = renderWithRoot(<Nested open={false} />);
    view.rerender(<Nested open />);
    const panel = await screen.findByTestId('nested-panel');
    await waitFor(() =>
      expect(panel.getAnimations().some((a) => Number(a.currentTime) > 0)).toBe(
        true,
      ),
    );
    panel.getAnimations().forEach((a) => {
      a.pause();
      a.currentTime = 500;
    });
    const rect = screen.getByTestId('nested-layout').getBoundingClientRect();
    expect(
      panel.contains(document.elementFromPoint(rect.right + 2, rect.top + 30)),
    ).toBe(false);
  });
});

// A transform makes an element the containing block of its fixed descendants,
// which jsdom does not model.
describe('Layout.Panel fixed descendants', () => {
  function FixedChildLayout({
    isOpen,
    hasTransition,
  }: {
    isOpen: boolean;
    hasTransition: boolean;
  }) {
    return (
      <div style={{ width: 400, height: 240, margin: 80, display: 'grid' }}>
        <Layout hasTransition={hasTransition} styles={{ $transition: '1s' }}>
          <Layout.Panel
            side="left"
            qa="fixed-host"
            isOpen={isOpen}
            defaultSize={100}
          >
            <div
              data-qa="fixed-child"
              style={{
                position: 'fixed',
                left: 600,
                top: 20,
                width: 40,
                height: 40,
              }}
            />
          </Layout.Panel>
        </Layout>
      </div>
    );
  }

  it.each([true, false])(
    'positions a fixed descendant against the viewport once the panel rests (transition: %s)',
    async (hasTransition) => {
      await page.viewport(800, 600);
      const view = renderWithRoot(
        <FixedChildLayout isOpen={false} hasTransition={hasTransition} />,
      );
      view.rerender(<FixedChildLayout isOpen hasTransition={hasTransition} />);
      const panel = await screen.findByTestId('fixed-host');
      await act(async () =>
        panel.getAnimations().forEach((animation) => animation.finish()),
      );
      const child = screen.getByTestId('fixed-child');
      await waitFor(() =>
        expect(child.getBoundingClientRect()).toMatchObject({ x: 600, y: 20 }),
      );
      expect(hit(child)).toBe(true);
    },
  );
});

describe('Layout.Panel stacking', () => {
  it('keeps z-indexed content below its own resize handle', async () => {
    await page.viewport(800, 600);
    renderWithRoot(
      <div style={{ width: 400, height: 240, margin: 80, display: 'grid' }}>
        <Layout>
          <Layout.Panel
            side="left"
            qa="stacked-panel"
            defaultSize={100}
            isResizable
          >
            <div style={{ position: 'absolute', inset: 0, zIndex: 1 }} />
          </Layout.Panel>
        </Layout>
      </div>,
    );
    const panel = await screen.findByTestId('stacked-panel');
    const rect = panel.getBoundingClientRect();

    await waitFor(() =>
      expect(
        screen
          .getByTestId('PanelResizeHandler')
          .contains(
            document.elementFromPoint(
              rect.right - 2,
              rect.top + rect.height / 2,
            ),
          ),
      ).toBe(true),
    );
  });
});

describe('Layout.Panel hideOnClose', () => {
  function HiddenOnCloseLayout({
    isOpen,
    hasTransition,
  }: {
    isOpen: boolean;
    hasTransition: boolean;
  }) {
    return (
      <div style={{ width: 400, height: 240, display: 'grid' }}>
        <Layout
          qa="hide-layout"
          hasTransition={hasTransition}
          minContentSize={100}
          styles={{ $transition: '200ms' }}
        >
          <button>Main</button>
          <Layout.Panel
            hideOnClose
            isResizable
            side="right"
            qa="hide-panel"
            isOpen={isOpen}
            defaultSize={150}
            minSize={50}
          >
            <input aria-label="Draft" />
          </Layout.Panel>
        </Layout>
      </div>
    );
  }

  it.each([true, false])(
    'keeps closed content mounted out of the layout (transition: %s)',
    async (hasTransition) => {
      await page.viewport(800, 600);
      const view = renderWithRoot(
        <HiddenOnCloseLayout isOpen hasTransition={hasTransition} />,
      );
      const layout = screen.getByTestId('hide-layout');
      const panel = await screen.findByTestId('hide-panel');
      // Uncontrolled, so the typed value survives only if the input never remounts.
      await userEvent.type(screen.getByLabelText('Draft'), 'Unsent');

      view.rerender(
        <HiddenOnCloseLayout isOpen={false} hasTransition={hasTransition} />,
      );
      await waitFor(() => expect(getComputedStyle(panel).display).toBe('none'));
      expect(screen.getByTestId('hide-panel')).toBe(panel);
      expect(screen.queryByTestId('PanelResizeHandler')).toBeNull();
      expect(layout.style.getPropertyValue('--inset-right')).toBe('0px');
      await waitFor(() => expect(layout.style.overflow).toBe(''));

      view.rerender(
        <HiddenOnCloseLayout isOpen hasTransition={hasTransition} />,
      );
      await waitFor(() => expect(getComputedStyle(panel).display).toBe('flex'));
      expect(screen.getByLabelText('Draft')).toHaveValue('Unsent');
      await waitFor(() =>
        expect(layout.style.getPropertyValue('--inset-right')).toBe('150px'),
      );
      await waitFor(() => expect(layout.style.overflow).toBe(''));
    },
  );

  // Content of a panel that starts closed mounts hidden, where it measures zero.
  it('lets a Layout mounted in a closed panel size itself once shown', async () => {
    function NestedLayout({ isOpen }: { isOpen: boolean }) {
      return (
        <div style={{ width: 400, height: 240, display: 'grid' }}>
          <Layout hasTransition styles={{ $transition: '200ms' }}>
            <button>Main</button>
            <Layout.Panel hideOnClose side="right" isOpen={isOpen} size={150}>
              <div style={{ height: '100%' }}>
                <Layout qa="nested-layout">
                  <Layout.Content>Chat</Layout.Content>
                </Layout>
              </div>
            </Layout.Panel>
          </Layout>
        </div>
      );
    }

    const view = renderWithRoot(<NestedLayout isOpen={false} />);
    const nested = screen.getByTestId('nested-layout');
    // Long enough for a height check on the hidden Layout to have latched.
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    view.rerender(<NestedLayout isOpen />);
    await waitFor(() => expect(nested.offsetHeight).toBe(240));
    expect(nested).not.toHaveAttribute('data-collapsed');
  });

  // Losing its box must not re-judge a Layout that already sized itself.
  it('keeps a sized Layout uncollapsed when its container briefly measures 0×0', async () => {
    function SizedLayout({ size }: { size: CSSProperties }) {
      return (
        <div style={{ ...size, overflow: 'hidden' }}>
          <Layout qa="sized-layout">
            <Layout.Content>Body</Layout.Content>
          </Layout>
        </div>
      );
    }

    const view = renderWithRoot(
      <SizedLayout size={{ width: 400, height: 200 }} />,
    );
    const layout = screen.getByTestId('sized-layout');
    await waitFor(() => expect(layout.offsetHeight).toBe(200));
    // Let the second height check, a frame after auto-height, settle first.
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    view.rerender(<SizedLayout size={{ width: 0, height: 0 }} />);
    // One wait for the resize to commit, one for a height check it could schedule.
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    view.rerender(<SizedLayout size={{ width: 400, height: 200 }} />);

    await waitFor(() => expect(layout.offsetHeight).toBe(200));
    expect(layout).not.toHaveAttribute('data-collapsed');
  });

  // A kept-mounted section that animates open re-shows at height 0. The Layout
  // was judged on its first show, so the re-show must not judge it again.
  it('keeps a sized Layout uncollapsed when it re-shows from height 0', async () => {
    function Section({
      isShown,
      sectionHeight,
    }: {
      isShown: boolean;
      sectionHeight: number;
    }) {
      return (
        <div
          style={{
            width: 400,
            height: sectionHeight,
            overflow: 'hidden',
            transition: 'height 200ms',
            display: isShown ? 'block' : 'none',
          }}
        >
          <Layout qa="section-layout">
            <Layout.Content>Body</Layout.Content>
          </Layout>
        </div>
      );
    }
    const wait = (ms: number) =>
      act(() => new Promise((resolve) => setTimeout(resolve, ms)));

    const view = renderWithRoot(<Section isShown sectionHeight={200} />);
    const layout = screen.getByTestId('section-layout');
    await waitFor(() => expect(layout.offsetHeight).toBe(200));
    await wait(100);

    view.rerender(<Section isShown={false} sectionHeight={0} />);
    await wait(100);
    view.rerender(<Section isShown sectionHeight={0} />);
    await wait(20);
    view.rerender(<Section isShown sectionHeight={200} />);
    // Past the height transition, and a frame-late check it could schedule.
    await wait(400);

    expect(layout).not.toHaveAttribute('data-collapsed');
    expect(layout.offsetHeight).toBe(200);
  });
});
