// @vitest-environment jsdom
//
// The press tracker listens on the document, so this spec needs one even under
// `pnpm test:form-store`, which runs the other `modern/*.test.ts` in Node.

import { afterPress, trackPresses } from './after-press';

const pointer = (type: string, init: PointerEventInit = {}) =>
  document.body.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      isPrimary: true,
      button: 0,
      ...init,
    }),
  );

describe('afterPress', () => {
  beforeAll(() => trackPresses());
  afterEach(() => vi.useRealTimers());

  it('runs at once when no press is starting', () => {
    const run = vi.fn();
    afterPress(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('runs work from the pointer down task one task after the pointer up', async () => {
    vi.useFakeTimers();
    const run = vi.fn();
    pointer('pointerdown');
    afterPress(run);
    await vi.advanceTimersByTimeAsync(0);
    expect(run).not.toHaveBeenCalled();
    pointer('pointerup');
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(0);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('defers work from the mouse down of a touch until its mouse up', async () => {
    vi.useFakeTimers();
    const run = vi.fn();
    pointer('pointerdown', { pointerType: 'touch' });
    pointer('pointerup', { pointerType: 'touch' });
    await vi.advanceTimersByTimeAsync(0);
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    afterPress(run);
    await vi.advanceTimersByTimeAsync(0);
    expect(run).not.toHaveBeenCalled();
    document.body.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it.each(['pointercancel', 'contextmenu'])(
    'ends a press on %s',
    async (type) => {
      vi.useFakeTimers();
      const run = vi.fn();
      pointer('pointerdown');
      afterPress(run);
      if (type === 'contextmenu')
        document.body.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      else pointer(type);
      await vi.advanceTimersByTimeAsync(0);
      expect(run).toHaveBeenCalledTimes(1);
    },
  );

  it('holds no later work when a press never ends, and ignores other buttons', async () => {
    vi.useFakeTimers();
    pointer('pointerdown');
    await vi.advanceTimersByTimeAsync(0);
    const later = vi.fn();
    afterPress(later);
    expect(later).toHaveBeenCalledTimes(1);

    pointer('pointerdown', { button: 2 });
    const secondary = vi.fn();
    afterPress(secondary);
    expect(secondary).toHaveBeenCalledTimes(1);
    pointer('pointerup');
  });
});
