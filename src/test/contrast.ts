import { glaze } from '@tenphi/glaze';

/**
 * WCAG contrast between computed CSS colors, for browser specs: only a real
 * engine resolves the scheme's tokens, so a spec reads `getComputedStyle` and
 * measures what is on screen.
 */

/**
 * Colors painted over each other, bottom first, as an `rgb()` of the sRGB
 * bytes. A canvas does the parsing and the alpha blending, so `oklch()` and
 * translucent fills work.
 */
function paint(colors: string[]): string {
  const context = document.createElement('canvas').getContext('2d')!;

  for (const color of colors) {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }

  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;

  return `rgb(${r} ${g} ${b})`;
}

/**
 * The contrast of `foreground` over an opaque `base`, with any translucent
 * `layers` painted over the base first, bottom first. A translucent base
 * would be read as opaque: the canvas drops its alpha. Glaze scores the
 * painted pair, as its contrast solver does.
 */
export function contrast(
  foreground: string,
  base: string,
  ...layers: string[]
): number {
  const background = [base, ...layers];

  return glaze.contrast(paint([...background, foreground]), paint(background))
    .wcag;
}
