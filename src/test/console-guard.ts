/**
 * Fails a test that prints to `console.warn` or `console.error`.
 *
 * A green run prints no warnings or errors, so a new warning is a failure
 * someone reads rather than one more line among hundreds. Fix the cause. A test that
 * triggers a warning on purpose stubs it and asserts it: see "Console Output"
 * in `docs/rules/tests.md`.
 *
 * It loads first in the jsdom, browser and package projects, so their setups
 * install their filters on top of it and what they drop never gets here. It
 * runs in Chromium too, so it formats messages itself rather than with
 * `node:util`. `pnpm probe` and `pnpm probe:browser` leave it out: a probe
 * shows what a snippet warns about instead of failing on it.
 */
const printed: string[] = [];

/** A message as the console prints it: `%s`-style tokens filled in. */
function format(...args: unknown[]) {
  const [first, ...rest] = args;

  if (typeof first !== 'string') return args.map(show).join(' ');

  const message = first.replace(/%[sdifoOc%]/g, (token) => {
    if (token === '%%') return '%';
    if (!rest.length) return token;

    const value = rest.shift();

    return token === '%c' ? '' : show(value);
  });

  return [message, ...rest.map(show)].join(' ');
}

function show(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'function') return `[Function ${value.name}]`;
  if (value instanceof Error) return value.stack ?? value.message;
  if (typeof value !== 'object' || value === null) return String(value);

  const prototype = Object.getPrototypeOf(value);

  // A DOM node or a class instance: its name says more than its fields. An
  // object with no prototype is plain data, and has no `toString()` either.
  if (
    prototype !== Object.prototype &&
    prototype !== null &&
    !Array.isArray(value)
  ) {
    return String(value);
  }

  try {
    return JSON.stringify(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
}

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
  const original = console[method];

  console[method] = (...args: unknown[]) => {
    printed.push(`console.${method}: ${format(...args)}\n${printedFrom()}`);
    original.call(console, ...args);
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
