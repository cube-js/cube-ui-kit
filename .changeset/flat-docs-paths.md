---
'@cube-dev/ui-kit': patch
---

The packaged docs for coding agents drop the category folder: a component's page is now `docs/components/<Name>.md`, such as `docs/components/Button.md`, and `docs/llms.txt` lists every page under its Storybook section, as before. The harness now loads UI Kit's Tasty setup from `dist/components/Root/Root.js`. Imports from `@cube-dev/ui-kit` are unchanged.
