// First, like the jsdom and browser suites: a test that prints fails.
import '../src/test/console-guard';
import '@testing-library/jest-dom/vitest';

import { cleanup, configure } from '@testing-library/react';

configure({ testIdAttribute: 'data-qa' });
afterEach(cleanup);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
