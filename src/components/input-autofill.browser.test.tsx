import { cdp, page } from 'vitest/browser';

import { renderWithRoot, screen } from '../test';

import { Block } from './Block/Block';
import { CommandMenu } from './CommandMenu/CommandMenu';
import { InlineInput } from './InlineInput/InlineInput';
import { TextInput } from './TextInput/TextInput';

import type { ReactElement } from 'react';

/**
 * An autofilled field shows the fill of its own box: neither the browser's
 * autofill color nor a cover painted over it. A disabled one also keeps its text
 * color.
 *
 * Nothing in the page can set `:autofill`, so the specs force it through
 * DevTools and read the painted pixels.
 */

interface DevToolsNode {
  nodeId: number;
  attributes?: string[];
  children?: DevToolsNode[];
  contentDocument?: DevToolsNode;
}

const MARKER = 'data-autofill-target';

function findMarked(node: DevToolsNode): number | undefined {
  if (node.attributes?.includes(MARKER)) return node.nodeId;

  for (const child of [...(node.children ?? []), node.contentDocument]) {
    const found = child && findMarked(child);

    if (found) return found;
  }
}

/** Forces `:autofill` on `input`, and returns a callback that ends it. */
async function autofill(input: HTMLElement) {
  const session = cdp();

  await session.send('DOM.enable');
  await session.send('CSS.enable');
  input.setAttribute(MARKER, '');

  // The specs run in an iframe, which only a pierced tree includes.
  const { root } = await session.send('DOM.getDocument', {
    depth: -1,
    pierce: true,
  });
  const nodeId = findMarked(root);

  if (!nodeId) throw new Error('DevTools did not find the input');

  const force = (forcedPseudoClasses: string[]) =>
    session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses });

  await force(['autofill']);
  expect(input.matches(':autofill')).toBe(true);

  return () => force([]);
}

/** The color painted at a point of `input`, given as fractions of its size. */
async function paintedColor(input: HTMLElement, x: number, y: number) {
  await Promise.allSettled(
    document.getAnimations().map((animation) => animation.finished),
  );

  const image = new Image();

  image.src = `data:image/png;base64,${await page.screenshot({
    element: input,
    save: false,
  })}`;
  await image.decode();

  const canvas = document.createElement('canvas');

  canvas.width = image.width;
  canvas.height = image.height;

  const context = canvas.getContext('2d')!;

  context.drawImage(image, 0, 0);

  return [
    ...context.getImageData(
      Math.floor(image.width * x),
      Math.floor(image.height * y),
      1,
      1,
    ).data,
  ].join();
}

/** The color at the top right of `input`, clear of its text and corners. */
const paintedFill = (input: HTMLElement) => paintedColor(input, 0.9, 0.12);

/** A value of solid blocks, which covers the middle of any input. */
const BLOCKS = '█'.repeat(300);

/** The color of the text of `input`, whose value is `BLOCKS`. */
const paintedText = (input: HTMLElement) => paintedColor(input, 0.5, 0.5);

describe('Autofilled inputs', () => {
  it.each<[string, ReactElement]>([
    ['a TextInput', <TextInput key="a" label="Field" value="." />],
    [
      'a disabled TextInput',
      <TextInput key="a" isDisabled label="Field" value="." />,
    ],
    [
      'a read-only TextInput',
      <TextInput key="a" isReadOnly label="Field" value="." />,
    ],
    [
      "a TextInput with a consumer's fill",
      <TextInput
        key="a"
        label="Field"
        value="."
        styles={{ fill: '#success-surface' }}
      />,
    ],
    [
      'an InlineInput',
      <InlineInput key="a" isEditing aria-label="Field" value="." />,
    ],
    [
      'a styled InlineInput',
      <InlineInput key="a" isEditing isStyled aria-label="Field" value="." />,
    ],
  ])('keeps the fill of %s', async (_, field) => {
    renderWithRoot(field);

    const input = screen.getByRole('textbox');
    const fill = await paintedFill(input);

    await autofill(input);

    expect(await paintedFill(input)).toBe(fill);
  });

  it.each<[string, ReactElement]>([
    [
      'a TextInput',
      <TextInput key="a" isDisabled label="Field" value={BLOCKS} />,
    ],
    [
      'a TextInput kept focusable for its tooltip',
      <TextInput
        key="a"
        isDisabled
        label="Field"
        tooltip="Why"
        value={BLOCKS}
      />,
    ],
    [
      "a TextInput with a consumer's color",
      <TextInput
        key="a"
        isDisabled
        label="Field"
        value={BLOCKS}
        styles={{ color: '#success-text' }}
      />,
    ],
    [
      'an InlineInput',
      <InlineInput
        key="a"
        isDisabled
        isEditing
        aria-label="Field"
        value={BLOCKS}
      />,
    ],
    [
      'a styled InlineInput',
      <InlineInput
        key="a"
        isDisabled
        isEditing
        isStyled
        aria-label="Field"
        value={BLOCKS}
      />,
    ],
  ])('keeps the disabled text color of %s', async (_, field) => {
    renderWithRoot(field);

    const input = screen.getByRole('textbox');
    const color = await paintedText(input);

    // The same point without the text: the blocks do cover it.
    input.style.setProperty('-webkit-text-fill-color', 'transparent');
    expect(await paintedText(input)).not.toBe(color);
    input.style.removeProperty('-webkit-text-fill-color');

    await autofill(input);

    expect(await paintedText(input)).toBe(color);
  });

  it('shows the text of an enabled field in the primary color', async () => {
    renderWithRoot(
      <>
        <TextInput label="Field" value="a" />
        <Block qa="Primary" color="#primary-text" />
      </>,
    );

    const input = screen.getByRole('textbox');

    await autofill(input);

    expect(getComputedStyle(input).webkitTextFillColor).toBe(
      getComputedStyle(screen.getByTestId('Primary')).color,
    );
  });

  // The browser's light color would show at the edges of light text.
  it("uses the browser's dark autofill color in the dark scheme", async () => {
    document.documentElement.setAttribute('data-scheme', 'dark');
    onTestFinished(() =>
      document.documentElement.removeAttribute('data-scheme'),
    );
    renderWithRoot(<TextInput label="Field" value="." />);

    const input = screen.getByRole('textbox');

    await autofill(input);

    expect(getComputedStyle(input).colorScheme).toBe('dark');
  });

  it.each<[string, string, ReactElement]>([
    ['a TextInput', 'textbox', <TextInput key="a" label="Field" value="a" />],
    [
      "a CommandMenu's search",
      'searchbox',
      <CommandMenu key="a" aria-label="Menu">
        <CommandMenu.Item key="a">A</CommandMenu.Item>
      </CommandMenu>,
    ],
  ])(
    "does not fade the browser's color out of %s when the autofill ends",
    async (_, role, field) => {
      renderWithRoot(field);

      const input = screen.getByRole(role);
      const endAutofill = await autofill(input);

      await paintedFill(input);
      await endAutofill();

      const fading = input
        .getAnimations()
        .map((animation) => (animation as CSSTransition).transitionProperty);

      expect(input.matches(':autofill')).toBe(false);
      expect(fading).not.toContain('background-color');
    },
  );
});
