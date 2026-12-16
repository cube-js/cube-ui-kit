---
"@cube-dev/ui-kit": patch
---

Takes Tasty 3.25.0 and Glaze 3.5.1. In Tasty: `gap: '1x 2x'` on a block no longer renders an invalid `margin-bottom`, `rowGap` and `columnGap` render with `gap` in one declaration, a state map with several width ranges renders one merged range per rule, and `isDisabled`, `isHidden` and `isChecked` also reach a component passed as `as`. The `className`, `style`, `theme`, `mods` and `tokens` options of `tasty({ … })` now apply, under the instance's own.

For coding agents: Tasty's and Glaze's harness tools now run each package's own command, so they need `@harnesspm/cli` 0.24.0 or later. Tasty adds `tasty:config` and `tasty:config-sync`. UI Kit's patch of Tasty's rule says that both take UI Kit's `--setup`, and that `tasty:config-sync` reports UI Kit's tokens and typography presets as not defined at runtime, because `<Root>` sets them: keep them.
