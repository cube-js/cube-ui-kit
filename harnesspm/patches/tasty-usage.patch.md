## Checking styles

- To see the CSS that styles produce, run `pnpm probe styles '<json>'`. It loads `configure()` and the states from `src/components/Root/Root.tsx`, and the palette from `src/`. `docs/rules/probe.md` has the other modes.
- `tasty:styles`, `tasty:config` and `tasty:config-sync` can't import `src/`: with UI Kit's `--setup` they read the build in `dist/`, which is missing or out of date while you work here. The names UI Kit defines are in `tasty.config.ts`, with its runtime names in `tasty.config.generated.ts`, which `pnpm generate:tasty-config` writes, and in `src/tasty.config.ts`. `pnpm test` checks them, not `tasty:config-sync`.
