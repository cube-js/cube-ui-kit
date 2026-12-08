---
"@cube-dev/ui-kit": patch
---

Takes Tasty 3.19.4 and Glaze 3.4.1, whose agent tools now declare their usage: `npx -y @harnesspm/cli help <tool>` shows the arguments and options of `tasty:styles` and every `glaze:*` tool without running it. The `uikit:colors` usage now matches its `--help`, so its help card lists `--format` too.
