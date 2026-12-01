import { isDevEnv, isDevEnvOrTest } from './is-dev-env';

/**
 * Chromium with a `localStorage` getter that throws, as a sandboxed iframe
 * without `allow-same-origin` or blocked site data makes it. The diagnostics
 * must answer from NODE_ENV, and a module that calls them at import must load.
 */
describe('isDevEnv() with blocked storage', () => {
  const descriptor =
    Object.getOwnPropertyDescriptor(window, 'localStorage') ??
    Object.getOwnPropertyDescriptor(Window.prototype, 'localStorage');

  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });

  afterEach(() => {
    if (descriptor) Object.defineProperty(window, 'localStorage', descriptor);
  });

  it('falls back to NODE_ENV instead of throwing', () => {
    expect(() => window.localStorage).toThrow('blocked');
    expect(isDevEnv()).toBe(false);
    expect(isDevEnvOrTest()).toBe(true);
  });

  it('lets a module that calls it at import load', async () => {
    // FieldWrapper calls `isDevEnv()` at module scope. The query gives a fresh
    // instance, so its module body runs again under the blocked getter.
    const url = '../components/FieldWrapper/FieldWrapper.tsx?blocked-storage';
    const mod = await import(/* @vite-ignore */ url);

    expect(mod.FieldWrapper).toBeDefined();
  });
});
