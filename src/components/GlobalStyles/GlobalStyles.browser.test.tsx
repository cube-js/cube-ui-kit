import { tasty } from '@tenphi/tasty';
import { useLayoutEffect, useRef } from 'react';

import { renderWithRoot, screen } from '../../test';
import { Block } from '../Block/Block';

const FlexBox = tasty({ styles: { display: 'flex' } });

/**
 * The global `[hidden]` rule.
 *
 * The browser's own `[hidden] { display: none }` loses to any author rule that
 * sets `display`, which every Tasty component with a `display` style has. The
 * rule in `GlobalStyles` restores what `hidden` / `isHidden` promise. Computed
 * `display` is the point, which only a real browser resolves.
 */

function displayOf(qa: string) {
  return getComputedStyle(screen.getByTestId(qa)).display;
}

/** Sets `hidden="until-found"` through the DOM, as React Aria's `useDisclosure` does. */
function UntilFound() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    ref.current?.setAttribute('hidden', 'until-found');
  }, []);

  return (
    <Block ref={ref} qa="UntilFound">
      Found by find-in-page
    </Block>
  );
}

describe('GlobalStyles [hidden] rule', () => {
  it('hides a component whose styles set display', () => {
    renderWithRoot(
      <>
        <Block qa="IsHidden" isHidden>
          Hidden block
        </Block>
        <FlexBox hidden qa="Hidden">
          Hidden flex box
        </FlexBox>
        <Block qa="Shown">Shown block</Block>
      </>,
    );

    expect(displayOf('IsHidden')).toBe('none');
    expect(displayOf('Hidden')).toBe('none');
    expect(displayOf('Shown')).toBe('block');
  });

  it('keeps the hidden and data-hidden attributes', () => {
    renderWithRoot(
      <Block qa="IsHidden" isHidden>
        Hidden block
      </Block>,
    );

    const element = screen.getByTestId('IsHidden');

    expect(element).toHaveAttribute('hidden');
    expect(element).toHaveAttribute('data-hidden');
  });

  it('leaves hidden="until-found" to the browser', () => {
    renderWithRoot(<UntilFound />);

    const element = screen.getByTestId('UntilFound');

    expect(element).toHaveAttribute('hidden', 'until-found');
    expect(getComputedStyle(element).display).toBe('block');
  });
});
