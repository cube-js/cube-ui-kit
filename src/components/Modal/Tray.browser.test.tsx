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
 * In a browser because the assertions are about where the tray is drawn. Each
 * test pauses the tray's real `translate` transition to measure it.
 */

function slideOf(tray: HTMLElement) {
  return tray
    .getAnimations()
    .find(
      (animation): animation is CSSTransition =>
        animation instanceof CSSTransition &&
        animation.transitionProperty === 'translate',
    );
}

/** The tray's next `translate` transition, paused where it starts. */
function pausedSlide(tray: HTMLElement) {
  return new Promise<CSSTransition>((resolve, reject) => {
    const observer = new MutationObserver(check);
    const timer = setTimeout(() => {
      observer.disconnect();
      reject(new Error('The tray did not slide'));
    }, 1000);

    function check() {
      const slide = slideOf(tray);

      if (!slide) return;

      slide.pause();
      slide.currentTime = 0;
      observer.disconnect();
      clearTimeout(timer);
      resolve(slide);
    }

    // The slide starts when the tray takes its `open` mod, an attribute.
    observer.observe(tray, { attributes: true });
    check();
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

  const dialog = await screen.findByRole('dialog');

  return dialog.closest<HTMLElement>('[data-qa="Tray"]')!;
}

it('slides up out of the bottom edge as it opens', async () => {
  const tray = await openTray(<TextInput autoFocus aria-label="Name" />);
  const slide = await pausedSlide(tray);

  expect(slide.effect?.getComputedTiming().duration).toBe(250);

  const start = tray.getBoundingClientRect();

  slide.finish();

  const rest = tray.getBoundingClientRect();

  // One full height below its place, then flush with the bottom edge.
  expect(start.top - rest.top).toBeCloseTo(rest.height, 0);
  expect(rest.bottom).toBeCloseTo(window.innerHeight, 0);

  // Focus moved in while the tray was below the edge, and scrolled nothing.
  const input = screen.getByRole('textbox', { name: 'Name' });

  expect(input).toHaveFocus();

  for (let node: Element | null = input; node; node = node.parentElement) {
    expect(node.scrollTop).toBe(0);
  }
});

it('slides back down as it closes', async () => {
  const tray = await openTray();

  (await pausedSlide(tray)).finish();

  const rest = tray.getBoundingClientRect();

  await userEvent.keyboard('{Escape}');

  const slide = await pausedSlide(tray);

  expect(tray.getBoundingClientRect().top).toBeCloseTo(rest.top, 0);

  slide.finish();

  expect(tray.getBoundingClientRect().top - rest.top).toBeCloseTo(
    rest.height,
    0,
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
