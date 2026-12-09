export * from './utils';
export * from './render';
// Over Testing Library's own, which `./render` re-exports.
export { act } from './act';

export { renderHook } from '@testing-library/react';
export type { RenderHookOptions } from '@testing-library/react';
