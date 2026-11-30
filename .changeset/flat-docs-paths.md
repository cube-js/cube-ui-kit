---
'@cube-dev/ui-kit': minor
---

The packaged docs for coding agents drop the category folder: a component's page is now `docs/components/<Name>.md`, such as `docs/components/Button.md`, and `docs/llms.txt` now groups the pages by their Storybook section (Getting Started, Actions, Forms, …) rather than by folder. The harness now loads UI Kit's Tasty setup from `dist/components/Root/Root.js`. Imports from `@cube-dev/ui-kit` are unchanged.
