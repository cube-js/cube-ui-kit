# AI Agent Reference — Cube UI Kit

Entry point for AI agents working on `@cube-dev/ui-kit`.

- **Package:** `@cube-dev/ui-kit`
- **Repository:** [cube-js/cube-ui-kit](https://github.com/cube-js/cube-ui-kit)
- **Storybook:** [cube-ui-kit.vercel.app](https://cube-ui-kit.vercel.app/)
- **Styling engine:** [Tasty](https://github.com/tenphi/tasty) (`@tenphi/tasty`)
- **Palette engine:** [Glaze](https://github.com/tenphi/glaze) (`@tenphi/glaze`)

> **Maintenance note:** The design-system reference (tokens, presets, colors, modifiers, state syntax, form system, icons) lives in `src/stories/Usage.docs.mdx` (Storybook → **Getting Started / Usage**). The component creation guide lives in `src/stories/CreateComponent.docs.mdx` (**Getting Started / Create Component**). Update these whenever you add components, change the API surface, or modify tokens/presets.

## Before You Start

**Run this at the start of every task, before reading code, running tests, or trusting any type error:**

```bash
pnpm install && pnpm rebuild esbuild
```

**In a Claude Code cloud session, read [Claude Code cloud sessions](docs/rules/commands.md#claude-code-cloud-sessions) first.** The default Node can be too old there, Playwright may not find the browser, and most `gh pr` and `gh issue` commands are refused.

A working copy can sit idle across dependency bumps, and a cloud session starts from an older snapshot of its environment, so `node_modules` may not match `pnpm-lock.yaml`. A stale tree does not fail loudly — it silently inverts results. Tests pass locally and fail on CI (or the reverse), and `tsc` reports errors that do not exist on the pinned version. Anything you conclude from a stale tree is unreliable, including the conclusion that a failure is "pre-existing".

When local results and CI disagree, suspect the dependency tree first. Compare the installed version against the lockfile before theorising about anything else:

```bash
pnpm list @tenphi/tasty @tenphi/glaze
```

## This Repository Is Public

Anyone can read its code, comments, docs, changesets, commit messages, branch names, PRs, stories and screenshots, and the history keeps what you delete later.

- **Never name a customer** in any of them. A tenant's name or address names the customer too.
- **Also keep out** customers' data, credentials, the company's unpublished metrics and plans, and personal information about people. Use made-up data in stories and screenshots.
- **Write down everything else that helps the next reader:** a customer's problem without the name, an error tracker's issue ID, a call site in Cloud.
- **A customer's name that is public already:** tell the person you work for where it is, and don't repeat it in an issue or a PR.

## Rules

Project-specific working rules for AI agents. Not published with the package.

- [react-compiler.md](docs/rules/react-compiler.md) — React 19, callbacks, Effect Events, memoization and lifecycle ownership
- [coding.md](docs/rules/coding.md) — development flow, code style, **file names**, **import rules**, styling that keeps components customizable, inline `style` and Tasty lint rules, Markdown formatting, knowledge maintenance
- [decisions.md](docs/rules/decisions.md) — product and design questions the maintainers already answered, such as what is out of scope. Read it before you triage or file an issue, plan a change or ask a question it may settle, and add a decision that will apply again
- [entropy.md](docs/rules/entropy.md) — proportional complexity in code, public APIs, consumer usage and UX; Entropy review and developer exceptions
- [input-components.md](docs/rules/input-components.md) — form-attachable input components (`useFieldProps`, validation props, `wrapWithField`). Read it before you add or change an input component, its field parts (`FieldWrapper`, `Label`, `ValidationIndicator`) or the field helpers it uses (`utils/field-*.ts`, `utils/wrap-with-field.tsx`)
- [storybook.md](docs/rules/storybook.md) — `.stories.tsx` and `.docs.mdx` authoring. Read it before you add a feature or add or change a story: every new feature shows in a story (a new one or an extended one), an interaction-only state needs a `play` function, a story must earn its Chromatic snapshot, and a new story must pass axe-core
- [documentation.md](docs/rules/documentation.md) — `.docs.mdx` structure + update flow
- [tests.md](docs/rules/tests.md) — Vitest + React Testing Library patterns
- [probe.md](docs/rules/probe.md) — `pnpm probe`: inspecting the HTML, CSS and tokens a render actually produces
- [screen-reader.md](docs/rules/screen-reader.md) — the virtual screen reader: `pnpm probe render --sr` and the spec helpers, with the limits that make a silence the simulator's rather than the component's
- [commands.md](docs/rules/commands.md) — the commands not under [Commands](#commands), GitHub through `gh`, the environment (Node, pnpm, the two TypeScripts, Git hooks) and Claude Code cloud sessions. Read it before you run one of those commands or a `gh` command, change the toolchain, or work in a cloud session
- [commit-changes.md](docs/rules/commit-changes.md) — commit message convention
- [linear.md](docs/rules/linear.md) — Linear issues and PR bodies. Read it before you read an issue for a task, name a branch, open or update a PR, or change a Linear issue or its documents: a PR names its issues as `Part of <issue ID>`, never in its title or branch name
- [ci.md](docs/rules/ci.md) — which CI jobs a PR runs, and the bundle-size gate. Read it before you change a workflow, the job planner or a bundle baseline, or when a job fails or is skipped
- [eslint-plugin.md](docs/rules/eslint-plugin.md) — the shipped lint rule + the defaults registry it checks against
- [harness.md](docs/rules/harness.md) — the harness UI Kit ships for consumers' coding agents, and harnesspm in this repo. Read it before you change `harness/`, `harnesspm.json` or `harnesspm/patches/`
- [review.md](docs/rules/review.md) — shared UI Kit review checklist, scope and verification; the local `ui-review` skill reads this file

## Entropy rule

Every task follows the [Entropy rule](docs/rules/entropy.md): added complexity must serve validated requirements and remain proportional to the capability delivered. Prefer safe simplification in the affected area, and consider the burden on component maintainers, consumers and end users together. Record any developer-accepted exception with its reason and scope. Every UI Kit review includes an Entropy review and reports the entropy change level in the affected context.

## Browser Support and Web Platform Guidance

**Browser Support:** the latest 3 major versions of Chrome, Firefox and Safari, iOS Safari included (`browserslist` in `package.json`). A feature all of them support needs no fallback or polyfill; for anything newer, use the fallback its guide recommends.

The [`modern-web-guidance`](.claude/skills/modern-web-guidance/SKILL.md) skill (Chrome's web platform guides: its `SKILL.md` is copied from the npm package, and the guides load at run time) is guidance, not rules. UI Kit is built on React Aria and does many things differently, so React Aria stays the target and reference for semantics, focus, keyboard, overlays and positioning. Where a guide prescribes a native primitive React Aria already covers (`<dialog>` and `showModal()`, the `popover` attribute, `commandfor` and `interestfor`, CSS anchor positioning for overlay placement, a customizable `<select>`), follow React Aria and skip that advice; drop a `legacy-scan` finding whose fix would replace React Aria behavior for the same reason. Departing from React Aria takes a maintainer's decision in its own issue, never a drive-by in another fix.

Use the guides where they don't conflict: CSS layout, animation, color, scrollbars, typography and performance, with their CSS written as Tasty styles (`@starting`, `@supports(…)`, `@(…)` container states) and their colors as UI Kit's Glaze tokens, which already carry the dark and high-contrast schemes. When the CLI reports the skill out of date, replace `SKILL.md` with the package's current copy, unchanged.

## Changesets

When making code changes that affect end users or the public API, **always add a new changeset or update an existing one** in [`.changeset/`](.changeset/) as part of the same task. Do not wait to be asked.

- Prefer updating an existing open changeset that already covers the same work/PR; otherwise add a new `.md` file.
- Use `patch` for bug fixes and small changes; `minor` for new features and noticeable breaking changes.
- Keep the summary concise and user-focused (`"@cube-dev/ui-kit": patch|minor` frontmatter).
- Skip changesets for docs-only, test-only, Storybook-only, or internal tooling that does not affect package consumers. Also skip fixes for issues introduced and resolved within the same PR.
- Add changeset manually (no CLI) — full guidelines: [`.cursor/commands/add-changeset.md`](.cursor/commands/add-changeset.md).
- Write the summary unwrapped: one paragraph is one line, like every other Markdown file here (see [Markdown rules](docs/rules/coding.md#markdown-rules)).

## Imports: Reach Past the Barrel

Inside `src/`, import the file that defines a thing rather than the barrel that re-exports it: `from '../ItemButton/ItemButton'`, not `from '../..'`. Same component either way, but the package root also drags the whole library into the graph. Three things read that graph — Chromatic's TurboSnap (which cannot scope a build around anything reachable from `<Root>`, so a barrel there costs a full 1000-snapshot rebuild), consumers' tree-shaking, and module init order around `Root`'s module-scope `configure()`. Lint enforces it: `repo/no-barrel-import` rejects a relative import that resolves to an `index.ts`, and `import/no-cycle` rejects an import cycle. `import type` is exempt, a story may import a component's own entry for its compound API (`Button.Group`), and `index.ts` files and specs are exempt. `node scripts/chromatic-report.mjs --trace <file>` prices a change before you make it. Full rules: [coding.md](docs/rules/coding.md#imports).

## React Compiler: Skip Manual Memoization

The build compiles runtime source with React Compiler 1.0.0 targeting React 19, using the native `react/compiler-runtime`. Consumers require React and React DOM 19.3 or newer. Write plain derived values and ordinary handlers; use local `useEffectEvent` callbacks for effect-owned work and retain `useEvent` only for a demonstrated retained-reference contract. Manual memoization does not own a permanent per-mount lifetime. Follow the canonical [React Compiler and callback rules](docs/rules/react-compiler.md).

Run `pnpm diagnostics:compiler` and `pnpm diagnostics:hooks --check` after touching runtime source. Both ratchets reject regressions; every module adopting Effect Events also passes strict official hook/dependency rules without inline suppressions. Ratchet only verified improvements and review the baseline diff. Keep compiled and uncompiled behavior correct.

## Styling: Keep Components Customizable

A consumer customizes an element by passing `styles` (or style props) to it, and every styling fix must leave that working. So fix an element in the component that owns it, with a named state in its own `styles`, a slot style, a custom property, a prop or a mod. Never fix it from a parent: no sub-element selector aimed at an element the parent does not render, no blanket reset on another component's children, no selector built to outrank another component's rule. **Never start a `:has()` with `~`**: jsdom before 27 throws on it, and consumers still run one. Read [the full rule](docs/rules/coding.md#styling-keep-components-customizable) before you change a component's styles.

## Inspecting Rendered HTML & CSS — `pnpm probe`

Answering "what CSS does this actually produce?" is one call, not a throwaway vitest spec: `pnpm probe styles '{"fill":"#purple"}'` (also `tokens`, `render`, `globals`). It loads the real config — the `configure()` and `setGlobalPredefinedStates()` from `src/components/Root/Root.tsx` and the live Glaze palette. **Never verify a style through `node -e "import {renderStyles} from '@tenphi/tasty'"`** — that path loads none of it, so units, recipes, presets and tokens go unresolved and the output looks authoritative while being wrong.

Use it as freely as you like, either tier: it is a throwaway question-answering tool, so nothing here needs justifying. It is also the honest way to check a styling claim before you write it into a doc or a review. `pnpm probe:browser` adds the four things jsdom cannot do — computed values, geometry, pointer behaviour, screenshots — at the cost of a browser binary and a slower start.

**Read [`docs/rules/probe.md`](docs/rules/probe.md)** for the modes, the jsdom blind spots that make an answer jsdom's rather than the truth, the one-time `pnpm exec playwright install chromium`, and how the `*.browser.test.tsx` suite differs (that one _is_ in CI, and the probe's freedom does not extend to it).

The DOM helpers behind it live in `src/probe/` and ship as the `@cube-dev/ui-kit/probe` entry, which Cube Cloud's own `yarn probe` imports. Changing them is a change to published API.

## Hearing What a Screen Reader Says

"What does a screen reader announce here?" is one call: `pnpm probe render --sr`, on either tier. It reads the page with [`@guidepup/virtual-screen-reader`](https://www.guidepup.dev/docs/virtual) and prints each phrase — `button, Save`, `checkbox, Accept, not checked`, `polite: Added two`. A snippet that exports `play({ reader, screen, userEvent, waitFor, within })` drives keys and focus first, and `--sr` then prints what was said during `play` as well. Use it before you claim or fix anything about names, descriptions, states, reading order, modal containment or announcements.

In specs, use `startScreenReader()` / `readWithScreenReader()` from `src/test/screen-reader.ts`, imported by path. **Never call the package's `virtual.start()` directly**: it is a singleton whose unstopped sessions keep writing into later specs' logs. It is a simulator with blind spots — an inserted `role="alert"` is silent, and `press()` re-focuses the element under its cursor — so **read [`docs/rules/screen-reader.md`](docs/rules/screen-reader.md)** before trusting a silence, and confirm a new pattern with VoiceOver or NVDA.

## Project Structure

```
src/
├── components/        # One folder per component: Button/, Form/, Menu/, …
├── hooks/             # Hooks no one component owns (useEvent, useOverlayPosition, …)
├── utils/             # Helpers no one component owns (field layout, wrapWithField, …)
├── providers/         # Contexts and providers no one component owns
├── themes/            # Theme data (item themes)
├── types/             # Shared types (FieldBaseProps, FormBaseProps, FieldCoreProps)
├── icons/             # 130+ icon components
├── tokens/            # Design tokens (colors, typography, spacing, sizes, shadows, layout)
├── stories/           # Storybook guides and shared story helpers
├── tasty-augment.d.ts # TypeScript module augmentation for tasty
└── index.ts           # Public barrel export
```

Each component lives in `src/components/{ComponentName}/`, with no category folder, and ships `ComponentName.tsx`, `.stories.tsx`, `.docs.mdx` and `.test.tsx`. It has an `index.ts` only to assemble a compound or group several public files. Storybook titles keep the category (`Actions/Button`). A file is named in PascalCase when its main export is a component, class or provider (a context included), and in kebab-case otherwise (`use-toast.tsx`, `parse-date.ts`). `repo/filename-case` checks the case; see [coding.md](docs/rules/coding.md#files) for folders and the rest.

## Commands

The everyday commands. The others, from Chromatic and bundle size to the diagnostics and consumer checks, are in [commands.md](docs/rules/commands.md).

- `pnpm storybook` — start Storybook on port 6060
- `pnpm build` — build library (`tsdown`, unbundled ESM)
- `pnpm test` — run all tests (Vitest); `pnpm test ComponentName` runs only the test files whose path contains it, and `-u` updates snapshots. Never put `--` before them: pnpm passes it on to Vitest, which ignores every argument after it and runs the whole suite
- `pnpm test:changed` — run source tests affected by changes since the merge base with `origin/main`, including local edits and untracked files. Use `--base <ref>` to compare with another branch or commit, and pass Vitest options after `--`. See [CI](docs/rules/ci.md#ci-run-what-a-change-can-affect) for full-suite fallbacks.
- `pnpm test:once` — the full `pnpm test` (no test arguments), skipped when this exact tree is the last one that passed it in this worktree: a clean working tree (no changes, no untracked files, no tracked file written during that run) with the same Node, install and test environment (`KEYED_ENV` in the script; a test that reads another environment variable adds it there). It never selects tests by changed files. See [`scripts/test-once.mjs`](scripts/test-once.mjs)
- `pnpm probe` — print the HTML, CSS or tokens a snippet actually produces, with the real config loaded. `pnpm probe:browser` for computed values, geometry and screenshots; `render --sr` for what a screen reader says. See [Inspecting Rendered HTML & CSS](#inspecting-rendered-html--css--pnpm-probe) and [Hearing What a Screen Reader Says](#hearing-what-a-screen-reader-says)
- `pnpm fix` — lint + format (Oxlint + Prettier)
- `pnpm audit-docs` — audit component API ↔ docs ↔ argTypes sync. Options: `--component=Name`, `--fix-stories`, `--fix-docs`, `--json`, `--verbose`, `--all-props`. **Run after changing a component's API or adding a new component.**
- `pnpm audit-defaults` — regenerate the lint plugin's defaults registry (`src/eslint-plugin/defaults.generated.ts`). **Run whenever you change a default prop value.** `pnpm test` fails until the registry matches what the components actually render — see [eslint-plugin.md](docs/rules/eslint-plugin.md).
- `pnpm generate:tasty-config` — regenerate `tasty.config.generated.ts`: the tokens, state aliases, presets and recipes the published `tasty.config.ts` lists for consumers' lint. **Run whenever you add, rename or remove one.** `pnpm test` fails until the file matches the runtime — see [coding.md](docs/rules/coding.md#tasty-lint-rules).

## Tasty and Glaze Documentation

The docs of the installed Tasty and Glaze come through harnesspm, as they do for consumers. Their indexes are in the harnesspm block at the end of this file, and `pnpm install` rewrites them for the pinned versions. harnesspm copies them into `.harnesspm/docs/`, where a search from the repository root finds them.

- **Tasty:** [`llms.txt`](.harnesspm/docs/tasty/llms.txt). Read its style rules (`agent/style.md`) before you write or review styles, then the page the task needs; `agent/reference.md` lists the full reference. UI Kit ships neither build-time extraction nor SSR.
- **Glaze:** [`llms.txt`](.harnesspm/docs/glaze/llms.txt). Read it when you work on color tokens, theme generation or contrast tuning: Glaze powers `src/tokens/palette.ts`. Start with the color rules (`agent/colors.md`), then "Dark mode" and "High contrast".

## Stack

- **Styling:** `@tenphi/tasty` (declarative token-aware CSS-in-JS)
- **Accessibility:** `react-aria` + `react-stately`
- **Icons:** `@tabler/icons-react` + custom icons in `src/icons/`
- **Testing:** Vitest + React Testing Library + Chromatic
- **Build:** React Compiler → tsdown (unbundled ESM, `es2022`). See [`scripts/compiler/README.md`](scripts/compiler/README.md) for the shared transform, coverage baseline, and compiled/uncompiled packaged-consumer tests. Review baseline changes explicitly; a successful build with known bailouts does not mean every function is optimized.
- **Storybook:** v10 (`@storybook/react-vite`)
- **React:** React and React DOM 19.3+ supported

## Creating Components

See `src/stories/CreateComponent.docs.mdx` (Storybook → **Getting Started / Create Component**) for the full guide: `styleProps` vs `extractStyles`, `filterBaseProps`, modifiers, sub-elements, React Aria integration, variants, `useEvent`, and complete examples.

## Design System Reference

See `src/stories/Usage.docs.mdx` (Storybook → **Getting Started / Usage**) for units, base/spacing/size/shadow/layout tokens, color tokens, typography presets, themes, recipes, modifiers, state syntax, icons, and the form system.

## i18n

Full rules in [`src/i18n/README.md`](src/i18n/README.md). The short version:

- **Scope: strings a component renders.** Anything the component itself puts in front of a user — visible text, `aria-label`, `aria-roledescription`, live-region announcements, `title` — goes through `useI18n()`: `t('component.key', 'English default')`. The inline English stays as a belt-and-braces fallback.
- **Not for stories, docs, or tests.** Storybook stories, `.docs.mdx`, and specs are demo and fixture copy, not product UI. Use plain literals there — a locale key that exists only to feed a story is noise in twelve files, and a test that reads its expectation from the bundle asserts nothing about the string.
- **Component props that expose a label stay overrides** that win over the translated default: `emptyLabel = t('...', 'No items')`.
- **All 12 locales, every time.** `en-US` is the source of truth; `locale-parity.test.ts` fails CI if any locale's key set or `{{interpolation}}` tokens diverge. Interpolation is `{{double}}` braces with no ICU, so plurals need separate keys rather than a plural rule.
- **If a string doubles as a DOM selector**, build the selector from the same `t(...)` value so the two cannot drift when the language changes.

## TypeScript & Exports

- **Module augmentation:** `src/tasty-augment.d.ts` extends `@tenphi/tasty` with project-specific color tokens, preset names, and theme names.
- **Props naming:** `Cube{ComponentName}Props`. Extend `BaseProps`/`AllBaseProps` from `@tenphi/tasty`; mix in style-prop interfaces (`ContainerStyleProps`, `OuterStyleProps`, `ColorStyleProps`, …) as needed. Field-level inputs take `FieldLayoutStyleProps` only ([input-components.md §1](docs/rules/input-components.md)). Form types live in `src/types/`.
- **Barrel exports:** everything re-exports through `src/index.ts`, which imports each defining file, or a component's `index.ts` where it has one.
- **Form:** follow [`form-guide.md`](src/components/Form/form-guide.md). Every `<Form>` takes a controller from `Form.useController()`, use selectors for rendering, and preserve inline callback/rule inference in built-consumer fixtures. Path types resolve the supplied path only; do not introduce a recursive enumeration of all model paths.
- **Compound components:** `Object.assign(Button, { Group: ButtonGroup, Split: ButtonSplit })`.
- **Tasty re-exports:** only types are re-exported. Runtime imports (`tasty`, `extractStyles`, `filterBaseProps`) come directly from `@tenphi/tasty`.
- **React Aria props are checked.** Adobe's consolidated packages resolve their types even with `preserveSymlinks`. Omit locally owned props before mixing Aria interfaces with Tasty or Form interfaces: native `form`/`name` differ from UI Kit's controller/path props, and Aria's validation messages differ from field messages. Pass the normalized `useFieldProps` result to native hooks. Upgrade the Adobe dependency family together so scoped compatibility packages and monolithic packages share overlay and i18n contexts.

## Testing

- **Helpers:** `renderWithRoot` (wraps with `<Root>`), `renderWithForm` (returns `{ formInstance, ...renderResult }`).
- **QA selectors:** `qa` prop → `data-qa` attribute → `screen.getByTestId('name')` (`testIdAttribute` is configured to `data-qa`).
- **Tasty snapshots:** `toMatchTastySnapshot()` captures markup + CSS together.
- **Not every question needs a spec.** If you only want to _see_ what something renders, run [`pnpm probe`](#inspecting-rendered-html--css--pnpm-probe) instead of writing a spec to delete afterwards.
- **Screen reader:** `startScreenReader()` / `readWithScreenReader()` from `src/test/screen-reader.ts` assert what a user hears. See [Hearing What a Screen Reader Says](#hearing-what-a-screen-reader-says).
- **Console output:** a green run prints no warnings or errors. An unexpected `console.warn` or `console.error` fails the test: fix the cause, or stub and assert it ([Console Output](docs/rules/tests.md#console-output)).
- Patterns: see [docs/rules/tests.md](docs/rules/tests.md).

<!-- BEGIN:harnesspm — generated by `harnesspm sync`. Do not edit. To change a rule, run `npx -y @harnesspm/cli why <ID>`. -->

- Every package of this harness: `npx -y @harnesspm/cli help`. A package's rules and tools in full: `npx -y @harnesspm/cli help <package>`.
- Run a tool: `npx -y @harnesspm/cli run <tool> [args]`. Its options: `npx -y @harnesspm/cli help <tool>`.
- From outside this folder, add `-C <path to this folder>` before `help` or `run`.

## @harnesspm/cli

- Always-on rule: Files generated by harnesspm — Never edit outputs, Run sync after a change. Read it with `help @harnesspm/cli` (harnesspm:rules/generated-files)
- When editing `harnesspm.json`, `harnesspm.local.json`, `harness/**`, read node_modules/.harnesspm/pkgs/@harnesspm/cli/harness/dev.harnesspm/rules/harnesspm-config.md — How to change harnesspm configuration and harness files safely (harnesspm:rules/harnesspm-config)
- Docs: .harnesspm/docs/harnesspm/llms.txt (harnesspm:docs)

## @tenphi/eslint-plugin-tasty

- Always-on rule: Linting Tasty styles — After you change styles, Exceptions. Read it with `help @tenphi/eslint-plugin-tasty` (tasty-lint:rules/usage)
- Docs: .harnesspm/docs/tasty-lint/llms.txt (tasty-lint:docs)
- Tool: `tasty-lint:check` — Lint files or folders with only the tasty/* rules, as the project's Oxlint or ESLint config sets them (else the recommended preset, or --strict), and print each problem with its rule's page (tasty-lint:scripts/check)
- Edit files with your file tools, not shell commands such as `sed`, so the hook that checks each edit runs (tasty-lint:hooks/check-edit)

## @tenphi/glaze

- Always-on rule: Glaze colors — Where colors come from, Checking a theme, Colors at runtime. Read it with `help @tenphi/glaze` (glaze:rules/colors)
- Docs: .harnesspm/docs/glaze/llms.txt (glaze:docs)
- Tool: `glaze:inspect` — Resolve a theme or palette in light, dark and high contrast, and check every contrast floor (filter with --color, --theme) (glaze:scripts/inspect)
- Tool: `glaze:color` — Resolve one color without a theme: its values and tone in light, dark and high contrast, and its contrast on a --base (over a --backdrop when the base is translucent) (glaze:scripts/color)
- Tool: `glaze:contrast` — Measure the WCAG and APCA contrast of a text color on a background (glaze:scripts/contrast)
- Tool: `glaze:audit` — Find color math written by hand (luminance, WCAG ratios, sRGB gamma, compositing, hex, color regexes) in files or folders, and name the Glaze API that replaces each (glaze:scripts/audit)

## @tenphi/tasty

- Always-on rule: Tasty styles — Writing styles, Checking styles. Read it with `help @tenphi/tasty` (tasty:rules/usage)
- Docs: .harnesspm/docs/tasty/llms.txt (tasty:docs)
- Tool: `tasty:styles` — Print the CSS a Tasty styles object produces and report rendering warnings, including unknown token references when the --setup config defines tokens (tasty:scripts/styles)
- Tool: `tasty:config` — List the names the app's Tasty config defines (tokens, presets, recipes, state aliases, units, functions), or the values of one kind, with the app's setup loaded (tasty:scripts/config)
- Tool: `tasty:config-sync` — Check that tasty.config lists the names the app's configure() defines, for the ESLint plugin and the editor; exits with 1 when they drift (tasty:scripts/config-sync)

## @cube-dev/ui-kit (this project)

- Always-on rule: UI Kit — Components, Styling, Typography. Read it with `help @cube-dev/ui-kit` (uikit:rules/usage)
- Tool: `uikit:colors` — Look up UI Kit color tokens by name: values in light, dark and high contrast, and contrast against their base, or with --on against another surface (uikit:scripts/colors)

<!-- END:harnesspm -->
