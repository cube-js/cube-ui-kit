import type { Styles } from '@tenphi/tasty';

/**
 * When borders are drawn as a `.5px` hairline instead of `1px`.
 *
 * - At 2dppx and up, `.5px` is a whole device pixel, so it renders crisp and
 *   `getComputedStyle` reports `.5px`: `1bw` math matches the drawn border.
 * - Below 2dppx a browser rounds a `.5px` border up to a whole device pixel,
 *   while `calc(1bw)` stays `.5px`. Offsets built from `bw` would drift, so the
 *   border stays `1px` there.
 * - High contrast keeps `1px`: a thinner line is harder to see.
 *
 * The palette folds the stronger hairline border colors in under the same state
 * (see `foldHairlineColors` in `./palette`), so the color always matches the
 * width that is drawn.
 */
export const HAIRLINE_STATE = '@media(resolution >= 2dppx) & !@hc';

/**
 * Base design system tokens.
 * These define the fundamental units and values used throughout the system.
 *
 * Keys use $ prefix for CSS custom properties.
 */
export const BASE_TOKENS: Styles = {
  // Typography base
  /** @deprecated Use preset tokens instead */
  '$font-size': '14px',
  /** @deprecated Use preset tokens instead */
  '$line-height': '20px',

  // Input typography
  '$input-font-size': '14px',
  '$input-line-height': '20px',
  '$input-letter-spacing': '0.02em',

  // Opacity & dimensions
  /** Opacity for disabled elements */
  '$disabled-opacity': '.4',
  /** Base gap unit for spacing (used with `.5x`, `1x`, `2x` etc.) */
  $gap: '8px',
  /** Stroke width for icons */
  '$stroke-width': 1.5,
  /** Width of a field's thick focus ring (used with `ow`) */
  '$outline-width': 'calc(1rem / 16 * 3)',
  /** Gap between a focus outline and its element */
  '$outline-offset': '1px',
  /** Width of a hairline focus or selection ring */
  '$ring-width': '1px',
  /** Hairline gap between adjacent items in a list, menu or action group */
  '$item-gap': '1px',
  /**
   * Border width for bordered elements (used with `bw`): `.5px` on dense screens,
   * `1px` elsewhere and in high contrast. See {@link HAIRLINE_STATE}.
   */
  '$border-width': {
    '': '1px',
    [HAIRLINE_STATE]: '.5px',
  },

  // Border radius
  /** Base border radius (used with `1r`, `2r` etc.) */
  $radius: '6px',
  /** Larger radius using tasty calc: 1r + 0.5x */
  '$large-radius': '(1r + .5x)',
  /** Card border radius */
  '$card-radius': '(1r + .5x)',
  /** Sharp corner for leaf shapes */
  '$sharp-radius': '0px',

  // Misc dimensions
  /**
   * Maximum dialog width (responsive): the viewport less a 4x gutter on each
   * side, or a 2x one on a phone-width screen (up to 700px, the default
   * `mobileViewport` of `DialogTrigger`), where a wider gutter would only
   * waste space. The viewport excludes `$overlay-inset-left`, the space an
   * app's own fixed side chrome takes.
   */
  '$dialog-max-size': {
    '': 'calc(100dvw - var(--overlay-inset-left, 0px) - (8 * var(--gap)))',
    '@media(w <= 700px)':
      'calc(100dvw - var(--overlay-inset-left, 0px) - (4 * var(--gap)))',
  },
  /**
   * Minimum dialog width (responsive).
   *
   * Never wider than `$dialog-max-size`, because CSS resolves `min-width`
   * *after* `max-width`: if this floor can exceed that ceiling, the floor wins
   * and the dialog overflows its own viewport. It did, below ~352px — an
   * Excel/Sheets task pane is 300-350px, so every dialog there rendered 288px
   * wide inside a 236px box.
   */
  '$min-dialog-size': 'min(288px, var(--dialog-max-size))',

  // Transitions
  /** Default transition duration */
  $transition: '80ms',
  /** Transition for disclosure animations */
  '$disclosure-transition': '120ms',
  /** Transition for tab animations */
  '$tab-transition': '120ms',
  /** Transition for fade animations */
  '$fade-transition': '200ms',
  /** Transition for a modal, tray or underlay entering and leaving */
  '$overlay-transition': '250ms',
  /** Transition for an auto-hiding (tiny) scrollbar fading in and out */
  '$scrollbar-transition': '150ms',

  /**
   * Marks an element as carrying the token block. Not a design value — nothing
   * styles against it.
   *
   * `resolveTokenValue()` reads it to answer the one question a computed value
   * cannot: "are the kit's tokens in effect here?" Tasty registers `@property`
   * defaults with real initial values — `--gap` is `8px` off the block, not
   * `0px` — so a token read from outside `<Root>` comes back plausible, and no
   * amount of inspecting the value would tell it from the kit's. This is
   * declared alongside the tokens, so it is present exactly where they are.
   */
  '$tokens-applied': '1',

  // Scrollbar tokens
  '$scrollbar-width': '1.5x',
  '$scrollbar-outline-width': '1ow',
  '$scrollbar-radius': '1.5r',
  // Below WCAG 1.4.11's 3:1 on purpose (about 1.3–1.5:1 on `#surface` and
  // `#surface-2`): the thumb is a filled pill, which stays visible at lower
  // contrast than a stroke. A 3:1 thumb was tried and declined. Every thumb
  // the `scrollbar` style draws reads this token; the `tiny` indicators in
  // Layout and Tabs are drawn apart.
  '#scrollbar-thumb': '#text.2',
  '#scrollbar-outline': '#clear',
  '#scrollbar-bg': '#surface-2',
  '#scrollbar-corner': '#clear',
};
