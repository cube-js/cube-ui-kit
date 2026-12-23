import { useState } from 'react';

/**
 * Returns the first `object` it was given until one of `parts` changes. For an
 * object made anew on every render whose other data is read through getters,
 * so an old one answers as a new one would.
 *
 * A part must keep its identity while nothing changes: one made in the render
 * that calls this hook is always new, and React then stops the render as an
 * endless loop.
 */
export function useHeldObject<T>(object: T, parts: readonly unknown[]): T {
  const [held, setHeld] = useState({ object, parts });

  if (
    parts.length === held.parts.length &&
    parts.every((part, index) => Object.is(part, held.parts[index]))
  ) {
    return held.object;
  }

  setHeld({ object, parts });

  return object;
}
