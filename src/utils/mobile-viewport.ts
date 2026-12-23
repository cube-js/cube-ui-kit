/** The width below which UI Kit's `@mobile` state applies, in pixels. */
const MOBILE_WIDTH = 920;

/** The `@mobile` state that `Root` registers for styles. */
export const MOBILE_STATE = `@media(w < ${MOBILE_WIDTH}px)`;

/**
 * Whether `@mobile` applies now, for a component that decides on it in code.
 * Read once, it follows no later resize. jsdom has no `matchMedia`.
 */
export function isMobileViewport(): boolean {
  return window.matchMedia?.(`(width < ${MOBILE_WIDTH}px)`)?.matches ?? false;
}
