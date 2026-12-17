## Checking styles

- To see the CSS that styles produce with UI Kit's units, presets and states, run `tasty:styles '<json>' --setup @cube-dev/ui-kit/dist/components/Root/Root.js`, plus `--setup <file>` for each module of your app that calls `configure()`. In a monorepo, run it from the package whose styles you check.
- `tasty:config` and `tasty:config-sync` take the same `--setup`. UI Kit sets its tokens and typography presets in `<Root>`, not in `configure()`, so `tasty:config` lists only its states and recipes, and `tasty:config-sync` reports its tokens and presets as not defined at runtime: keep them. Find colors and presets as the UI Kit rule says, and other tokens in its Usage guide.
