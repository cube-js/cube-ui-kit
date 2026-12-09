import { act as testingLibraryAct } from '@testing-library/react';

const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

/**
 * Testing Library's `act`, with the act environment kept on until an awaited
 * synchronous callback has settled. Import `act` from here (`src/test`), not
 * from `@testing-library/react` or `react`.
 *
 * Awaiting `act(() => element.focus())` makes React reopen its act queue and
 * flush it in a later task, while Testing Library turns the environment back
 * off as soon as the callback returns. The browser suite runs with the
 * environment off outside `act()` (`setup.browser.ts`), so an update a scroll,
 * an observer or a frame made in that task printed "not configured to support
 * act(...)", or didn't, depending on timing. In jsdom the environment is
 * always on, and this changes nothing.
 */
export const act = ((callback: () => unknown) => {
  const previous = environment.IS_REACT_ACT_ENVIRONMENT;
  const result = testingLibraryAct(callback) as PromiseLike<unknown>;

  return {
    then(resolve: (value: unknown) => void, reject: (error: unknown) => void) {
      environment.IS_REACT_ACT_ENVIRONMENT = true;

      result.then(
        (value) => {
          environment.IS_REACT_ACT_ENVIRONMENT = previous;
          resolve(value);
        },
        (error) => {
          environment.IS_REACT_ACT_ENVIRONMENT = previous;
          reject(error);
        },
      );
    },
  };
}) as typeof testingLibraryAct;
