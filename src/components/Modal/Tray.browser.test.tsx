import { ReactNode } from 'react';
import { cdp } from 'vitest/browser';

import { renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { TextInput } from '../TextInput/TextInput';

/**
 * A tray slides up out of the bottom edge as it opens and back down as it
 * closes, fading as it goes. With reduced motion it only fades.
 *
 * In a browser because the assertions are about where things are drawn. The
 * tests pause the tray's real `translate` transition to measure it.
 */

function slideOf(tray: Element) {
  return tray
    .getAnimations()
    .find(
      (animation): animation is CSSTransition =>
        animation instanceof CSSTransition &&
        animation.transitionProperty === 'translate',
    );
}

/**
 * The next slide a tray starts, paused where it starts. Armed before the press
 * that starts it, so a slow round trip of the press cannot miss it.
 */
function nextSlide() {
  return new Promise<CSSTransition>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      document.removeEventListener('transitionrun', onRun, true);
    };
    const timer = setTimeout(() => {
      stop();
      reject(new Error('The tray did not slide'));
    }, 2000);

    function onRun(event: TransitionEvent) {
      const tray = event.target;

      if (!(tray instanceof Element) || tray.getAttribute('data-qa') !== 'Tray')
        return;

      const slide = slideOf(tray);

      if (!slide) return;

      slide.pause();
      slide.currentTime = 0;
      stop();
      resolve(slide);
    }

    document.addEventListener('transitionrun', onRun, true);
  });
}

function frames(count: number) {
  return new Promise<void>((resolve) => {
    const next = (left: number) =>
      left ? requestAnimationFrame(() => next(left - 1)) : resolve();

    next(count);
  });
}

async function openTray(content: ReactNode = <p>Tray content</p>) {
  renderWithRoot(
    <DialogTrigger type="tray">
      <Button>Open</Button>
      <Dialog aria-label="Tray">{content}</Dialog>
    </DialogTrigger>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));

  const dialog = await screen.findByRole('dialog', { name: 'Tray' });

  return dialog.closest<HTMLElement>('[data-qa="Tray"]')!;
}

it('slides up out of the bottom edge as it opens', async () => {
  const opening = nextSlide();
  const tray = await openTray(<TextInput autoFocus aria-label="Name" />);
  const slide = await opening;

  expect(slide.effect?.getComputedTiming().duration).toBe(250);

  const start = tray.getBoundingClientRect();

  slide.finish();

  const rest = tray.getBoundingClientRect();

  // One full height below its place, then flush with the bottom edge.
  expect(start.top - rest.top).toBeCloseTo(rest.height, 0);
  expect(rest.bottom).toBeCloseTo(window.innerHeight, 0);
  // No translate at all in place: even a zero one would make the tray the
  // containing block of its fixed descendants.
  expect(getComputedStyle(tray).translate).toBe('none');

  // Focus moved in while the tray was below the edge, and scrolled nothing.
  const input = screen.getByRole('textbox', { name: 'Name' });

  expect(input).toHaveFocus();

  for (let node: Element | null = input; node; node = node.parentElement) {
    expect(node.scrollTop).toBe(0);
  }
});

it('slides back down as it closes', async () => {
  const opening = nextSlide();
  const tray = await openTray();

  (await opening).finish();

  const rest = tray.getBoundingClientRect();
  const closing = nextSlide();

  await userEvent.keyboard('{Escape}');

  const slide = await closing;

  expect(tray.getBoundingClientRect().top).toBeCloseTo(rest.top, 0);

  slide.finish();

  expect(tray.getBoundingClientRect().top - rest.top).toBeCloseTo(
    rest.height,
    0,
  );
});

it('moves a popover opened while it rises to where its trigger ends', async () => {
  const opening = nextSlide();
  const tray = await openTray(
    <DialogTrigger type="popover" placement="top">
      <Button>Inner</Button>
      <Dialog aria-label="Inner">Inner popover</Dialog>
    </DialogTrigger>,
  );

  const slide = await opening;

  // Pressed while the tray, and the trigger in it, is still below the edge.
  await userEvent.click(screen.getByRole('button', { name: 'Inner' }));

  const popover = await screen.findByRole('dialog', { name: 'Inner' });
  const trigger = screen.getByRole('button', { name: 'Inner' });

  // The popover settles where the trigger is now, as it does while a tray is
  // still rising, before the slide ends.
  await frames(4);

  const risen = new Promise<void>((resolve) => {
    const onEnd = (event: Event) => {
      if ((event as TransitionEvent).propertyName !== 'translate') return;

      tray.removeEventListener('transitionend', onEnd);
      resolve();
    };

    tray.addEventListener('transitionend', onEnd);
  });

  slide.finish();
  await risen;
  // Two frames for the new place to render. Not `waitFor`: the popover may
  // also move later for an unrelated reason, such as a font that loads.
  await frames(2);

  expect(popover.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    trigger.getBoundingClientRect().top,
  );
});

it('only fades with reduced motion', async () => {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });

  try {
    const tray = await openTray();

    expect(tray.getBoundingClientRect().bottom).toBeCloseTo(
      window.innerHeight,
      0,
    );

    await waitFor(() => expect(tray).toHaveAttribute('data-open'));

    expect(slideOf(tray)).toBeUndefined();
    expect(tray.getBoundingClientRect().bottom).toBeCloseTo(
      window.innerHeight,
      0,
    );
  } finally {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: '' }],
    });
  }
});
