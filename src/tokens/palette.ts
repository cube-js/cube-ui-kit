import { glaze } from '@tenphi/glaze';

import { HAIRLINE_STATE } from './base';
import { lazyStyles } from './lazy-styles';
import {
  getPaletteConfig,
  getPaletteVersion,
  resolvePaletteConfig,
  SURFACE_SATURATION_SHARE,
} from './palette-config';

import type {
  ColorMap,
  ContrastSpec,
  GlazeColorValue,
  GlazeConfigOverride,
  GlazePalette,
  GlazeTheme,
  RegularColorDef,
  RelativeValue,
  ResolvedColorVariant,
} from '@tenphi/glaze';
import type { Styles, Tokens } from '@tenphi/tasty';
import type {
  PaletteConfig,
  ResolvedPaletteConfig,
  ResolvedThemeSeed,
} from './palette-config';

/** Which resolved scheme variant {@link renderPaletteTokens} should return. */
export interface RenderPaletteOptions extends PaletteConfig {
  /** Color scheme to resolve. Default: `'light'`. */
  scheme?: 'light' | 'dark';
  /** Resolve the high-contrast variant of that scheme. Default: `false`. */
  highContrast?: boolean;
}

/**
 * Glaze-generated color palette for the Cube UI Kit.
 *
 * Produces light, dark, and high-contrast color variants from a single
 * source of truth. Every color token is emitted as a tasty state map:
 *
 *   '#surface': { '': 'oklch(...)', '@dark': 'oklch(...)', '@hc': 'oklch(...)' }
 *
 * The `@dark` and `@hc` state aliases are wired up globally in
 * `src/components/Root/Root.tsx` (see `setGlobalPredefinedStates`).
 *
 * This module owns the *recipe* — which colors exist and how each one is
 * positioned relative to its base. The *seeds* it is built from (hue,
 * saturation, pastel, contrast level) live in `./palette-config.ts` and are
 * tunable at runtime; `buildPalette()` below is a pure function of them.
 */

// ============================================================================
// Recipe constants
// ============================================================================

// Relative tone ramp from a white surface.
// Tone is a contrast-uniform 0–100 scale (OKHST). A relative tone delta of -N
// yields a fixed WCAG contrast step against the base regardless of where the
// base sits on the scale. These constants form the primary text ramp; the
// surface-2 / surface-3 variants reuse the same absolute targets via a small
// offset because their bases are shifted down from `surface`.
const TEXT_TONE = -98; // relative tone delta from white surface (~cr 21)
const TEXT_SOFT_TONE = -72; // relative tone delta from white surface (~cr 9)
const TEXT_SOFT2_TONE = -52; // relative tone delta from white surface (~cr 4.5)
const SURFACE_2_TEXT_OFFSET = 2;
const SURFACE_3_TEXT_OFFSET = 4;

// Syntax highlighting keeps its own fixed hue reference (see the `code-*` block
// below). This is the kit's default brand hue, frozen as a literal: string
// literals were historically purple because the brand is, but they must not
// follow a re-seeded brand hue — a green brand would collide `code-string` with
// `code-number` (156°) and make strings and numbers indistinguishable.
const CODE_STRING_HUE = 280.3;

/**
 * Saturation factor of the neutral `surface`.
 *
 * Shared with the code theme, which mirrors `surface` to solve its contrast floors
 * against the real page background — the two must not drift apart. Shared with the
 * config too, which needs it to work out the share of the accent zone's chroma the
 * chrome takes when no base COLOR names one outright; it lives there because the
 * config cannot import from here, and is re-exported under this name because that is
 * what the recipe calls it.
 */
const SURFACE_SATURATION = SURFACE_SATURATION_SHARE;

const TINTED_SURFACE_SATURATION = 0.2;
const TINTED_SURFACE_TONE_OFFSET = 2;

/**
 * Saturation factor of the disabled labels and of the solid controls' disabled
 * chip: the base zone's share for the surface ladder (`surface-2` to
 * `surface-4`), half the text ramp's. The faint `disabled-surface` chip keeps
 * its own `0.2`, which never read as a tint.
 *
 * A disabled control is grey in every theme but `special` and in every type, the
 * way Material 3, Radix, Spectrum and Fluent paint it: neutral chips and labels,
 * never a faded copy of the brand or status color. Color says what an action is (brand,
 * destructive, success), and a control nobody can press is none of those.
 *
 * Half the text ramp's share, because chroma shows more on a light grey: at the
 * ramp's `0.2` the label (tone ~78) measured oklch chroma 0.022 and still read
 * lilac beside a red button, while at `0.1` it measures 0.011, the tint of
 * `#surface-text-soft`.
 */
const DISABLED_SATURATION = 0.1;

/**
 * How far `surfaceMode: 'tinted'` moves the neutral ramp off the end of the tone
 * scale.
 *
 * Small on purpose. Two tones is below the threshold where a page reads as
 * "grey" rather than "white", and it is not lightness this buys: chroma needs
 * distance from the extreme to exist at all, so at tone 100 a light surface is
 * white whatever saturation it asks for. Two tones is the cheapest room in which
 * the base hue becomes visible.
 *
 * Everything under `surface` is positioned relative to it, so the shift carries
 * the whole ladder — and the text ramp's contrast floors re-solve against the new
 * background instead of drifting.
 */
const TINTED_SURFACE_TONE_SHIFT = 2;

/** Tone of the neutral `surface`, per {@link ResolvedPaletteConfig.surfaceMode}. */
function surfaceTone(config: ResolvedPaletteConfig): number {
  return config.surfaceMode === 'tinted'
    ? 100 - TINTED_SURFACE_TONE_SHIFT
    : 100;
}

/**
 * Tone of a TINTED `surface` — a status theme's, or a runtime tint's —
 * as `[light, highContrast]`.
 *
 * A tinted surface is a banner sitting *on* the page, so its tone is authored as
 * an offset from the page's rather than as an absolute. Under
 * `surfaceMode: 'tinted'` the page itself moves down to 98, which is exactly where
 * these used to sit: a `note` banner would come out the same tone as the surface
 * behind it and stop reading as a banner at all. Anchoring both on
 * {@link surfaceTone} keeps the separation the offset was chosen for.
 *
 * The text ramps on these themes are relative (`base: 'surface'`), so they follow
 * on their own — only the absolute tone needs the anchor.
 */
function tintedSurfaceTone(config: ResolvedPaletteConfig): [number, number] {
  const page = surfaceTone(config);

  return [
    page - TINTED_SURFACE_TONE_OFFSET,
    page - TINTED_SURFACE_TONE_OFFSET * 2,
  ];
}

/**
 * Rescale the base-zone saturation factors onto the base zone's own seed.
 *
 * Every color's `saturation` is a 0–1 factor of its **theme's** seed, and the
 * neutral family shares a theme instance with the accent one — it has to, since
 * `accent-surface` is positioned against `surface`. A separate base seed therefore
 * cannot be a second theme; it arrives as a scale over the authored factors.
 *
 * The scale is anchored on `surface`: dividing by `SURFACE_SATURATION` turns each
 * factor into its share *of the surface's tint*, and multiplying by
 * `baseSaturation / saturation` re-expresses that share against the base seed.
 * `surface` therefore lands on exactly `baseSaturation` on the 0–100 scale, and
 * every sibling keeps its proportion to it. At the shipped
 * `baseSaturation = saturation × 0.12` the scale is `1` and nothing moves.
 *
 * Clamped because Glaze reads the factor as 0–1, which is also why the proportions
 * converge at the top: `surface-inverse` (the highest at `0.475`) saturates first,
 * around `baseSaturation: 25`.
 *
 * A palette seed of `0` leaves no chroma for any factor to scale, so the base zone
 * is grey there whatever it asks for — the ceiling belongs to the theme instance,
 * not to this scale.
 */
function baseSaturationScale(config: ResolvedPaletteConfig): number {
  return config.saturation > 0
    ? config.baseSaturation / (SURFACE_SATURATION * config.saturation)
    : 0;
}

/**
 * How far a pinned brand FILL has to separate from the page it sits on — APCA Lc 25, in
 * both tiers.
 *
 * The base is `surface`, and `roleToPolarity('surface')` gives this the `bg` polarity,
 * so Glaze solves `apcaContrast(surface, fill)`.
 *
 * **This number is page separation and nothing else**, and getting that wrong is what
 * made the dark scheme unusable. It reads differently by scheme — in light `surface` IS
 * white, so the same measurement happens to be the white-label pair, which invited the
 * value to be set for the LABEL at Lc 45 (`large` text) with 60 in high contrast. In
 * dark the page is near-black and the same number is a demand that a filled shape reach
 * text-grade contrast against it. Nothing in the palette meets that: measured on the
 * emitted tokens, the SHIPPED `accent-surface` — the white-anchored ladder every primary
 * button used before color seeds existed — sits at **Lc 25.5** off the dark page, and at
 * **Lc 19.3** in dark high contrast, where the ladder darkens the fill toward its label.
 * So 45/60 held a color-seeded fill to 1.8x and 3.1x what the design system's own button
 * achieves.
 *
 * Because a floor can only LIGHTEN in dark, that surplus flattened the tone axis: every
 * seed below the floor solved to the same fill. Measured across the axis at one hue, the
 * dark fill was pinned at tone 66 for every seed from 5 to 65 — a brand's whole dark half
 * collapsed onto one lavender — and in dark high contrast the floor met
 * {@link ACCENT_LABEL_LC}'s ceiling and left a window of a single value. At Lc 25 the
 * same sweep tracks the seed from tone 47 up, and 47 is where the shipped fill sits in
 * dark, so the floor now coincides with the palette's own reference point instead of
 * overshooting it.
 *
 * The label is not left unguarded by this — it never depended on this number. The white
 * `type="primary"` label is guaranteed by {@link accentToneCeiling}, which caps the seed
 * against pure white across all four variants, with {@link ACCENT_LABEL_MARGIN} covering
 * the lightening this floor can still add. A LOWER floor lightens less, so it makes that
 * margin safer rather than riskier.
 *
 * What the floor cannot do is invent contrast that a dark page has no room for. A brand
 * darker than the shipped fill's own dark tone still lands on the floor, because a fill
 * beneath it is not a shape on that page. The fix is that the floor now sits where the
 * design system already put it, not two tiers above.
 *
 * Still a FLOOR, not a target: a brand already past it is emitted exactly as given —
 * which is why light is untouched by this change. A dark brand on a white page measures
 * Lc 100+, so this never bound there; the ceiling is what light answers to.
 *
 * Why APCA and not a WCAG ratio. WCAG 2.x is polarity-blind, so one number means two
 * very different things: the previous `3` measured Lc 56 in light but only Lc 23 in
 * dark (12 hues, spread under 2 Lc — hue is not a factor, polarity is). That is 2.4x
 * stricter in light than in dark, which is why light brands kept getting crushed while
 * dark ones sailed through under the same rule. An Lc is one number that means one
 * thing in both schemes.
 *
 * The pair is written out with BOTH entries equal, and that is the whole reason it is a
 * pair: stating one level would let APCA's automatic +15 Lc enhancement fire in high
 * contrast, which is the escalation this must not make. High contrast is a request for
 * separation over brand, but not for separation from the PAGE — the same fill carries a
 * white label, and driving it off the page drives the label off it. The shipped ladder
 * makes the same trade and lands the other side of it, at Lc 19.3: *less* page separation
 * in high contrast than in normal, because it darkens the fill toward its label. Here the
 * label is protected by {@link accentToneCeiling} instead, which searches the
 * high-contrast variants too, so the tier can leave this number alone.
 */
const ACCENT_FILL_CONTRAST: ContrastSpec = { apca: [25, 25] };

/**
 * Floors for the two brand TEXT tokens: rest, then hover — APCA `content` and `body`.
 *
 * Also "from white", in the same sense as {@link ACCENT_FILL_CONTRAST}: both solve
 * against `accent-selected-fill`, which is `oklch(0.975 0.0037 284.4)` in light — white
 * for every practical purpose, and the surface links sit on. Selected outline, outline-2
 * and clear labels sit on a 9% brand tint over `surface-2`, `surface-3` or the page,
 * so they measure a little lower than a link does. These are
 * foreground spots, so they keep the default `fg` polarity and Glaze solves
 * `apcaContrast(text, base)`.
 *
 * Lc 60 is APCA's `content` tier, the floor for ordinary body text, which is what a
 * link is. The hover takes `body`/75 so the rest→hover intensify stays visible; one
 * preset step apart is what keeps the two from solving onto the same color.
 *
 * These floors stay below WCAG AA on purpose. A color seed is a customer's brand, and
 * the rest link should read as that brand: a higher floor would darken a light brand's
 * link away from it. So in light, normal contrast, a bright brand's links and selected
 * labels can measure below 4.5:1. The unseeded arm solves against a WCAG floor and
 * meets AA. Theming.docs.mdx ("A color seed is a request") gives the measured figures
 * and tells a consumer who needs AA to seed a darker shade.
 *
 * The HC entries are spelled `85` and `92` rather than left to Glaze's +15, for the
 * same reason as {@link ACCENT_FILL_CONTRAST}, and they stay apart so the rest→hover
 * intensify survives the tier that needs it most. They replace the hand-measured
 * `[4.5, 9]` pair, whose `9` existed only because a WCAG ratio that high is unreachable
 * for a saturated hue against a chromatic base: `#FFD400` in dark high contrast used to
 * pin to pure black and come out a hover link *less* readable than its rest state. An
 * Lc target is reachable in both schemes because it is polarity-aware, so the
 * pathological case has no equivalent here.
 */
const ACCENT_TEXT_CONTRAST: ContrastSpec = { apca: [60, 85] };
const ACCENT_TEXT_HOVER_CONTRAST: ContrastSpec = { apca: [75, 92] };

/**
 * Tone steps of the brand fill ramp, measured from `accent-surface`.
 *
 * They reproduce the white-anchored `-49 / -52 / -55 / -58` ladder exactly once the
 * fill is pinned, because those four deltas share an anchor and differ by 3 / 6 / 9.
 */
const ACCENT_RAMP = {
  surface2: '-3',
  surface3: '-6',
  hover: '-9',
} as const;

/**
 * How far the hover brand text sits past the rest one, in tone.
 *
 * Both are pinned to the caller's tone otherwise, and a pair at the same tone behind
 * the same floor resolves to one color — which would silently delete the rest→hover
 * intensify that `accent-text` exists for. Tone is contrast-uniform, so one step is
 * one step in either scheme.
 */
const ACCENT_TEXT_HOVER_STEP = 6;

/**
 * The caller's brand color, or `null` for the shipped derivation.
 *
 * Carries the literal — which is what Glaze's `from` consumes — alongside its tone,
 * because {@link ACCENT_TEXT_HOVER_STEP} needs the number to compute a step past it.
 */
type AccentSeed = { color: GlazeColorValue; tone: number } | null;

/**
 * The white label's own floor on the brand fill, as an APCA Lc.
 *
 * The same 45 as {@link ACCENT_FILL_CONTRAST}, and deliberately so: it is the same
 * surface being constrained, just against the other thing that has to survive on it.
 *
 * Two floors rather than one because in dark they pull opposite ways, and dropping
 * either one produces the mirror image of the other's failure. The fill has to be dark
 * enough for the `#white` label every `type="primary"` item paints on it, and light
 * enough to separate from a dark page. In light mode the page IS white, so both
 * collapse into the single measurement Glaze already makes and this cap never fires.
 *
 * Measured, in dark, with only the page floor: `#FFFFFF` clears it at WCAG 14.4 while
 * the label lands on **Lc 0** — the label is exactly its own fill. With only the white
 * floor the failure mirrors: `#111827` puts the fill at **Lc 0.0 against the page**, a
 * blazing white label on a shape that is not there. The border does not stand in for
 * the fill here — it is deliberately low-contrast — so the fill has to carry it.
 */
const ACCENT_LABEL_LC = 45;

/**
 * How far above {@link ACCENT_LABEL_LC} the ceiling actually searches.
 *
 * The ceiling is computed on the bare seed, but the emitted `accent-surface` then goes
 * through the page floor, which can only LIGHTEN — and a lighter fill is a weaker white
 * label, so the solve eats into the margin the ceiling just established. Measured worst
 * case across 3072 hue/chroma/tone/scheme/tier combinations is 1.8 Lc, in dark high
 * contrast where the page floor pushes hardest; 3 covers it with room.
 */
const ACCENT_LABEL_MARGIN = 3;

/**
 * Keyed on the palette VERSION as well as the seed, because the search resolves
 * through Glaze's global settings — the dark tone window among them. A caller that
 * runs `glaze.configure(...)` and then `invalidatePaletteTokens()` has changed the
 * answer without changing the seed, and a cache keyed on the color alone would hand
 * back a cap computed against the old settings. Versioning it is what makes the
 * invalidation API mean what it says.
 *
 * Bounded for the same reason `colorSeed`'s cache is: a color picker drag resolves a
 * distinct seed per frame, and stale versions accumulate keys nobody reads again.
 */
const accentCapCache = new Map<string, number>();
const ACCENT_CAP_CACHE_LIMIT = 256;

/** APCA Lc of pure white on one resolved variant. */
function labelLcOf(variant: ResolvedColorVariant): number {
  return Math.abs(glaze.contrast('#ffffff', variant).apca);
}

/**
 * Pull a brand tone down until a white label survives on every variant of the fill.
 *
 * The search runs against Glaze's own fixed-mode resolution — the same mapping
 * `accent-surface` goes through — rather than reimplementing the dark tone window, and
 * checks all four variants so the cap is a property of the seed and not of one scheme.
 *
 * Only ever lowers, so a brand already dark enough comes back untouched.
 */
function capAccentTone(hue: number, saturation: number, tone: number): number {
  return Math.min(tone, accentToneCeiling(hue, saturation));
}

/**
 * The lightest tone at this hue and chroma that a white label still survives on.
 *
 * A property of the hue/chroma pair alone, NOT of the tone being asked for — which is
 * what makes it cacheable, and what the first cut got wrong: it only searched when the
 * requested tone already failed, so a dark tone probed first cached "no ceiling" and
 * every later light tone at the same hue escaped uncapped.
 */
function accentToneCeiling(hue: number, saturation: number): number {
  const key = `${hue}|${saturation}|${getPaletteVersion()}`;
  const cached = accentCapCache.get(key);

  if (cached !== undefined) return cached;

  const labelLc = (candidate: number): number => {
    // `from` takes an `OkhstColor` directly, so the seed never becomes a string —
    // which skips the writers' scale question and the two decimals `okhst()` rounds
    // to. Both components arrive on the palette's 0–100 authoring scale and
    // `OkhstColor` wants factors, so both are divided.
    const resolved = glaze
      .color({
        from: { h: hue, s: saturation / 100, t: candidate / 100 },
        mode: 'fixed',
      })
      .resolve();

    return Math.min(
      labelLcOf(resolved.light),
      labelLcOf(resolved.dark),
      labelLcOf(resolved.lightContrast),
      labelLcOf(resolved.darkContrast),
    );
  };

  let ceiling = 100;

  const target = ACCENT_LABEL_LC + ACCENT_LABEL_MARGIN;

  if (labelLc(100) < target) {
    // Monotone in tone — a lighter fill is a weaker white label. Bisect the boundary,
    // always across the full axis so the answer is the hue's own ceiling.
    let low = 0;
    let high = 100;

    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;

      if (labelLc(mid) >= target) low = mid;
      else high = mid;
    }

    ceiling = low;
  }

  if (accentCapCache.size >= ACCENT_CAP_CACHE_LIMIT) accentCapCache.clear();
  accentCapCache.set(key, ceiling);

  return ceiling;
}

/**
 * A color seed as the three numbers Glaze consumes, with its tone capped.
 *
 * Takes the RESOLVED components rather than the caller's literal because the tone is
 * capped — {@link capAccentTone} only ever lowers it — and a capped tone means rebuilding
 * the color regardless. Passing `from: <the original string>` would emit the tone the
 * white label cannot survive.
 *
 * Shared by the accent zone and by any status theme on the color path: they resolve their
 * components differently, but a fill is a fill once the numbers are in hand.
 */
function cappedAccent(
  hue: number,
  saturation: number,
  tone: number,
): AccentSeed {
  const capped = capAccentTone(hue, saturation, tone);

  return {
    color: { h: hue, s: saturation / 100, t: capped / 100 },
    tone: capped,
  };
}

/**
 * Opaque stand-in for the BASE selected fill used by outline / outline-2 / clear Item
 * types (`#accent-surface 9%` mixed into `#surface|#surface-2|#surface-3`).
 *
 * Anchors the `accent-text*` contrast. `value: 9` matches the 9% weight.
 * `space: 'srgb'` mixes in linear light, while `fill` blends gamma-encoded sRGB, so in
 * light mode this anchor is lighter than the fill it stands for and the text floors
 * carry headroom for it. Inherited so colored themes re-resolve against their own
 * `surface` + `accent-surface` (default `surface-2` / `surface-3` are `inherit: false`
 * and can't be the mix base).
 *
 * The same in both accent arrangements — it is defined by its two ends, and both of
 * those move with the seed on their own.
 */
const ACCENT_SELECTED_FILL: ColorMap = {
  'accent-selected-fill': {
    type: 'mix',
    base: 'surface',
    target: 'accent-surface',
    value: 9,
    space: 'srgb',
  },
};

/**
 * Syntax highlighting for `PrismCode`, as its own theme.
 *
 * A small palette of *adaptive* colored tokens. Each one is anchored to `surface`
 * with a relative tone plus an `['AA','AAA']` readability floor, so it stays legible
 * in light, dark and high contrast. Hues mirror the long-standing PrismCode
 * reference (pink keywords / pink functions / purple strings / green numbers / gray
 * comments); `code-attribute` keeps cyan for HTML attribute names, CSS properties
 * and selectors, while HTML/XML tag names reuse `code-keyword`. Diff insertion and
 * deletion reuse the `success-*` / `danger-*` ramps instead.
 *
 * Three things are deliberately static here. Every hue is an absolute literal, so a
 * re-seeded brand cannot rotate the syntax palette — a green brand would otherwise
 * collide `code-string` with `code-number` (156°). These factors are relative to
 * the *code* theme's own seed (`themes.code.saturation`), not the palette-level one,
 * so tuning the app's saturation cannot wash out a code block. And `pastel` is held
 * off here whatever the palette does, for the same reason: it lowers the chroma
 * ceiling hard enough to take `code-keyword` from ~0.19 to ~0.07, which is the
 * difference between distinguishable syntax and mud. Between them, these mean the
 * emitted `code-*` values are a function of the code saturation alone.
 *
 * That separate seed is the only reason these live outside the default theme: a
 * theme colour can never exceed its own seed, and four of these sit at factor `1.0`,
 * so they could not hold their chroma inside a default theme seeded below 80.
 */
const CODE_COLORS: ColorMap = {
  'code-comment': {
    base: 'surface',
    hue: 280,
    saturation: 0.1,
    tone: '-50',
    contrast: ['AA', 'AAA'],
  },
  'code-punctuation': {
    base: 'surface',
    hue: 348,
    saturation: 0.4,
    tone: '-50',
    contrast: ['AA', 'AAA'],
  },
  'code-keyword': {
    base: 'surface',
    hue: 348,
    saturation: 1,
    tone: '-54',
    contrast: ['AA', 'AAA'],
  },
  'code-string': {
    base: 'surface',
    hue: CODE_STRING_HUE,
    saturation: 1,
    tone: '-50',
    contrast: ['AA', 'AAA'],
  },
  'code-number': {
    base: 'surface',
    hue: 156,
    saturation: 0.9,
    tone: '-50',
    contrast: ['AA', 'AAA'],
  },
  'code-function': {
    base: 'surface',
    hue: 348,
    saturation: 1,
    tone: '-54',
    contrast: ['AA', 'AAA'],
  },
  'code-attribute': {
    base: 'surface',
    hue: 200,
    saturation: 1,
    tone: '-50',
    contrast: ['AA', 'AAA'],
  },
};

/**
 * Build the standalone theme the `code-*` tokens live in.
 *
 * Its seed is the code saturation, so {@link CODE_COLORS} keeps its authored factors
 * verbatim and resolves identically at any palette saturation. The mirrored `surface`
 * is an implementation detail — it exists only as the contrast base, and is filtered
 * out of the emitted tokens by {@link pickCodeTokens}.
 *
 * `instanceConfig` arrives with `pastel` pinned off, so the mirror is non-pastel too
 * even when the app is. Harmless: at saturation factor 0.12 the pastel ceiling moves
 * the mirror's chroma and leaves its tone — the axis every `code-*` contrast floor is
 * solved against — bit-identical.
 */
function buildCodeTheme(
  config: ResolvedPaletteConfig,
  instanceConfig: GlazeConfigOverride | undefined,
): GlazeTheme {
  const codeSaturation = config.themes.code.saturation;
  const theme = glaze(config.hue, codeSaturation, instanceConfig);

  // Re-express the default theme's `surface` as a factor of the *code* seed, so it
  // resolves to the same colour the code actually sits on.
  //
  // The BASE seed, not the palette one: the real `surface` takes its chroma from
  // the base zone, and a mirror that tracked the palette seed would solve every
  // syntax contrast floor against a background the page does not have. `surface`
  // lands on exactly `baseSaturation` on the 0–100 scale, so the ratio of the two
  // seeds *is* the factor — there is no `SURFACE_SATURATION` left to apply.
  let mirrorFactor = config.baseSaturation / codeSaturation;

  if (mirrorFactor > 1) {
    // Glaze would clamp this silently and then solve every contrast floor against a
    // background the page does not have, so say so.
    //
    // Closer to reach than it used to be: a `baseColor` can push `baseSaturation` to
    // `MAX_BASE_SATURATION`, so any code saturation under 50 now trips it where it
    // previously took a `baseSaturation` above 80. `Slate` sits at 55 — a five-point
    // margin — so treat that number as load-bearing when tuning the preset.
    //
    // Deliberately NOT deduped once-per-process. It fires per token-cache miss, so a
    // drag over a misconfigured pair is noisy — but the flag would also have to
    // survive `resetPaletteConfig`, which is what a caller does to get back to a
    // config that warns again legitimately. The narrow noise is the better trade.
    // eslint-disable-next-line no-console -- a one-time configuration warning, see above
    console.warn(
      `[cube-ui-kit] themes.code.saturation (${codeSaturation}) is too low for ` +
        `baseSaturation ${config.baseSaturation}: the mirrored code surface would ` +
        `need a factor of ${mirrorFactor.toFixed(3)}. Clamped to 1; raise the code ` +
        `saturation to keep syntax contrast accurate.`,
    );
    mirrorFactor = 1;
  }

  theme.colors({
    // Tone as well as chroma: under `surfaceMode: 'tinted'` the page moved two
    // tones off the extreme, and the mirror exists to be the page.
    surface: { tone: surfaceTone(config), saturation: mirrorFactor },
    ...CODE_COLORS,
  });

  return theme;
}

/** What {@link buildPalette} produces: the themed palette plus the code theme. */
interface BuiltPalette {
  palette: GlazePalette;
  codeTheme: GlazeTheme;
}

/** Drop the mirrored `surface`, keeping only the `code-*` tokens. */
function pickCodeTokens<T>(tokens: Record<string, T>): Record<string, T> {
  const out: Record<string, T> = {};

  for (const name of Object.keys(tokens)) {
    if (name.startsWith('code-') || name.startsWith('#code-')) {
      out[name] = tokens[name];
    }
  }

  return out;
}

// ============================================================================
// Global Glaze configuration
// ============================================================================

glaze.configure({
  states: {
    dark: '@dark',
    highContrast: '@hc',
  },
  modes: {
    dark: true,
    highContrast: true,
  },
  darkTone: [14, 95],
  darkDesaturation: 0,
});

// ============================================================================
// Hairline borders
// ============================================================================

/**
 * How much further a border color steps from its base where the border is a
 * `.5px` hairline ({@link HAIRLINE_STATE}). The thinner line reads lighter, so
 * the color takes a quarter more tone to keep the edge as visible. High contrast
 * keeps its `1px` border and its own tone.
 */
const HAIRLINE_TONE_FACTOR = 1.25;

const HAIRLINE_SUFFIX = '-hairline';

/**
 * A border color plus its hairline twin: the same color with the normal-contrast
 * tone step scaled by {@link HAIRLINE_TONE_FACTOR}. The twin never reaches CSS on
 * its own: {@link foldHairlineColors} folds it into the border token.
 */
function withHairline(
  name: string,
  color: RegularColorDef & { tone: [RelativeValue, RelativeValue] },
): ColorMap {
  const [normal, highContrast] = color.tone;
  const scaled = Number(normal) * HAIRLINE_TONE_FACTOR;
  const hairline: RelativeValue = scaled < 0 ? `-${-scaled}` : `+${scaled}`;

  return {
    [name]: color,
    [`${name}${HAIRLINE_SUFFIX}`]: { ...color, tone: [hairline, highContrast] },
  };
}

/**
 * Folds each hairline twin into its border token under {@link HAIRLINE_STATE},
 * so the document takes the stronger color exactly where `$border-width` turns
 * `.5px`. The twin adds its light and dark values only, since the state already
 * excludes high contrast. Tokens without a twin pass through unchanged.
 */
function foldHairlineColors(tokens: Styles): Styles {
  const { dark } = glaze.getConfig().states;
  const folded: Styles = {};

  for (const [name, value] of Object.entries(tokens)) {
    if (name.endsWith(HAIRLINE_SUFFIX)) continue;

    const twin = tokens[`${name}${HAIRLINE_SUFFIX}`];

    if (!twin || typeof twin !== 'object' || typeof value !== 'object') {
      folded[name] = value;
      continue;
    }

    const { '': light, [dark]: darkValue } = twin as Record<string, string>;

    folded[name] = {
      ...(value as Record<string, string>),
      [HAIRLINE_STATE]: light,
      ...(darkValue ? { [`${HAIRLINE_STATE} & ${dark}`]: darkValue } : {}),
    };
  }

  return folded;
}

/**
 * The config-free half of a colored theme's overrides — everything anchored to
 * the theme's own `surface` with a *relative* tone, so it follows wherever
 * {@link tintedSurfaceTone} puts that surface.
 *
 *   - `border` — bumped saturation so OUTLINE-variant borders pick up the theme
 *     hue (used by `#<theme>-border` in `item-themes.ts`). Mirrors the
 *     default-theme `border` shape (`base: 'surface'`, tone window) but with
 *     higher saturation. Glaze's `extend({ colors })` redefines each listed color
 *     from scratch, so we restate the full definition here.
 */
const TINTED_SURFACE_RAMP: ColorMap = {
  ...withHairline('border', {
    base: 'surface',
    tone: ['-10', '-30'],
    saturation: 0.3,
  }),
  'surface-text': {
    base: 'surface',
    tone: `${TEXT_TONE - TINTED_SURFACE_TONE_OFFSET}`,
    saturation: 0.25,
    contrast: ['AA', 'AAA'],
  },
  'surface-text-soft': {
    base: 'surface',
    tone: `${TEXT_SOFT_TONE - TINTED_SURFACE_TONE_OFFSET}`,
    saturation: 0.25,
    contrast: ['AA', 'AAA'],
  },
  'surface-text-soft-2': {
    base: 'surface',
    tone: `${TEXT_SOFT2_TONE - TINTED_SURFACE_TONE_OFFSET}`,
    saturation: 0.25,
    contrast: ['AA', 'AAA'],
  },
};

/**
 * Alert's own fill and border, emitted on the four status themes only.
 *
 * The shared tinted `surface` and `border` are tuned to sit quietly under Item,
 * Tag and the table tints, which leaves a banner built from them reading as grey.
 * Alert needs a theme you can name at a glance, so it gets a stronger pair rather
 * than re-tuning the shared one, which would repaint every one of those consumers.
 * Neither color exists on `default`, `primary` or `special`.
 *
 *   - `alert-surface` — one `-2` step off the theme's own `surface`, away from
 *     the page, at triple its saturation. Dark takes a lower factor: the same
 *     factor there reads about two and a half times as strong, and up to five
 *     times for some hues with pastel off. Still close enough to the page that
 *     the neutral `#dark-02` text keeps its floor on it in every scheme.
 *   - `alert-border` — anchored to `alert-surface` with a slightly wider
 *     normal-contrast step than `border` (`-12` vs `-10`), so the edge holds
 *     against the deeper fill.
 *
 * Both state their dark factor, so a host's global `darkDesaturation` (which an
 * explicit one bypasses) leaves the pair in proportion rather than thinning only
 * the border.
 */
const ALERT_COLORS: ColorMap = {
  'alert-surface': {
    base: 'surface',
    tone: '-2',
    saturation: 0.6,
    darkSaturation: 0.4,
  },
  ...withHairline('alert-border', {
    base: 'alert-surface',
    tone: ['-12', '-30'],
    saturation: 0.6,
    darkSaturation: 0.6,
  }),
};

/**
 * Per-colored-theme overrides on top of the default theme: a `surface` bumped in
 * saturation to a quiet tint for Item, Tag and the table columns (Alert uses the
 * stronger {@link ALERT_COLORS}), plus
 * {@link TINTED_SURFACE_RAMP}.
 *
 * A function of the config because the surface's tone is — see
 * {@link tintedSurfaceTone}.
 */
function tintedSurfaceOverride(config: ResolvedPaletteConfig): ColorMap {
  return {
    surface: {
      tone: tintedSurfaceTone(config),
      saturation: TINTED_SURFACE_SATURATION,
    },
    ...TINTED_SURFACE_RAMP,
  };
}

/**
 * A tinted surface, a banding step, and text guaranteed to read on both.
 *
 * The recipe behind {@link getColorTheme} in `./color-theme.ts`, which builds
 * one-off themes at runtime from an arbitrary hue. It lives here so it shares
 * `TINTED_SURFACE_SATURATION`, the tone offsets and the text ramp with
 * {@link tintedSurfaceOverride} above rather than forking them — a runtime tint
 * and a built-in theme's `surface` should be the same colour for the same hue,
 * which also means both have to follow the page when `surfaceMode` moves it.
 *
 * Three colours, because that is what banded, readable table column needs:
 * `surface` for even rows, `surface-2` one tone step down for odd rows and
 * pinned totals, and `surface-2-text`.
 *
 * The text is anchored to `surface-2`, not `surface`. `surface-2` has the lower
 * contrast headroom in BOTH schemes — a darker background under dark text in
 * light, a lighter one under light text in dark — so solving the floor there
 * clears it on both bands. The neutral ramp's own `surface-2-text` is shaped the
 * same way for the same reason.
 */
export function tintRecipe(config: ResolvedPaletteConfig): ColorMap {
  return {
    surface: {
      tone: tintedSurfaceTone(config),
      saturation: TINTED_SURFACE_SATURATION,
    },
    'surface-2': {
      base: 'surface',
      // Mirrors the neutral ramp's step from `surface` to `surface-2`: enough to
      // read as banding down a column, not enough to read as two colours.
      tone: ['-2', '-4'],
      saturation: TINTED_SURFACE_SATURATION,
    },
    'surface-2-text': {
      base: 'surface-2',
      tone: `${TEXT_TONE - TINTED_SURFACE_TONE_OFFSET - SURFACE_2_TEXT_OFFSET}`,
      saturation: 0.25,
      // The whole point: Glaze binary-searches the tone per scheme until the floor
      // is met, so a caller cannot persist an unreadable pair.
      contrast: ['AA', 'AAA'],
    },
    /**
     * The softer step, for a tinted column HEADER.
     *
     * A neutral header is deliberately muted (`HeadRow` publishes `#dark-03`), so
     * a tinted one taking the full-strength body text read markedly darker than
     * the headers either side of it — measured at 16:1 against their 4.9:1. This
     * keeps the two consistent, and the `AA` floor still applies.
     */
    'surface-2-text-soft': {
      base: 'surface-2',
      tone: `${TEXT_SOFT_TONE - TINTED_SURFACE_TONE_OFFSET - SURFACE_2_TEXT_OFFSET}`,
      saturation: 0.25,
      contrast: ['AA', 'AAA'],
    },
  };
}

// ============================================================================
// The accent system
// ============================================================================

/**
 * The brand family, in one of two arrangements.
 *
 * **`null`** — the shipped one, verbatim. Every fill hangs off a fixed white
 * `accent-surface-text` at a relative tone delta behind an `['AA','AAA']` floor, and
 * the text pair hangs off `accent-selected-fill` at `-49`. Those floors are
 * load-bearing rather than decorative: relaxing them moves the shipped `accent-text`
 * light tone from 38.76 to 48.63 and the `accent-surface` high-contrast tone from
 * 36.08 to 51.00. Nothing on this path may change — `palette.test.ts` snapshots it.
 *
 * **A color** — the caller handed us one, and the job is to render *that*. Glaze's
 * `from` takes the value directly: it supplies the hue, the tone, and an absolute
 * saturation that does not answer to the theme seed, and it reproduces the value
 * exactly in the light/normal-contrast variant. The floors drop to
 * {@link ACCENT_FILL_CONTRAST} on top, because anchored the shipped way every accent
 * lands at roughly tone 50 whatever went in, and a 4.5 floor then crushes anything
 * light besides.
 *
 * Two details worth keeping straight:
 *
 * - **The ramp carries no floor.** Re-anchored onto the fill, an `['AA','AAA']` floor
 *   is measured against the *fill* rather than white and collapses all three steps to
 *   near-black. A plain tone step is what the relationship actually is.
 * - **The text pair stays `mode: 'auto'`.** Link text has to invert on a dark page, so
 *   exactness belongs to the fill; the text is a brand-toned companion of it.
 */
function accentFillColors(accent: AccentSeed): ColorMap {
  if (accent == null) {
    return {
      // ---- Accent system (theme-aware, inherited by colored themes) ----
      // Everything here is anchored to a fixed white "accent-surface-text" via
      // `mode: 'fixed'` + relative tone deltas, so accent colors stay visually
      // consistent across light/dark/high-contrast schemes (the brand color does
      // not flip). The solid fills are white-text-on-brand backgrounds, so they
      // keep an `['AA','AAA']` contrast floor even though the chosen tone deltas
      // already exceed it. This leaves room for a future low-contrast scale.
      'accent-surface-text': { tone: 100, mode: 'fixed' },
      'accent-surface': {
        base: 'accent-surface-text',
        tone: '-49',
        contrast: ['AA', 'AAA'],
        mode: 'fixed',
      },
      'accent-surface-2': {
        base: 'accent-surface-text',
        tone: '-52',
        contrast: ['AA', 'AAA'],
        mode: 'fixed',
      },
      'accent-surface-3': {
        base: 'accent-surface-text',
        tone: '-55',
        contrast: ['AA', 'AAA'],
        mode: 'fixed',
      },
      // Hover variant of `accent-surface` — a *fixed*-mode darker shade used as
      // the hover fill for solid PRIMARY-type buttons. Anchored to the same
      // accent-surface-text so it stays in the same hue family. The relative tone
      // lands a few steps darker than the pressed state in both schemes.
      'accent-surface-hover': {
        base: 'accent-surface-text',
        tone: '-58',
        contrast: ['AA', 'AAA'],
        mode: 'fixed',
      },
      // Border for accent surfaces — a small relative tone step away from the
      // brand fill so it stays in the brand hue family and does not flip in dark
      // mode. No contrast prop needed; the delta is chosen directly on the tone
      // scale.
      'accent-surface-border': {
        base: 'accent-surface',
        tone: '+13',
        mode: 'fixed',
      },
    };
  }

  return {
    // Still a hard white root, and still the PRIMARY label: every `type="primary"`
    // item in `src/themes/item-themes.ts` writes `#white` directly. That is exactly what
    // ACCENT_FILL_CONTRAST protects — and in light, where `surface` IS white, the
    // floor below measures that label pair directly.
    'accent-surface-text': { tone: 100, mode: 'fixed' },
    'accent-surface': {
      from: accent.color,
      base: 'surface',
      contrast: ACCENT_FILL_CONTRAST,
      mode: 'fixed',
    },
    'accent-surface-2': {
      base: 'accent-surface',
      tone: ACCENT_RAMP.surface2,
      mode: 'fixed',
    },
    'accent-surface-3': {
      base: 'accent-surface',
      tone: ACCENT_RAMP.surface3,
      mode: 'fixed',
    },
    'accent-surface-hover': {
      base: 'accent-surface',
      tone: ACCENT_RAMP.hover,
      mode: 'fixed',
    },
    // `'+13'` overshoots 100 on a light brand and `autoFlip` mirrors it to `-13`,
    // which is the right answer either way: a border on a light fill has to be the
    // darker of the two (`#FFD400` → `#d3af00`).
    'accent-surface-border': {
      base: 'accent-surface',
      tone: '+13',
      mode: 'fixed',
    },
  };
}

/**
 * The brand FOREGROUNDS — text on a neutral surface, and the icon.
 *
 * Split from {@link accentFillColors} because the two have different audiences: the
 * fill ramp is shared with the standalone `special` theme, which builds its own
 * purpose-made subset and must not gain tokens it does not consume. Only the default
 * theme (and the colored themes that inherit from it) takes these.
 *
 * These stay `mode: 'auto'` in both arrangements — a link has to invert on a dark page,
 * so exactness belongs to the fill and these are its brand-toned companions.
 */
function accentTextColors(accent: AccentSeed): ColorMap {
  if (accent == null) {
    return {
      ...ACCENT_SELECTED_FILL,
      // Stronger brand text for HOVERED or KEYBOARD-FOCUSED selected
      // outline/clear labels and LINK hover. Same anchor + preferred tone as
      // `accent-text-soft`, but a higher
      // `contrast: [6, 11]` floor against `accent-selected-fill` so it reads as a
      // clear step up from the soft rest color while staying saturated (a bare
      // `AAA`/`7` floor over-darkens light and desaturates dark). The HC pair keeps
      // it at/above the soft variant (which auto-promotes AA→AAA in HC).
      // `mode: 'auto'` (default) keeps dark-mode text readable on dark surfaces.
      'accent-text': {
        base: 'accent-selected-fill',
        tone: '-49',
        saturation: 1,
        contrast: [6, 11],
      },
      // Rest brand text for selected outline/clear labels and LINK base color.
      // Anchored to `accent-selected-fill` at 5:1, because that anchor reads
      // lighter in light mode than the fills `fill` paints (see
      // ACCENT_SELECTED_FILL), and Glaze 3 lands on the floor itself. 5:1 keeps
      // AA on the darkest of them: in light, the outline-2 selected label
      // measures 4.59:1 on `surface-3`, outline 4.89:1 on `surface-2`, clear
      // 5.17:1 (4.6:1 left outline at 4.47 and outline-2 at 4.20). Still visibly
      // less prominent than `accent-text` (lighter in light, darker in dark), so
      // the rest→hover intensify is real.
      'accent-text-soft': {
        base: 'accent-selected-fill',
        tone: '-49',
        saturation: 1,
        contrast: [5, 'AAA'],
      },
      'accent-icon': {
        base: 'surface',
        tone: '-38',
        saturation: 0.9375,
      },
    };
  }

  return {
    ...ACCENT_SELECTED_FILL,
    // The rest link color IS the brand, which is the visible payoff of a color seed;
    // the hover one steps past it so the intensify survives. See
    // ACCENT_TEXT_HOVER_STEP.
    // The hover text is the one place the derived NUMBER is still needed: `from`
    // carries the tone, but a step past it has to be computed.
    'accent-text': {
      from: accent.color,
      base: 'accent-selected-fill',
      tone: Math.max(0, accent.tone - ACCENT_TEXT_HOVER_STEP),
      contrast: ACCENT_TEXT_HOVER_CONTRAST,
    },
    'accent-text-soft': {
      from: accent.color,
      base: 'accent-selected-fill',
      contrast: ACCENT_TEXT_CONTRAST,
    },
    'accent-icon': {
      from: accent.color,
      base: 'surface',
      contrast: ACCENT_TEXT_CONTRAST,
    },
  };
}

/** Every accent token the default theme carries — fills, foregrounds, and the mix. */
function accentColors(accent: AccentSeed): ColorMap {
  return {
    ...accentFillColors(accent),
    ...accentTextColors(accent),
  };
}

// ============================================================================
// Palette construction
// ============================================================================

/**
 * Build the full palette from a resolved config.
 *
 * Pure: it reads nothing but its argument (and the global Glaze config, which
 * the caller sets first), so re-running it with the same config yields the same
 * tokens. Theme instances are immutable with respect to their hue / saturation
 * seed and a `GlazePalette` has no mutation API, so re-seeding means rebuilding.
 */
function buildPalette(
  config: ResolvedPaletteConfig,
  options: {
    /**
     * Carry `contrastLevel` on the theme instances instead of relying on the
     * global Glaze config. Used when rendering a palette the app is not running,
     * so a preview cannot disturb the live one. The resolved values are the same
     * either way; only which scheme variants get *emitted* differs, and callers
     * that isolate pick their variant explicitly.
     */
    isolateContrastLevel?: boolean;
  } = {},
): BuiltPalette {
  const {
    hue,
    baseHue,
    saturation,
    accentColor,
    accentTone,
    accentSaturation,
    pastel,
    themes,
    contrastLevel,
  } = config;

  // Built from the RESOLVED components, not the literal — see `cappedAccent`. Handing
  // Glaze the original string would pin `accent-surface` to an uncapped tone while its
  // `-2`, `-3` and hover siblings stepped off the capped one, splitting the ramp so a
  // primary button changed weight on hover.
  const accent: AccentSeed =
    accentColor !== null && accentTone !== null && accentSaturation !== null
      ? cappedAccent(hue, accentSaturation, accentTone)
      : null;

  // The base zone's tone anchor and its own chroma share, applied to every color
  // that carries `hue: baseHue` below — that prop is the boundary of the zone.
  const baseTone = surfaceTone(config);
  const baseScale = baseSaturationScale(config);
  const baseChroma = (factor: number) => Math.min(1, factor * baseScale);

  // The one override the code theme shares with the rest of the palette.
  const sharedOverrides: GlazeConfigOverride = options.isolateContrastLevel
    ? { contrastLevel }
    : {};

  // `pastel` is instance-level in Glaze (not settable via `glaze.configure`).
  // Setting it on the two root themes is enough: `extend({ config })` merges
  // with the parent's override, so the derived themes inherit it. When it is
  // off we omit the field entirely rather than pass `false` — the two are
  // equivalent, and omitting keeps the default output provably untouched.
  const overrides: GlazeConfigOverride = {
    ...sharedOverrides,
    ...(pastel ? { pastel: true } : null),
  };
  const instanceConfig: GlazeConfigOverride | undefined = Object.keys(overrides)
    .length
    ? overrides
    : undefined;

  // `pastel` deliberately does *not* reach the code theme: syntax colors answer
  // to `themes.code.saturation` and nothing else. Pinned to `false` rather than
  // omitted — the same value Glaze defaults to, but here it is the point of the
  // override, not an absence. See {@link buildCodeTheme}.
  const codeInstanceConfig: GlazeConfigOverride = {
    ...sharedOverrides,
    pastel: false,
  };

  // --------------------------------------------------------------------------
  // Default theme (neutral, primary in palette → exported unprefixed)
  // --------------------------------------------------------------------------

  const defaultTheme = glaze(hue, saturation, instanceConfig);

  // The disabled label, ~cr 2.0 against `surface` in light and 1.85 in dark: sub-AA on
  // purpose, so it reads as disabled, and the house figure the white-alpha labels
  // of the special theme are solved for too. High contrast takes it a step
  // further (~cr 2.35), as it does the surface ladder. See `DISABLED_SATURATION`.
  const disabledLabel: RegularColorDef = {
    hue: baseHue,
    base: 'surface',
    tone: ['-23', '-28'],
    saturation: baseChroma(DISABLED_SATURATION),
  };

  defaultTheme.colors({
    // ---- Surfaces (neutral, very low saturation) ----
    surface: {
      tone: baseTone,
      saturation: baseChroma(SURFACE_SATURATION),
      hue: baseHue,
    },
    'surface-2': {
      hue: baseHue,
      base: 'surface',
      tone: ['-2', '-4'],
      saturation: baseChroma(0.1),
      inherit: false,
    },
    'surface-3': {
      hue: baseHue,
      base: 'surface',
      tone: ['-4', '-8'],
      saturation: baseChroma(0.1),
      inherit: false,
    },
    'surface-4': {
      hue: baseHue,
      base: 'surface',
      tone: ['-6', '-12'],
      saturation: baseChroma(0.1),
      inherit: false,
    },

    // ---- Text on surfaces ----
    // Tone is the contrast-uniform OKHST axis, so a relative tone delta directly
    // encodes a WCAG contrast step. `surface-text` sits at tone 2 (a -98 delta
    // from white), giving the same near-black appearance as the legacy `#dark`.
    // We still keep an `['AA','AAA']` contrast floor on every text-on-surface
    // color so a future low-contrast scale can shift the ramp down without ever
    // breaking readability.
    'surface-text': {
      hue: baseHue,
      base: 'surface',
      tone: `${TEXT_TONE - 2}`,
      saturation: baseChroma(0.2),
      contrast: ['AA', 'AAA'],
    },
    'surface-text-soft': {
      hue: baseHue,
      base: 'surface',
      tone: `${TEXT_SOFT_TONE - 2}`,
      saturation: baseChroma(0.2),
      contrast: ['AA', 'AAA'],
      inherit: false,
    },
    'surface-text-soft-2': {
      hue: baseHue,
      base: 'surface',
      tone: `${TEXT_SOFT2_TONE - 2}`,
      saturation: baseChroma(0.2),
      contrast: ['AA', 'AAA'],
      inherit: false,
    },
    'surface-2-text': {
      hue: baseHue,
      base: 'surface-2',
      tone: `${TEXT_TONE + SURFACE_2_TEXT_OFFSET}`,
      saturation: baseChroma(0.2),
      contrast: ['AA', 'AAA'],
      inherit: false,
    },
    'surface-2-text-soft': {
      hue: baseHue,
      base: 'surface-2',
      tone: `${TEXT_SOFT_TONE + SURFACE_2_TEXT_OFFSET}`,
      saturation: baseChroma(0.2),
      contrast: ['AA', 'AAA'],
      inherit: false,
    },
    'surface-3-text': {
      hue: baseHue,
      base: 'surface-3',
      tone: `${TEXT_TONE + SURFACE_3_TEXT_OFFSET}`,
      saturation: baseChroma(0.2),
      contrast: ['AA', 'AAA'],
      inherit: false,
    },
    'surface-3-text-soft': {
      hue: baseHue,
      base: 'surface-3',
      tone: `${TEXT_SOFT_TONE + SURFACE_3_TEXT_OFFSET}`,
      saturation: baseChroma(0.2),
      contrast: ['AA', 'AAA'],
      inherit: false,
    },

    // ---- Other neutral UI primitives (default-only) ----
    ...withHairline('border', {
      hue: baseHue,
      base: 'surface',
      tone: ['-10', '-30'],
      saturation: baseChroma(0.175),
    }),
    placeholder: {
      hue: baseHue,
      base: 'surface',
      tone: '-33',
      saturation: baseChroma(0.175),
      inherit: false,
    },
    // A focus ring has to reach 3:1 (WCAG 1.4.11) on every fill it sits on, but a
    // floor measures one base. The fill closest to the ring is a selected table
    // cell on a pinned row (`#surface-3` with 10% `#purple` mixed in), where the
    // ring reads at about 0.72× its contrast on `surface` (0.64× in high
    // contrast) across accent seeds. So the floor on `surface` is high enough for
    // that fill to clear 3:1, and in high contrast it clears 4.5:1 on
    // `#surface-3`. The base stays `surface`: `surface-3` carries the base seed's
    // tint, so a floor on it would move the ring with the base seed. The palette
    // tests check 3:1 on each fill directly.
    focus: {
      base: 'surface',
      tone: '-29',
      saturation: 0.8625,
      contrast: [4.25, 5.75],
      inherit: false,
    },
    // Legacy, kept for the `#<theme>-disabled` aliases in `colors.ts`. Grey like
    // every other disabled color (see `DISABLED_SATURATION`).
    disabled: {
      hue: baseHue,
      tone: 80.8,
      saturation: baseChroma(DISABLED_SATURATION),
      inherit: false,
    },
    // Disabled fill chip + text — both adaptive (mode 'auto') and positioned
    // with relative tone deltas against `surface` so the disabled state has the
    // same perceived intensity in light and dark; high contrast steps the label
    // up, not the chip. No numeric contrast prop is needed: tone is already on a
    // WCAG-uniform scale.
    //
    // The chip sits ~cr 1.11 vs `surface` (a faint greyed pill for the OUTLINE
    // and item disabled states) and the label ~cr 2.02 (`disabledLabel`). Both
    // stay default-only (`inherit: false`); the colored themes get the same grey
    // through the `accent-disabled-*` tokens below.
    'disabled-surface': {
      hue: baseHue,
      base: 'surface',
      tone: '-3.5',
      saturation: baseChroma(0.2),
      inherit: false,
    },
    'disabled-surface-text': { ...disabledLabel, inherit: false },

    // Fixed-mode "always dark" surface for elements that intentionally stay
    // inverted regardless of scheme (tooltips, code blocks, popovers with their
    // own dark theme, etc.). `mode: 'fixed'` bypasses the dark-scheme inversion
    // so the color reads as a dark surface in light, dark, and high-contrast.
    // Pair with `#white` (built-in) for foreground text.
    'surface-inverse': {
      hue: baseHue,
      tone: 12,
      saturation: baseChroma(0.475),
      mode: 'fixed',
      inherit: false,
    },

    // ---- Accent system (theme-aware, inherited by colored themes) ----
    // Two arrangements, one per seeding mode — see `accentColors`.
    ...accentColors(accent),

    // The disabled states the colored themes inherit, grey in every one of them:
    // `hue: baseHue` puts them in the base zone, so a disabled danger button
    // greys out exactly as a primary one does (see `DISABLED_SATURATION`).
    //
    // `accent-disabled-surface` is a PRIMARY button's disabled chip, ~cr 1.4
    // against the page (1.7 in high contrast; Material 3's disabled container
    // sits there too): a step stronger than `disabled-surface` (~cr 1.11),
    // because a PRIMARY button has no border to draw its shape, and a disabled
    // `RadioGroup` with `buttonType="primary"` shows its selected option by this
    // chip alone. Its label is `disabledLabel`, the grey of every other disabled
    // label, at cr 1.53 on the chip in light, 1.45 in dark and 1.58 in high
    // contrast: about what the white label on the old brand-tinted chip
    // measured in light and dark (1.58 and 1.57), and 0.1 under its high
    // contrast 1.69, which a label of its own for that tier alone would win
    // back at the cost of the one shared grey.
    //
    // `accent-disabled-text` labels a SELECTED disabled `outline`, `outline-2` or
    // `clear` control. That state keeps the enabled selected chip, which is what
    // says "this one is on", but the chip is a 9% tint, only ~1.05 from a
    // sibling's disabled chip, so the label has to say it too (CUB-3912). It
    // once did by its brand hue; grey, it does by weight: a step stronger than
    // `disabledLabel`, ~cr 2.8 against the page in light, 2.5 in dark and 3.6 in
    // high contrast, ~1.35 from its siblings' label.
    //
    // The special theme keeps its own pair: its `surface` is a fixed dark tone.
    'accent-disabled-surface': {
      hue: baseHue,
      base: 'surface',
      tone: ['-9', '-13'],
      saturation: baseChroma(DISABLED_SATURATION),
    },
    'accent-disabled-surface-text': disabledLabel,
    'accent-disabled-text': { ...disabledLabel, tone: ['-32', '-38'] },

    // ---- Isometric cube faces ----
    // The three shading steps of the kit's isometric cube artwork: the lit top
    // face, the mid side, and the shadowed side. Shared by `LoadingAnimation`
    // and `NoDataIcon` so both read as the same object under the same light.
    //
    // Two things are deliberate here.
    //
    // **Neutral chroma.** These used to take a fraction of the *brand* seed
    // saturation (0.3 / 0.62 / 0.66), which put the shadowed face at chroma
    // 0.0676 — eight times `border` — so the animation read as a purple gradient
    // next to a monochrome `CubeLogo`. They now take `baseChroma(0.2)`, the same
    // normalised share the neutral chrome (`border`, `placeholder`, the text
    // ramp) takes, which lands them at 0.0059 / 0.0161 / 0.0248: a tint that
    // follows a re-seeded brand hue without announcing it.
    //
    // **Contrast, not tone, is the spec.** A relative tone delta is uniform on
    // the OKHST scale but the dark scheme resolves it inside the `darkTone`
    // window, which compressed the ramp to ~75% of its light span — measurably
    // flatter, which is exactly how it looked. Glaze has no per-color
    // `darkTone`, so the fix is to state the intent as a WCAG floor against
    // `surface` and let each scheme solve for it: the authored `tone: '-2'` is
    // deliberately short of every floor, so all three faces are pinned by the
    // ratio in every scheme rather than by a delta that means different things
    // in each. Measured on the emitted tokens, light comes out 1.201 / 1.653 /
    // 2.409 and dark 1.212 / 1.666 / 2.424 — within 1% of each other, against
    // 1.063 / 1.320 / 1.915 vs 1.053 / 1.264 / 1.735 before.
    //
    // WCAG rather than APCA, against the grain of the accent tokens above:
    // APCA's low-contrast clamp scores every step of a ramp this subtle as
    // Lc 0, so it cannot express the difference between these three faces at
    // all. Polarity-blindness — the reason APCA wins for text — costs nothing
    // for a decorative fill whose only job is to separate from the page.
    //
    // The high-contrast entries roughly double each step's distance from the
    // page (1.351 / 2.107 / 3.211) instead of leaving HC identical to the
    // normal tier, which is what an unconstrained tone delta gave.
    'loading-face-1': {
      hue: baseHue,
      base: 'surface',
      tone: '-2',
      saturation: baseChroma(0.2),
      contrast: [1.2, 1.35],
      inherit: false,
    },
    'loading-face-2': {
      hue: baseHue,
      base: 'surface',
      tone: '-2',
      saturation: baseChroma(0.2),
      contrast: [1.65, 2.1],
      inherit: false,
    },
    'loading-face-3': {
      hue: baseHue,
      base: 'surface',
      tone: '-2',
      saturation: baseChroma(0.2),
      contrast: [2.4, 3.2],
      inherit: false,
    },

    // ---- Shadows (default-only) ----
    //
    // Glaze measures `intensity` in lighting tone, on which one step reads
    // alike on the white light surface and the dark one. Dark is the
    // reference: each intensity is fitted to its dark α (0.452 / 0.765 / 0.907
    // for sm / md / lg), and light gets the same step: α 0.124 / 0.189 / 0.212
    // on white. High contrast asks for about 11% more.
    //
    // `reach` makes the pigment a dark gray rather than black: 86% of the way
    // from the surface's tone to black, tone 14 on the white surface.
    'shadow-sm': {
      type: 'shadow',
      bg: 'surface',
      intensity: [6.07, 6.76],
      tuning: { reach: 0.86 },
      inherit: false,
    },
    'shadow-md': {
      type: 'shadow',
      bg: 'surface',
      intensity: [9.47, 10.51],
      tuning: { reach: 0.86 },
      inherit: false,
    },
    'shadow-lg': {
      type: 'shadow',
      bg: 'surface',
      intensity: [10.74, 11.87],
      tuning: { reach: 0.86 },
      inherit: false,
    },
    // A primary button's shadow (`$button-primary-shadow`). Cast by the accent
    // fill, so the object factor deepens it on the light surface, which the
    // fill is far darker than, and fades it on the dark one, which the fill is
    // lighter than: under a solid fill `shadow-sm` is lost in light, and a
    // light-strength shadow reads too heavy in dark. Fitted to its dark α
    // (0.221); light is α 0.179, about 1.44× `shadow-sm`.
    'shadow-accent': {
      type: 'shadow',
      bg: 'surface',
      fg: 'accent-surface',
      intensity: [5.67, 6.27],
      tuning: { reach: 0.86, objectInfluence: 1.18 },
      inherit: false,
    },
    // A Banner action's shadow. It falls on the banner's accent fill, not on
    // the page, and the fill keeps its tone in dark (`mode: 'fixed'`), so this
    // shadow looks the same in every scheme, as the banner does. Solved over
    // the brand fill, which the status fills share the tone of. 5.67 tones is
    // measured, not shared with `shadow-accent`'s own intensity: it is the
    // step `shadow-accent`'s light color makes when painted on the fill, so a
    // Banner action's shadow reads like a primary button's. Measure it again
    // when either changes. High contrast asks for 10% more.
    'accent-surface-shadow': {
      type: 'shadow',
      bg: 'accent-surface',
      intensity: [5.67, 6.24],
      tuning: { reach: 0.86 },
      inherit: false,
    },

    // Backdrop overlay (translucent)
    overlay: { tone: 10, opacity: 0.5, inherit: false, hue: baseHue },
  });

  // --------------------------------------------------------------------------
  // Colored themes
  // --------------------------------------------------------------------------
  //
  // `primary` is the brand theme: it shares both the accent hue and the palette
  // seed saturation with `default`, and differs only in carrying a tinted surface.
  // Each status theme adds its own hue on top.
  const tintedSurface = tintedSurfaceOverride(config);
  const primaryTheme = defaultTheme.extend({
    colors: tintedSurface,
  });
  // The status themes alone also carry Alert's pair — see `ALERT_COLORS`.
  const statusSurface = { ...tintedSurface, ...ALERT_COLORS };

  /**
   * One status theme's overrides, on whichever path its own seed is on.
   *
   * **Its own color** — the family becomes that color, exactly as the accent zone's does,
   * so the softened APCA floors in `accentColors`' color arm come with it rather than
   * being restated here. The theme's Glaze seed is the color's chroma (see
   * `ResolvedThemeSeed.saturation`), so the tinted surface, the border and the text ramp
   * re-solve at their shipped factors OF that chroma — the banner keeps its proportion to
   * the button instead of drifting relative to a fill whose chroma arrives absolute.
   *
   * **No color of its own, but the ACCENT has one** — the accent color's tone is taken
   * back out. The tone is the brand's, and only the brand's. Inherited, a light brand
   * would put `#danger-accent-surface` at tone 88 in a red hue — a pale pink danger
   * button, which is not a danger button. A status theme carries a *meaning* its hue
   * exists to signal, so absent an instruction of its own it keeps the white-anchored
   * derivation that lands every hue at a comparable weight. `extend({ colors })`
   * redefines each listed color from scratch, so restating the null arrangement is enough
   * to undo it.
   *
   * **Neither** — the status surface itself, so every shipped color is provably
   * untouched.
   */
  const statusColors = (theme: ResolvedThemeSeed): ColorMap => {
    if (theme.color !== null && theme.colorTone !== null) {
      return {
        ...statusSurface,
        ...accentColors(
          cappedAccent(theme.hue, theme.saturation, theme.colorTone),
        ),
      };
    }

    return accent == null
      ? statusSurface
      : { ...statusSurface, ...accentColors(null) };
  };

  const successTheme = defaultTheme.extend({
    hue: themes.success.hue,
    saturation: themes.success.saturation,
    colors: statusColors(themes.success),
  });
  const dangerTheme = defaultTheme.extend({
    hue: themes.danger.hue,
    saturation: themes.danger.saturation,
    colors: statusColors(themes.danger),
  });
  const warningTheme = defaultTheme.extend({
    hue: themes.warning.hue,
    saturation: themes.warning.saturation,
    colors: statusColors(themes.warning),
  });
  const noteTheme = defaultTheme.extend({
    hue: themes.note.hue,
    saturation: themes.note.saturation,
    colors: statusColors(themes.note),
  });

  // --------------------------------------------------------------------------
  // Special theme (fixed-mode, NOT inherited from the default theme)
  // --------------------------------------------------------------------------
  //
  // Standalone theme for `special`-variant components (hero CTAs, banners, etc.)
  // that intentionally sit on a dark surface regardless of the active scheme.
  //
  // Every token here is `mode: 'fixed'` so the resolved value is identical in
  // light, dark, and high-contrast. The shape is purpose-built (not a full
  // mirror of the default theme) — only what `SPECIAL_*_STYLES` in
  // `src/themes/item-themes.ts` consumes is emitted. It follows the *primary*
  // seed, since it is the brand-on-dark theme.
  //
  // Token rundown:
  //   - `surface` — dark L≈12 backdrop (same value as `#surface-inverse`).
  //   - `accent-surface` / `accent-surface-2` / `accent-surface-3` —
  //     brand PRIMARY fill ramp (default → hover → pressed). Mirrors the
  //     `#primary-accent-surface` / `-2` / `-3` ramp on the colored themes so
  //     `SPECIAL_PRIMARY_STYLES.fill` can use the same shape.
  //   - `accent-surface-hover` — legacy alias kept around for the
  //     `#special-hover` color shortcut in `src/tokens/colors.ts`. Item
  //     themes themselves no longer reference it.
  //   - `accent-surface-text` — fixed white (= built-in `#white`), exposed
  //     for explicit references.
  //   - `accent-text` — dark brand foreground readable on white. Used as
  //     CLEAR-variant text on the always-white pill, and as the
  //     pressed/focused border on the brand primary fill. Matches the
  //     legacy `#fixed-primary-text` alias (= `#primary-accent-surface-hover`).
  //   - `accent-disabled-surface` / `accent-disabled-surface-text` —
  //     brand-tinted disabled chip + label, positioned with relative tone
  //     deltas against the fixed dark `surface` so the disabled state is
  //     scheme-symmetric.

  const specialTheme = glaze(hue, saturation, instanceConfig);

  specialTheme.colors({
    surface: { tone: 12, saturation: 0.475, mode: 'fixed' },

    // The same fill ramp as the default theme, and for the same reason: this IS the
    // brand CTA — `SPECIAL_PRIMARY_STYLES.fill` mirrors `#primary-accent-surface` — so
    // leaving it on the white-anchored derivation would give a yellow brand a
    // dark-purple hero button.
    //
    // Only the fills: `accent-selected-fill`, `accent-text-soft` and `accent-icon` are
    // not part of this theme's purpose-built shape, and adding them would grow the
    // emitted token set.
    ...accentFillColors(accent),

    // Special's `accent-text` is "dark brand, readable on a WHITE pill" (the CLEAR
    // selected fill) — not on `surface`, which here is the fixed dark backdrop. It
    // stays anchored to `accent-surface-text`, which is a hard white root in both
    // arrangements, so the `-58` delta keeps its meaning either way.
    'accent-text': {
      base: 'accent-surface-text',
      tone: '-58',
      contrast: ['AA', 'AAA'],
      mode: 'fixed',
    },

    'accent-disabled-surface': {
      base: 'surface',
      tone: '+4',
      saturation: 0.5,
      mode: 'fixed',
    },
    'accent-disabled-surface-text': {
      base: 'accent-disabled-surface',
      tone: '+18',
      saturation: 0.4,
      mode: 'fixed',
    },
  });

  // --------------------------------------------------------------------------
  // Palette composition
  // --------------------------------------------------------------------------
  //
  // `purple` is the legacy alias for `primary` and resolves to identical tokens
  // (same theme instance, different prefix → no token-value collision).
  //
  // `default` is emitted with an empty prefix (custom map in `getPaletteTokens`),
  // so its tokens appear unprefixed (`#surface`, `#border`, …). All other themes
  // are prefixed with `<themeName>-`.
  return {
    palette: glaze.palette({
      default: defaultTheme,
      primary: primaryTheme,
      purple: primaryTheme,
      success: successTheme,
      danger: dangerTheme,
      warning: warningTheme,
      note: noteTheme,
      special: specialTheme,
    }),
    // Kept out of the palette on purpose: it has to emit `code-*` unprefixed, and
    // its mirrored `surface` would collide with the default theme's.
    codeTheme: buildCodeTheme(config, codeInstanceConfig),
  };
}

// ============================================================================
// Tasty-formatted token export
// ============================================================================

const TOKEN_PREFIXES = {
  default: '',
  primary: 'primary-',
  purple: 'purple-',
  success: 'success-',
  danger: 'danger-',
  warning: 'warning-',
  note: 'note-',
  special: 'special-',
};

let paletteCache: GlazePalette | null = null;
let codeThemeCache: GlazeTheme | null = null;
let paletteTokensCache: Styles | null = null;
let cachedVersion = -1;

/**
 * Whether *we* are the ones holding a manual level in Glaze's global config.
 *
 * `contrastLevel` is the one palette option that has to be global: a global
 * level pins `modes.highContrast: false` so no high-contrast tier is emitted at
 * all (which is the point — a manual level already carries the preference),
 * whereas a per-instance level would leave the tier in place and report its own
 * values there. `palette.tasty({ modes })` cannot override that either.
 *
 * Being global means it is shared with the host app, so we only write it when
 * asked. A host that sets its own `glaze.configure({ contrastLevel })` and never
 * touches `setPaletteConfig({ contrastLevel })` keeps its level — without this
 * flag we would silently reset it to `'auto'` on the first token read.
 */
let ownsContrastLevel = false;

function applyContrastLevel(contrastLevel: number | 'auto') {
  // Nothing to do: we hold no level, and the config does not ask for one.
  if (contrastLevel === 'auto' && !ownsContrastLevel) return;

  // Always explicit — `configure()` never clears a field by omission, so
  // returning to `'auto'` has to say so.
  glaze.configure({ contrastLevel });
  ownsContrastLevel = contrastLevel !== 'auto';
}

function refresh() {
  const version = getPaletteVersion();

  if (paletteTokensCache && cachedVersion === version) return;

  const config = getPaletteConfig();

  applyContrastLevel(config.contrastLevel);

  const built = buildPalette(config);

  paletteCache = built.palette;
  paletteTokensCache = foldHairlineColors({
    ...built.palette.tasty({ prefix: TOKEN_PREFIXES, format: 'oklch' }),
    ...pickCodeTokens(built.codeTheme.tasty({ format: 'oklch' })),
  } as Styles);
  codeThemeCache = built.codeTheme;
  cachedVersion = version;
}

/**
 * Resolve Glaze palette tokens against the current palette config.
 *
 * Memoized against the config version (see `./palette-config.ts`), so repeated
 * reads are free and `setPaletteConfig()` invalidates them. Resolution is
 * deferred rather than done at module import, so host apps can call
 * `setPaletteConfig(...)` / `glaze.configure(...)` after importing
 * `@cube-dev/ui-kit` and still affect the first paint.
 *
 * Keys use `#name` syntax; values are state maps:
 *   '#surface': { '': 'oklch(...)', '@dark': 'oklch(...)', '@hc': 'oklch(...)' }
 */
export function getPaletteTokens(): Styles {
  refresh();

  return paletteTokensCache!;
}

/** The live `GlazePalette`. Rebuilt whenever the palette config changes. */
export function getPalette(): GlazePalette {
  refresh();

  return paletteCache!;
}

/**
 * The live theme behind the `code-*` tokens. Separate from {@link getPalette}
 * because it carries its own saturation seed — see {@link CODE_COLORS}.
 */
export function getCodeTheme(): GlazeTheme {
  refresh();

  return codeThemeCache!;
}

// ============================================================================
// One-variant render (for previewing a palette on a region)
// ============================================================================

const VARIANT_KEY = {
  'light:false': 'light',
  'light:true': 'lightContrast',
  'dark:false': 'dark',
  'dark:true': 'darkContrast',
} as const;

/**
 * Single-entry memo: all four variants of the last config rendered.
 *
 * Keyed on the palette version as well as the config, because the config is not
 * the only input — `buildPalette` also reads Glaze's own global config
 * (`darkTone`, `darkDesaturation`, the state map). A host that drives Glaze
 * directly and then calls `invalidatePaletteTokens()` bumps the version without
 * touching the config, and the region previews have to follow the document.
 */
let renderKey: string | null = null;
let renderVariants: Record<string, Record<string, string>> = {};

/**
 * Resolve one scheme variant of a palette to flat, literal color values.
 *
 * Unlike {@link getPaletteTokens}, which emits state maps (`@dark` / `@hc`) for
 * the whole document, this collapses the palette to the single variant you ask
 * for. That is what makes a **region** preview possible: applied through a tasty
 * `tokens` prop, the values override the inherited ones for that subtree only, so
 * a dark or high-contrast theme can be shown inside a light page.
 *
 * Prefer `renderColorTokens()` from `./colors` unless you specifically want the
 * palette without the legacy aliases.
 */
export function renderPaletteTokens(
  options: RenderPaletteOptions = {},
): Tokens {
  const { scheme = 'light', highContrast = false, ...config } = options;
  const resolved = resolvePaletteConfig(config);
  const key = `${getPaletteVersion()}:${JSON.stringify(resolved)}`;

  if (renderKey !== key) {
    // Force the *global* level to `'auto'` for the duration of the export.
    // Glaze suppresses high-contrast output whenever a global level is set, and
    // that check reads the global config — so without this, a preview's variants
    // would depend on whatever contrast mode the surrounding app happens to be
    // in. The preview's own level rides on the theme instances instead
    // (`isolateContrastLevel`), so the values stay correct. Restored in `finally`;
    // resolution is synchronous, so nothing can observe the window.
    const previousLevel = glaze.getConfig().contrastLevel;

    try {
      glaze.configure({ contrastLevel: 'auto' });

      const built = buildPalette(resolved, { isolateContrastLevel: true });
      const modes = { dark: true, highContrast: true };
      const themed = built.palette.tokens({
        prefix: TOKEN_PREFIXES,
        format: 'oklch',
        modes,
      });
      const code = built.codeTheme.tokens({ format: 'oklch', modes });

      // Built into a local and published together, so a throw part-way through
      // cannot leave a half-filled map sitting under the previous key.
      const variants: typeof renderVariants = {};

      for (const name of Object.keys(themed)) {
        variants[name] = {
          ...themed[name],
          ...pickCodeTokens(code[name] ?? {}),
        };
      }

      renderVariants = variants;
      renderKey = key;
    } finally {
      glaze.configure({ contrastLevel: previousLevel });
    }
  }

  const variant = VARIANT_KEY[`${scheme}:${highContrast}`];
  // The fallback is for `contrastLevel: 100` only. There the normal variants
  // already *are* the high-contrast ones, so Glaze emits a single light/dark set
  // rather than duplicating it — and `highContrast` correctly resolves to the same
  // colors. At every other level the contrast variants are present and genuinely
  // escalated, so the fallback is not taken.
  const flat = renderVariants[variant] ?? renderVariants[scheme];
  const out: Tokens = {};

  // A region's tokens are inline custom properties, which cannot carry the
  // hairline media query, so a preview keeps the regular border colors.
  for (const name of Object.keys(flat)) {
    if (!name.endsWith(HAIRLINE_SUFFIX)) out[`#${name}`] = flat[name];
  }

  return out;
}

/**
 * Lazy proxy of {@link getPaletteTokens}. Prefer `getPaletteTokens()` in new
 * code. Property / enumeration access always reflects the current palette
 * config.
 */
export const PALETTE_TOKENS: Styles = lazyStyles(getPaletteTokens);
