import { tasty } from '@tenphi/tasty';
import { render, screen } from '@testing-library/react';
import { useLayoutEffect, useRef } from 'react';

import { Block } from '../Block/Block';
import { Root } from '../Root/Root';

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
    render(
      <Root>
        <Block qa="IsHidden" isHidden>
          Hidden block
        </Block>
        <FlexBox hidden qa="Hidden">
          Hidden flex box
        </FlexBox>
        <Block qa="Shown">Shown block</Block>
      </Root>,
    );

    expect(displayOf('IsHidden')).toBe('none');
    expect(displayOf('Hidden')).toBe('none');
    expect(displayOf('Shown')).toBe('block');
  });

  it('keeps the hidden and data-hidden attributes', () => {
    render(
      <Root>
        <Block qa="IsHidden" isHidden>
          Hidden block
        </Block>
      </Root>,
    );

    const element = screen.getByTestId('IsHidden');

    expect(element).toHaveAttribute('hidden');
    expect(element).toHaveAttribute('data-hidden');
  });

  it('leaves hidden="until-found" to the browser', () => {
    render(
      <Root>
        <UntilFound />
      </Root>,
    );

    const element = screen.getByTestId('UntilFound');

    expect(element).toHaveAttribute('hidden', 'until-found');
    expect(getComputedStyle(element).display).toBe('block');
  });
});
