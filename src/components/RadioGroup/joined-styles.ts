import { mergeStyles } from '@tenphi/tasty';

import type { Styles } from '@tenphi/tasty';

// =============================================================================
// Joined button-group look, shared by `Radio.Group type="button"` and
// `ToggleGroup`. They keep their own semantics (radio group vs toggle buttons)
// and keyboard behaviour, but render one control: a row of buttons sized by
// their content that share their borders. Radio is the reference.
// `Button.Split` shares only its shadow (`JOINED_SHADOW_STYLES`).
//
// The join is keyed on the `joined` mod. RadioGroup and Radio set it for
// `type="button"`; ToggleGroup and its items always set it. The button layout
// in `JOINED_ITEM_STYLES` is not keyed: `Radio.Tabs` uses it too, under the
// segmented look (`Tabs/segmented-styles.ts`).
//
// `ToggleGroup/joined.browser.test.tsx` renders both controls and fails when
// their computed styles part.
// =============================================================================

/**
 * Same columns as `Item`, but none of them stretches — a button in a group is
 * sized by its content, not stretched like a list item. The label column still
 * has a zero minimum, the way `Item`'s `1sf` does, so a button given less room
 * than its label truncates the label instead of overflowing the button — which
 * is also what lets the auto tooltip (`tooltip` / `tooltip={true}`) fire.
 */
const BUTTON_COLUMNS =
  'max-content max-content minmax(0, max-content) max-content max-content max-content';

/**
 * A `block` description spans every column, and a spanning item's width goes
 * to the columns with an intrinsic minimum. With a zero-minimum label column
 * that is every column but the label's — so the description's width lands in
 * the empty icon / prefix / suffix columns and the button grows to label plus
 * description instead of the wider of the two. Only this layout keeps the
 * all-`max-content` columns, and with them a label that does not truncate.
 */
const BUTTON_BLOCK_COLUMNS =
  'max-content max-content max-content max-content max-content max-content';

/**
 * A joined group of raised buttons casts one shadow under the whole row, the
 * one a standalone button of its type casts, and its buttons cast none. One
 * shadow per button would break at every seam: the negative spread pulls each
 * one in from its edges. The group takes the buttons' outer radius, so the
 * shadow follows their corners.
 *
 * The children already carry their type, so the group reads it off them. A row
 * of primary buttons casts `$button-primary-shadow`; one with any outline or
 * outline-2 button casts `$button-shadow`, so a radio group whose selected
 * button turns primary keeps it. A `clear` row stays flat, and a classic radio
 * or a tabs segment never matches. One `:has()` with the list inside `:is()`:
 * jsdom 26 (nwsapi 2.2.20, still in Cube Cloud) throws on two `:has()` in one
 * selector list, for every element on the page, and never matches a lone
 * `:has(> [attr])` (`raised-buttons.test.tsx`).
 */
export const JOINED_SHADOW_STYLES: Styles = {
  '@outline-buttons':
    ':has(> :is([data-type="outline"], [data-type="outline-2"]))',
  '@primary-buttons': ':has(> :is([data-type="primary"]))',
  radius: true,
  shadow: {
    '': false,
    '@primary-buttons': '$button-primary-shadow',
    '@outline-buttons': '$button-shadow',
  },
};

/**
 * The group: a row of buttons sized by their content, with the join on top.
 * The row layout is not keyed: RadioGroup uses it for its other layouts too,
 * and sets their `flow` itself. Its classic layout also replaces the sizing
 * (`width`, `whiteSpace`, `flexShrink`), so its labels wrap (`RadioGroup.tsx`).
 *
 * Joined, it has no gap, so the buttons can overlap by one border width (see
 * `JOINED_ITEM_STYLES`), and it isolates its stacking, so a raised button stays
 * inside the group and never paints over a consumer's sticky header or overlay
 * — a selected button stays raised for as long as it is selected.
 *
 * `gap` has no `''` key: `mergeStyles(styles, JOINED_GROUP_STYLES)` appends it
 * to the group's own map, which keeps its default for the other layouts.
 */
export const JOINED_GROUP_STYLES: Styles = mergeStyles(JOINED_SHADOW_STYLES, {
  display: 'flex',
  placeItems: 'stretch',
  placeContent: 'stretch',
  width: {
    '': 'max-content max-content initial',
    // In a field its style props size, the group fills the field as every
    // other input does.
    'fill-width': 'auto',
  },
  flexShrink: 0,
  whiteSpace: 'nowrap',
  // oxlint-disable-next-line tasty/require-default-state -- extends the group's own map (see above)
  gap: { joined: 0 },
  isolation: { '': 'auto', joined: 'isolate' },
});

/**
 * One button: an `Item` sized by its content, with the join on top.
 *
 * The corner radius is shared, so the first and last buttons keep only their
 * outer corners and the middle ones go square. Every button but the first
 * overlaps its neighbour by one border width, so two neighbours draw one line
 * between them.
 *
 * The selected button is raised above its neighbours, so its brand-tinted
 * border shows on all four sides: otherwise the next button would paint over
 * its right edge. A keyboard-focused button goes above the selected one, so its
 * ring is never covered. Hover changes no border, so it raises nothing.
 */
export const JOINED_ITEM_STYLES: Styles = {
  preset: 't3m / tight',
  flexGrow: 1,
  // Same areas as `Item`. The `description` rows have to be repeated here
  // because a plain string would replace `Item`'s whole state map and leave
  // the description without a grid area to land in.
  gridTemplate: {
    '': `"icon prefix label suffix rightIcon actions" auto / ${BUTTON_COLUMNS}`,
    'description=inline': `"icon prefix description suffix rightIcon actions" auto / ${BUTTON_COLUMNS}`,
    'description=inline & has-label': `"icon prefix label suffix rightIcon actions" auto "icon prefix description suffix rightIcon actions" auto / ${BUTTON_COLUMNS}`,
    'description=block': `"icon prefix label suffix rightIcon actions" auto "description description description description description description" auto / ${BUTTON_BLOCK_COLUMNS}`,
  },
  placeContent: 'center',
  shadow: {
    '': false,
  },
  radius: {
    '': true,
    'joined & !:last-child': '1r left',
    'joined & !:first-child': '1r right',
    'joined & !:first-child & !:last-child': 0,
  },
  margin: {
    '': 0,
    'joined & !:first-child': '-1bw left',
  },
  // Extends `Item`'s `width`. A neighbour covers one border width of each side,
  // so a joined xsmall button (24px) would keep less than the 24px target WCAG
  // 2.5.8 asks for; two border widths more keep it whole. `Item`'s wider minimum
  // for an icon with a right icon moves after it, so it still wins.
  // oxlint-disable-next-line tasty/require-default-state -- extends `Item`'s own map
  width: {
    'joined & size=xsmall': 'min ($size + 2bw)',
    'has-icon & (has-right-icon | (has-actions & inside-wrapper))': '@inherit',
  },
  zIndex: {
    '': 'auto',
    'joined & selected': 1,
    'joined & focused': 2,
  },

  Label: {
    placeSelf: {
      '': 'center start',
      '!has-prefix & !has-suffix & !has-icon & !has-right-icon': 'center',
    },
  },
};
