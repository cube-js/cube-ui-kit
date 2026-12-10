import { cleanup } from '@testing-library/react';

const DIALOG_TRIGGER_UNMOUNTED =
  'CubeUIKit: A DialogTrigger unmounted while open';

/**
 * Unmounts every tree a test rendered, as Testing Library's `cleanup()` does.
 *
 * A dialog left open goes with its tree, which is not the conditional unmount
 * DialogTrigger warns about, so that warning is dropped while this runs. Both
 * setups call it after each test; call it instead of `cleanup()` to tear down
 * mid-test.
 */
export function teardown() {
  const warn = console.warn;

  console.warn = (...args: unknown[]) => {
    const [message] = args;

    if (
      typeof message === 'string' &&
      message.startsWith(DIALOG_TRIGGER_UNMOUNTED)
    ) {
      return;
    }

    warn.call(console, ...args);
  };

  try {
    cleanup();
  } finally {
    console.warn = warn;
  }
}
