import { defineConfig } from 'vitest/config';

// The phase 4 gate: no DOM, React, Root, or shared UI test setup.
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    // The main suite runs these specs too, with the same limit.
    testTimeout: 15_000,
    include: ['src/components/Form/engine/**/*.test.ts'],
  },
});
