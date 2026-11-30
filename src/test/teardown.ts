import { cleanup } from '@testing-library/react';

const DIALOG_TRIGGER_UNMOUNTED =
  'CubeUIKit: A DialogTrigger unmounted while open';

let isTearingDown = false;

/**
 * Unmounts every tree a test rendered, as Testing Library's `cleanup()` does.
 *
 * A dialog left open goes with its tree, which is not the conditional unmount
 * DialogTrigger warns about, so `setup.ts` drops that warning while this runs.
 * `setup.ts` calls it after each test; call it instead of `cleanup()` to tear
 * down mid-test.
 */
export function teardown() {
  isTearingDown = true;

  try {
    cleanup();
  } finally {
    isTearingDown = false;
  }
}

/** Whether a warning is DialogTrigger's, printed while `teardown()` runs. */
export function isTeardownWarning(message: string) {
  return isTearingDown && message.startsWith(DIALOG_TRIGGER_UNMOUNTED);
}
