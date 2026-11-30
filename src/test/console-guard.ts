import { format } from 'node:util';

/**
 * Fails a test that prints to `console.warn` or `console.error`.
 *
 * A green run prints no warnings or errors, so a new warning is a failure
 * someone reads rather than one more line among hundreds. Fix the cause. A test that
 * triggers a warning on purpose stubs it and asserts it: see "Console Output"
 * in `docs/rules/tests.md`.
 *
 * It is the first setup file, so `setup.ts` installs its filters on top of it
 * and what they drop never gets here. `pnpm probe` leaves it out: a probe
 * shows what a snippet warns about instead of failing on it.
 */
const printed: string[] = [];

/** The frames under the console call, so a failure says what printed. */
function printedFrom() {
  return (new Error().stack ?? '')
    .split('\n')
    .slice(1)
    .filter((frame) => !frame.includes('/src/test/'))
    .slice(0, 6)
    .join('\n');
}

for (const method of ['warn', 'error'] as const) {
  const print = console[method];

  console[method] = (...args: unknown[]) => {
    printed.push(`console.${method}: ${format(...args)}\n${printedFrom()}`);
    print.call(console, ...args);
  };
}

function failOnPrinted(when: string) {
  if (!printed.length) return;

  const messages = printed.splice(0);

  throw new Error(
    `${messages.length} unexpected console message(s) ${when}. Fix the cause, or stub and assert the message if the test expects it.\n\n${messages.join('\n\n')}`,
  );
}

// After every `afterEach`, so what the unmount prints counts too.
beforeEach(() => {
  onTestFinished(() =>
    failOnPrinted('during this test, or after the previous one ended'),
  );
});

afterAll(() => failOnPrinted('after the last test in this file'));
