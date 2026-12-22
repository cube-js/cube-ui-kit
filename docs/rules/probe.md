# Inspecting Rendered HTML & CSS — `pnpm probe`

Detail behind the summary in [`AGENTS.md`](../../AGENTS.md#inspecting-rendered-html--css--pnpm-probe). Read that first — it carries the rule you must follow. This file covers the modes, the two tiers, and what each can and cannot answer.

Answering "what CSS does this actually produce?" used to mean hand-writing a throwaway vitest spec, running it, reading the output and deleting the file. `pnpm probe` does it in one call, with the real config loaded — the `configure()` (units, recipes) and `setGlobalPredefinedStates()` (`@dark`, `@hc`, `@reduced-motion`) from `src/components/Root/Root.tsx`, plus the live Glaze palette. That is exactly what a bare `@tenphi/tasty` import misses.

```bash
pnpm probe styles '{"fill":"#purple","padding":"2x","preset":"t3"}'
pnpm probe tokens --scheme dark --filter surface
pnpm probe globals
pnpm probe render <<'TSX'
import { Button } from '@cube-dev/ui-kit';

<Button type="primary">Hello</Button>
TSX
```

`@cube-dev/ui-kit` is aliased to this working copy's `src`, so a snippet reads exactly like consumer code — and the same snippet runs unchanged through Cube Cloud's `yarn probe`, where the package is a real dependency.

**Use the probe as freely as you like** — either tier, as often as you want. It is a throwaway question-answering tool, not a suite anyone maintains, so there is no budget to protect and nothing to justify. It should be the first thing you reach for on a styling question; a separate spec file, permanent or temporary, is for the complex cases it cannot express.

## The modes

**`styles '<json>'`** — the CSS one tasty styles object produces, rendered against `.probe-target`. This is the arbiter for a style rewrite, and it is the only one: the tasty docs are wrong in at least one place (`padding` / `inset` claim unnamed sides go to `0`), so check rather than trust. At-rules are printed nested around the rule, because a `@media` or `@container` condition is usually the whole point of the question.

**`tokens`** — two shapes of the same palette, labelled rather than merged:

- `resolved` is `renderColorTokens()`: flat literal values for **one** variant, chosen with `--scheme light|dark` and `--hc`. The legacy aliases come back **by reference** (`'#dark': '#surface-text'`) rather than resolved — deliberately, so a region preview re-resolves them against its own tokens — and the probe labels them so you cannot read one as a color.
- `palette` is `getPaletteTokens()`: one tasty state map per token, keyed by scheme (`''` / `'@dark'` / `'@hc'` / `'@dark & @hc'`). This is the **four-variant view**, and it is the one a palette change has to be diffed across — light alone is misleading, since Glaze solves the other three by rules of their own ([dark mode](../../node_modules/.harnesspm/pkgs/@tenphi/glaze/docs/agent/dark.md), [high contrast](../../node_modules/.harnesspm/pkgs/@tenphi/glaze/docs/agent/contrast.md)).

```bash
pnpm probe tokens --json > /tmp/tokens-before.json
# …change the palette…
pnpm probe tokens --json > /tmp/tokens-after.json
diff <(jq -S .palette /tmp/tokens-before.json) <(jq -S .palette /tmp/tokens-after.json)
```

**`render`** — module-level code, then a trailing JSX expression (or an explicit `export default`). The default export is rendered by React as `<Snippet />`, so a snippet may use hooks — `useState` to probe a controlled input or a disclosure is ordinary, not exotic. Each run gets its own `.probe/<runId>/` directory, so probing in parallel is safe; directories older than an hour are swept on the next run. It reports the markup plus **only the CSS that snippet caused**: the harness renders `<Root>` empty, captures, mounts the snippet, captures again and subtracts. Overlays are reported under `PORTALS` — `<Root>` is the `PortalProvider` target, so a `Dialog` renders as its _sibling_ and never appears in the inline markup. `--full-css` keeps the baseline; `--canonical` normalises tasty's class hashes and React's `useId` counters so two renders can be diffed byte-for-byte, **on both tiers** — a browser run is exactly where you would diff one scheme or viewport against another.

A `render` snippet may also export **`play`**, run after the mount and before anything is captured, with `{ reader, screen, userEvent, waitFor, within }`. The markup and CSS then show the state `play` left behind — an open popover, a focused option — which no `defaultOpen` prop reaches. **`--sr`** reads the page with the virtual screen reader and prints what it speaks in place of the CSS (kept in `--json`); with `play`, it first prints what `reader` said while `play` drove it. Both work on both tiers; see [screen-reader.md](screen-reader.md).

**`globals`** — everything on the page with only `<Root>` mounted: the `:root` token block, the body styles, `@font-face`, the keyframes. Note that only a handful of those rules are attributed to a node, and **those** are all `render` subtracts; the token block reaches the page through `useGlobalStyles` / `injectRawCSS`, so it lives on a global sheet that no per-node dump can see and `render` never had to exclude it. (Cube Cloud's console-ui hands its palette to `<Root>` through a tasty `tokens` prop instead, so there the same block _is_ node-attributed and the subtraction is what keeps ~119KB out of every answer. Same command, different reason for the same clean output.)

## The two tiers

jsdom is the default only because it is quicker: it reports the CSS tasty generated, which is what most questions are actually about. Know its two blind spots so you can recognise when an answer is jsdom's rather than the truth — it does not resolve custom properties (`backgroundColor` comes back as the literal `var(--surface-2-color)`, `--gap` as empty), and it _discards_ `@container style()` and `@property` rules rather than degrading them, which the probe warns about when it happens.

**`pnpm probe:browser`** answers the four things jsdom cannot: computed values, geometry, pointer behaviour, and screenshots. It runs real Chromium, so it costs a browser binary and a slower start — that is the only reason it is not the default. `pnpm install` does **not** fetch that binary, so the first run on a fresh checkout needs a one-time `pnpm exec playwright install chromium`, except in a Claude Code cloud session, which [links the container's own build](commands.md#claude-code-cloud-sessions). If you skip it, the run fails with `Executable doesn't exist at …` near the top of its output, above stack traces. Playwright's own box below it suggests `pnpm exec playwright install`, which fetches every browser; Chromium is enough.

```bash
pnpm probe:browser render --computed '[data-qa="Card"]' backgroundColor padding
pnpm probe:browser render --scheme dark --hc --screenshot
pnpm probe:browser render --rect '[data-qa="Card"]'
```

The same component, both tiers: `var(--surface-2-color)` / `calc(3 * var(--gap))` under `probe`, versus `rgb(248, 248, 249)` / `24px` under `probe:browser`. `--computed` and `--rect` take a CSS selector, so give the component a `qa` prop and select on `[data-qa="…"]`.

`--computed <sel> [prop...]` reads the **first** element `<sel>` matches; with no properties it reads `backgroundColor`, `color`, `padding`, `fontSize` and `borderRadius`. Every word up to the next flag the probe knows is a property name, so a custom property such as `--gap` is read too. Repeat `--computed` to read several elements in one run, each with its own properties. The output prints one `=== COMPUTED <sel> (real browser) ===` block per selector, and `--json` keys `computed` by selector:

```bash
pnpm probe:browser render \
  --computed '[data-qa="Card"]' padding --gap \
  --computed '[data-qa="Title"]' fontSize color
```

`--rect <sel>` reads the first match too, one selector per run. A property the browser does not know reads `(unknown property)`, and a custom property no rule sets reads `(not set)`. A `--computed` or `--rect` selector that matches nothing, or is not a valid selector, prints one line naming the flag and the selector and exits 1 (under `--json`, a result with `"ok": false` and `"kind": "selector"`).

Scheme and contrast are independent axes, driven through the `<html>` attributes the `@dark` / `@hc` states resolve against — so `--scheme dark --hc` reaches the fourth variant, which no single `--scheme` value can express. `--scheme hc` stays accepted as the spelling Cloud's probe uses and means light + high contrast.

**Nothing is silently ignored.** `--computed`, `--rect` and `--screenshot` are rejected on the jsdom tier rather than no-oping: asking for computed values and getting none back reads as "no styles applied", the opposite of the truth. Likewise `probe:browser` refuses every mode but `render`; `--scheme` / `--hc` are refused on modes that have no scheme (`styles` and `globals` already report every scheme at once — their state maps and `@media` blocks _are_ the per-scheme answer); an unknown `--scheme` is rejected by the CLI rather than reaching the token renderer, where it surfaces as a stack trace that reads like a harness bug instead of a typo; a flag that needs a value says so instead of defaulting to off — including when the value it would have swallowed is the next flag (`--computed --scheme dark`) or an empty string; and a second `--rect`, or the same `--computed` selector twice, is refused rather than answered for one of them.

A snippet that does not compile is reported the same way on both tiers: the parse error, with its file, line and code frame. That takes a detour on the browser tier, because Chromium hands the harness only `Failed to fetch dynamically imported module: <url>` — the real error is in the 500 body it keeps from script, so the harness re-requests the module to read it. When the module itself compiles and the break is in something it _imports_, only Vite's log names the file, so the probe prints that log under the message instead of dropping it.

Notes: the snippet is **not** typechecked (oxc strips types without checking them); `--json` gives machine-readable output, with the jsdom version recorded in it (Cube Cloud's probe runs a different major against this same `@cube-dev/ui-kit/probe` code, and the two disagree about which CSS rules survive).

## What this shares, and with whom

The CSS capture/diff pair and the canonicalisers live in `src/probe/` and ship as the **`@cube-dev/ui-kit/probe`** entry. Cube Cloud's probe imports them from there rather than keeping a copy, so the two repos cannot drift on exactly the thing a probe exists to answer. Changing anything in `src/probe/` is a change to published API — treat it as such.

Both tiers run `assertConfigApplied()` from `src/test/probe/config-guard.ts` before answering anything. `configure()` in `<Root>`'s module body becomes a silent no-op once any style has been generated, and that failure has no other symptom — units, recipes and presets go unresolved while the output still looks authoritative. The check is end-to-end (`1x` must resolve to `var(--gap)`) rather than a config-key lookup. It matters _more_ on the browser tier, not less: that is the tier trusted for real numbers, so an unresolved unit would surface as a confident `rgb(...)` and a real pixel geometry rather than as visibly missing output.

The harness itself is `src/test/probe/`, named `*.probe.tsx` so it cannot match vitest's default `**/*.{test,spec}.*` include and never runs under `pnpm test`. Its two projects — `vitest.probe.config.ts` and `vitest.probe.browser.config.ts` — extend `vitest.config.ts` and `vitest.browser.config.ts` and narrow `include` to the one harness file. The browser one has to **delete** the base project's `include` before merging: `mergeConfig` concatenates arrays, so merging over it would leave both globs in place and every browser spec in the repo would run on each probe. For the same reason it keeps only the base's Chromium instance, so a probe never launches WebKit.

## Not the same thing as `pnpm test:browser`

The browser tier shares its Chromium and its `src/test/setup.browser.ts` with the `*.browser.test.tsx` specs that `pnpm test:browser` runs — the home for drag-and-drop and other layout- or pointer-dependent tests. It renders uncompiled source, while that suite runs the release compiler transform: `UIKIT_REACT_COMPILER=on pnpm probe:browser` compiles the probe too, for a behaviour only the compiled build shows. **The freedom above applies to the probe, not to that suite**, and for a reason: a spec is a permanent artefact someone maintains and re-runs, while a probe run ends when you read it. Keep that suite small, and write a browser spec only when jsdom _cannot_ answer — not merely when a browser would be more realistic. Ordinary specs stay in jsdom.

Unlike Cube Cloud's equivalent, that suite **is** wired into CI (the `browser-tests` job in `pull-request.yml` installs Chromium and runs it, and its first shard runs the `*.webkit.browser.test.tsx` specs in WebKit too), so a green PR does say something about it.
