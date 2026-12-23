import { useInsertionEffect, useState } from 'react';

type Handlers<T> = { [K in keyof T]: (...args: any[]) => unknown };

/** Handlers that keep their identity and run whatever `update` gave last. */
function createStableHandlers<T extends Handlers<T>>(initial: T) {
  let latest = initial;

  return {
    update(handlers: T) {
      latest = handlers;
    },
    handlers: Object.fromEntries(
      (Object.keys(initial) as (keyof T)[]).map((name) => [
        name,
        (...args: any[]) => latest[name](...args),
      ]),
    ) as unknown as T,
  };
}

/**
 * One object of event handlers that keeps its identity, and its functions
 * theirs, while each call runs the latest render's code. For handlers handed to
 * memoized children, which keep the ones of the render they last ran in.
 *
 * Never call one while rendering: it runs the previous render's code. The set
 * of handlers is the first render's.
 */
export function useStableHandlers<T extends Handlers<T>>(handlers: T): T {
  const [stable] = useState(() => createStableHandlers(handlers));

  // An insertion effect, so the layout effects of this commit, which move
  // focus, already reach this render's handlers.
  useInsertionEffect(() => {
    stable.update(handlers);
  });

  return stable.handlers;
}
