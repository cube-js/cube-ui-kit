/**
 * What a real browser painted, for the browser suite (`*.browser.test.tsx`
 * only): `getComputedStyle` says what an element asked for, a screenshot what
 * survived stacking and clipping. An outline under a sticky header computes
 * as `solid` and shows nothing.
 */
import { page } from 'vitest/browser';

export type Rgb = readonly [number, number, number];

/**
 * A screenshot of the area `element` covers, with everything painted over
 * it. Returns the sRGB bytes at a point given in CSS pixels from the
 * element's top left, whatever the device pixel ratio or the iframe's scale.
 */
export async function screenshotPixels(
  element: Element,
): Promise<(x: number, y: number) => Rgb> {
  const base64 = await page.screenshot({ element, save: false });
  const image = new Image();

  image.src = `data:image/png;base64,${base64}`;
  await image.decode();

  const canvas = document.createElement('canvas');

  canvas.width = image.width;
  canvas.height = image.height;

  const context = canvas.getContext('2d', { willReadFrequently: true })!;

  context.drawImage(image, 0, 0);

  const scale = image.width / element.getBoundingClientRect().width;

  return (x, y) => {
    const [r, g, b] = context.getImageData(
      Math.floor(x * scale),
      Math.floor(y * scale),
      1,
      1,
    ).data;

    return [r, g, b];
  };
}

/**
 * Any computed color string as sRGB bytes. A canvas does the parsing, so
 * `oklch()` works: the palette's colors compute in it.
 */
export function rgbOf(color: string): Rgb {
  const context = document.createElement('canvas').getContext('2d')!;

  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);

  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;

  return [r, g, b];
}

/** The largest difference between two colors in any one channel. */
export function colorDistance(a: Rgb, b: Rgb): number {
  return Math.max(...a.map((channel, index) => Math.abs(channel - b[index])));
}
