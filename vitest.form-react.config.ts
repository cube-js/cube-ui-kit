import { mergeConfig } from 'vitest/config';

import config from './vitest.config';

// Run the same adapter contract against the installed React version in CI.
// The `form-spec` kind in `scripts/ci/plan-jobs.mjs` routes these specs to the
// CI job that runs them: change it with `include`.
export default mergeConfig(config, {
  test: {
    include: ['src/components/Form/modern/**/*.test.tsx'],
    maxWorkers: 2,
  },
});
