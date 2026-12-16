---
"@cube-dev/ui-kit": patch
---

For coding agents: Tasty's and Glaze's harness tools now run each package's own command, so they need `@harnesspm/cli` 0.24.0 or later. An older one skips them with a warning. Tasty adds `tasty:config` and `tasty:config-sync`, and its rule now tells agents to use only the names `tasty:config` lists. UI Kit sets its tokens and typography presets in `<Root>`, not in `configure()`, so with UI Kit's `--setup`, `tasty:config` lists only UI Kit's states and recipes, and `tasty:config-sync` reports UI Kit's tokens and presets as not defined at runtime. UI Kit's patch of Tasty's "Checking styles" says both tools take that `--setup` and that those names stay. An app that replaces "Checking styles" with a patch of its own, as Cube Cloud does, should carry that bullet (the last one in `harness/dev.harnesspm/patches/tasty-usage.patch.md`) into it.
