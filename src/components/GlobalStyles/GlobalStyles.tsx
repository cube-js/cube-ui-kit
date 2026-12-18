import { useGlobalStyles, useRawCSS } from '@tenphi/tasty';

import { getTokens } from '../../tokens/all-tokens';
import { usePaletteValue } from '../../tokens/palette-config';
import { mergeStyleLayers } from '../../utils/styles';

import type { Styles } from '@tenphi/tasty';

interface GlobalStylesProps {
  bodyStyles?: { [key: string]: string };
  fonts?: boolean;
  fontDisplay?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
  publicUrl?: string;
  font?: string;
  monospaceFont?: string;
  /** @deprecated Tokens are now always applied via useGlobalStyles */
  applyLegacyTokens?: boolean;
}

/**
 * Body styles applied via useGlobalStyles.
 *
 * `fill` and `color` use scheme-aware Glaze tokens so the whole page flips
 * automatically when `<html data-scheme="dark">` (or `prefers-color-scheme: dark`)
 * is active — see `src/tokens/palette.ts` and `src/components/Root/Root.tsx`.
 */
const BODY_STYLES: Styles = {
  overscrollBehaviorY: 'none',
  fill: '#surface',
  font: true,
  '-webkit-font-smoothing': 'antialiased',
  '-moz-osx-font-smoothing': 'grayscale',
  margin: 0,
  padding: 0,
  color: '#surface-text-soft',
  preset: 't3',
  // oxlint-disable-next-line tasty/prefer-shorthand-property -- the page's own tracking, for text no preset styles: no preset carries it
  letterSpacing: '0.02em',
};

// Static CSS that doesn't depend on props
const STATIC_CSS = `
  @font-face {
    font-family: text-security-disc;
    src: url(data:font/woff2;base64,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) format('woff2');
  }

  kbd {
    font-family: var(--c2-font-family);
    font-weight: var(--c2-font-weight);
    font-size: var(--c2-font-size);
    border: var(--border-width) solid var(--dark-04-color);
    background-color: var(--surface-color);
    color: var(--dark-color);
    border-radius: var(--radius);
    padding: 0 var(--outline-width);
  }

  :not([data-qa$="Icon"]) > .tabler-icon {
    font-size: var(--icon-size);
    width: 1em;
    height: 1em;
    min-width: 1em;
    min-height: 1em;
    max-height: 1em;
    stroke-width: var(--stroke-width);
  }

  .cube-animation-spin {
    animation: cube-animation-spin 1s linear infinite;
  }

  @keyframes cube-animation-spin {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
  }

  /*
   * \`hidden\` (and Tasty's \`isHidden\`) must hide the element. The browser's
   * own \`[hidden]\` rule loses to any author rule that sets \`display\`, as a
   * component's styles do. \`until-found\` is left to the browser, which hides
   * it with \`content-visibility\` so find-in-page can still reveal it.
   */
  [hidden]:not([hidden='until-found' i]) {
    display: none !important;
  }

  b, strong {
    font-weight: var(--bold-font-weight, 700);
  }

  [type=reset], [type=submit], button, html [type=button] {
    -webkit-appearance: none;
  }

  /*
   * A touch long press here opens a context menu (\`bindTouchContextMenu\` in
   * Menu/touch-context-menu.ts), so iOS must not show its own link or
   * image callout over it. A link inside it that is not a menu target itself
   * keeps its callout: its long press is the browser's
   * (\`isNativeMenuTarget\` in Menu/context-menu-target.ts). So does a target
   * that leaves its long press to the browser (\`longPress: false\`), with
   * everything in it but a target of its own.
   */
  [data-context-menu] {
    -webkit-touch-callout: none;
  }

  [data-context-menu='no-long-press'] {
    -webkit-touch-callout: default;
  }

  [data-context-menu] a[href]:not([data-context-menu]) {
    -webkit-touch-callout: default;
  }

  code {
    font-family: var(--font-mono);
  }

  /*
   * Prism syntax highlighting.
   *
   * All token colors come from the scheme-aware Glaze \`code-*\` palette
   * (defined in src/tokens/palette.ts). Each \`code-*\` token has \`mode: 'auto'\`
   * with a numeric contrast floor of 4.5 against \`#surface\` so every token
   * reads at WCAG AA in light AND dark schemes (AAA in high-contrast).
   * Diff insertion / deletion re-use the adaptive \`success-*\` and \`danger-*\`
   * ramps for both the line bg and the token color.
   */
  code[class*="language-"],
  pre[class*="language-"] {
    color: var(--surface-text-color);
    background: none;
    font-family: var(--s3-font-family, var(--font-mono));
    text-align: left;
    font-weight: var(--s3-font-weight, 400);
    font-size: var(--s3-font-size, 14px);
    line-height: var(--s3-line-height, 20px);
    white-space: pre;
    word-spacing: normal;
    word-break: normal;
    word-wrap: normal;
    border-radius: 6px;
    border: none;

    -moz-tab-size: 4;
    -o-tab-size: 4;
    tab-size: 4;

    -webkit-hyphens: none;
    -moz-hyphens: none;
    -ms-hyphens: none;
    hyphens: none;
  }

  pre[class*="language-"]::-moz-selection, pre[class*="language-"] ::-moz-selection,
  code[class*="language-"]::-moz-selection, code[class*="language-"] ::-moz-selection {
    text-shadow: none;
    background: color-mix(in oklab, var(--primary-color) 20%, transparent);
  }

  pre[class*="language-"]::selection, pre[class*="language-"] ::selection,
  code[class*="language-"]::selection, code[class*="language-"] ::selection {
    text-shadow: none;
    background: color-mix(in oklab, var(--primary-color) 20%, transparent);
  }

  @media print {
    code[class*="language-"],
    pre[class*="language-"] {
      text-shadow: none;
    }
  }

  /* Code blocks */
  pre[class*="language-"] {
    overflow: auto;
  }

  :not(pre) > code[class*="language-"],
  pre[class*="language-"] {
    background: transparent;
  }

  /* Inline code */
  :not(pre) > code[class*="language-"] {
    border-radius: .3em;
    white-space: normal;
  }

  /* Diff (re-uses success/danger ramps; both bg and text adapt to scheme) */
  .token.inserted-sign {
    background-color: var(--success-bg-color);
    color: var(--success-text-color);
  }

  .token.inserted {
    color: var(--success-text-color);
  }

  .token.deleted-sign {
    background-color: var(--danger-bg-color);
    color: var(--danger-text-color);
  }

  .token.deleted {
    color: var(--danger-text-color);
  }

  /* Comments — subdued gray-ish, AA floor */
  .token.comment,
  .token.prolog,
  .token.doctype,
  .token.cdata {
    color: var(--code-comment-color);
  }

  /* Operators / punctuation — subdued purple, AA floor */
  .token.operator,
  .token.punctuation {
    color: var(--code-punctuation-color);
  }

  .namespace {
    opacity: .7;
  }

  /* Keywords / language constructs — violet */
  .token.boolean,
  .token.constant,
  .token.keyword,
  .token.atrule {
    color: var(--code-keyword-color);
    font-weight: 500;
  }

  /* Numbers / numeric entities — orange */
  .token.entity,
  .token.number {
    color: var(--code-number-color);
  }

  /* Strings / character literals / URLs — green */
  .token.string,
  .token.char,
  .token.attr-value,
  .token.url,
  .language-css .token.string,
  .style .token.string {
    color: var(--code-string-color);
  }

  /* Names: functions, class names, regex, variables — pink/coral */
  .token.function,
  .token.class-name,
  .token.regex,
  .token.important,
  .token.variable {
    color: var(--code-function-color);
  }

  /* HTML/XML tag names — same hue as keywords (see Colors / CodeSyntax) */
  .token.tag {
    color: var(--code-keyword-color);
  }

  /* Attributes / properties / selectors / built-ins — cyan */
  .token.attr-name,
  .token.property,
  .token.symbol,
  .token.key,
  .token.builtin,
  .token.selector {
    color: var(--code-attribute-color);
  }

  /*
   * prism-react-renderer flattens nested markup tokens and prefixes parent
   * types onto each leaf (e.g. \`token tag attr-value\`). Re-assert leaf
   * colors so the bare \`.token.tag\` rule does not wash the whole tag.
   */
  .token.tag.attr-name {
    color: var(--code-attribute-color);
  }

  .token.tag.attr-value {
    color: var(--code-string-color);
  }

  .token.tag.punctuation {
    color: var(--code-punctuation-color);
  }

  .token.important,
  .token.bold {
    font-weight: bold;
  }

  .token.italic {
    font-style: italic;
  }

  .token.entity {
    cursor: help;
  }
`;

export function GlobalStyles(props: GlobalStylesProps) {
  const { bodyStyles, font, monospaceFont } = props;

  // Re-resolve the tokens whenever the palette is re-seeded at runtime (see
  // `src/tokens/palette-config.ts`). Nothing else has to re-render: every color
  // in the kit compiles to `var(--<name>-color)`, so replacing this one rule
  // recolors the whole UI. `getTokens()` returns a new map only when the palette
  // changes, and taking it as the store value makes it the memo's dependency —
  // a version listed in the deps but never read is dropped by React Compiler.
  const tokens = usePaletteValue(getTokens);

  // Merge token styles with the base body styles, then the custom ones. Keys
  // are passed through as-is (tasty handles both camelCase and kebab-case).
  const bodyTokenStyles = mergeStyleLayers(tokens, BODY_STYLES, bodyStyles);

  // Apply tokens and body styles via useGlobalStyles.
  //
  // Replacement does not depend on the `id`: tasty keys its injection slot on
  // `id ?? selector`, so `'body'` on its own already disposes the previous block
  // before writing the new one — which is what removes stale `@hc` rules when the
  // palette is re-seeded, rather than shadowing them. The `id` buys two other
  // things. It gives the token block its own slot, so a host app calling
  // `useGlobalStyles('body', …)` for its own body styles cannot evict ours (and
  // vice versa) — they would otherwise share the `'body'` slot and dispose each
  // other on every change. And under SSR it makes the collector key stable and
  // last-write-wins, instead of content-hashed and first-write-wins.
  useGlobalStyles('body', bodyTokenStyles, { id: 'cube-ui-kit-tokens' });

  // Apply static CSS and font definitions via useRawCSS
  useRawCSS(() => {
    const fontValue = font ? `${font}, ` : '';
    const monospaceFontValue = monospaceFont ? `${monospaceFont}, ` : '';

    return `
  html {
    overscroll-behavior-y: none;
    --font-sans: ${fontValue}system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
    --font-mono: ${monospaceFontValue}ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  }
${STATIC_CSS}`;
  }, [font, monospaceFont]);

  return null;
}
