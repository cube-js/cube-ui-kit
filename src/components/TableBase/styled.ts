import { keyframes, mergeStyles, tasty } from '@tenphi/tasty';

import { Action } from '../Action/Action';
import { Item } from '../Item/Item';

import { SCROLL_FADE_WIDTH } from './row-reveal';

import type { Styles } from '@tenphi/tasty';

/**
 * The refresh sweep: a band of reduced opacity travelling left to right, the
 * way ag-grid marks a grid that is reloading.
 *
 * A mask rather than a coloured overlay, so the band genuinely lowers the
 * content's opacity instead of painting a surface-coloured stripe over it. That
 * costs nothing in theming — the gradient is pure black and alpha, with no
 * colour token to resolve — and it stays correct on any backdrop.
 *
 * `mask-position` runs 100% → 0% because a mask wider than its box moves the
 * OPPOSITE way to the position value: raising it slides the image left, which
 * would send the band right to left.
 */
const refreshSweep = keyframes({
  '0%': { 'mask-position': '100% 0' },
  '100%': { 'mask-position': '0% 0' },
});

/**
 * The loading line's highlight, crossing the line from -14% to 114% of its
 * width, as Cloud's tables sweep their header border. The image is three
 * lines wide with the highlight in its middle, so a position of
 * `(1.5 - highlight) / 2` puts it there: 82% to 18%. At 82% it sits wholly
 * before the line, so the animation's delay shows nothing.
 */
const loadingLineSweep = keyframes({
  '0%': { 'background-position': '82% 0' },
  '100%': { 'background-position': '18% 0' },
});

/** Under reduced motion the line only appears, after the same delay. */
const loadingLineAppear = keyframes({
  '0%': { opacity: 0 },
  '100%': { opacity: 1 },
});

/**
 * A fade over the columns at one side of the scroller, shown while there is
 * more to scroll to on that side (`ScrollFadeStart`, `ScrollFadeEnd`). The
 * `more-start` and `more-end` states come from `useScrollability`.
 *
 * It is the scroller's pseudo-element, in the table's own grid area: as tall as
 * the rows, so it never covers the room below them, and sticky beside the
 * pinned columns, whose widths `TableView` sets. A layer over the scroller, as
 * `FocusRing` is, would cover that room and the scrollbar.
 */
const SCROLL_FADE_STYLES: Styles = {
  hide: {
    '': true,
    'scroll-x & scroll-fade': false,
    // The table dims while it reloads, and a fade at full strength would stand
    // out from it.
    stale: true,
    // It would keep the kit's surface color over the system's.
    '@media(forced-colors: active)': true,
  },
  content: '""',
  gridArea: '1 / 1',
  position: 'sticky',
  width: `${SCROLL_FADE_WIDTH}px`,
  // Above the sticky header and the pinned rows.
  zIndex: 3,
  pointerEvents: 'none',
  transition: 'opacity',
};

/**
 * Geometry shared by the cells of every row group. They cannot share a
 * sub-element key, so they share a const — the same technique `Item.tsx` uses
 * for `DEFAULT_ICON_STYLES`.
 */
const CELL_STYLES: Styles = {
  boxSizing: 'border-box',
  // Row height lives on the CELLS, not the `<tr>`: table layout ignores
  // `min-height` on a row, and sizes it from its cells instead. `height` on a
  // cell is treated as a minimum, so a wrapping or auto-height cell still grows
  // the row.
  //
  // Cells are `border-box` and carry the 1px row separator, so the border is
  // added on top: `$row-height` is the content box, and a default row occupies
  // 41px in total.
  height: '($row-height + 1bw)',
  padding: '$cell-padding-y $cell-padding-x',
  textAlign: {
    '': 'start',
    '@own(align=center)': 'center',
    '@own(align=end)': 'end',
  },
  verticalAlign: 'middle',
  overflow: 'hidden',
  // An `autoHeight` column wraps and lets its row grow. `height` on a cell is a
  // minimum in table layout, so the declared row height stays the floor.
  whiteSpace: { '': 'nowrap', '@own(wrap)': 'normal' },
  blockPadding: { '': '$cell-padding-y', '@own(wrap)': '1x' },
  // The checkbox column is a square affordance, not content: it centres its
  // control and contributes no inline padding of its own.
  inlinePadding: {
    '': '$cell-padding-x',
    '@own(kind=selection) | @own(kind=actions)': 0,
  },
  // Pinned cells overlay the scrolling ones, so they must be opaque. Reading
  // the row's inherited paint tokens means every row state is matched for free
  // — no duplicated state matrix, no chance of the two drifting apart.
  // Reading the row's inherited paint tokens means every row state is matched
  // for free. A selected cell steps out of that and takes a flat accent tint:
  // without it a wide range is a mesh of per-cell rings rather than one block,
  // and the row's hover would keep moving underneath a selection the user has
  // already committed to.
  /**
   * One more level of indirection than the row publishes, and the level a
   * per-column tint plugs into.
   *
   * An untinted cell is simply its row. A tinted one swaps its own base and text
   * — see `column-tint.ts`, which generates a `@own(tint=…)` branch per distinct
   * column colour and merges it in through `styles.Cell` / `styles.HeaderCell`.
   *
   * The tint is pre-composed into the BASE rather than mixed in as a second
   * overlay, because the cell's fill is one overlay over one base
   * (`#cell-base+#row-overlay.$row-overlay-weight`) and the interaction paint is
   * that overlay. That is what keeps hover, focus, selection and
   * drop-target working over a tinted column instead of being displaced by it —
   * and it is why the row band has to reach the cell (`data-odd` is mirrored onto
   * body cells) rather than staying on the `<tr>`.
   */
  '#cell-base': '#row-base',
  '#cell-text': '#row-text',
  fill: {
    '': '#cell-base+#row-overlay.$row-overlay-weight',
    '@own(cell-selected)': '#cell-base+#purple.1',
  },
  color: '#cell-text',
  opacity: '$dim',
  position: { '': 'static', '@own(pin=start | pin=end)': 'sticky' },
  inlineInset: {
    '': 'auto',
    '@own(pin=start)': '$pin-offset start',
    '@own(pin=end)': '$pin-offset end',
  },
  // Linked text and controls sit at 1 within the row; pins must cover them.
  zIndex: { '': 'auto', '@own(pin=start | pin=end)': 2 },
  // The innermost pinned column needs an edge, or content scrolling underneath
  // reads as part of the pinned group. An inset box-shadow rather than a border
  // so it costs no column width, and `#border` rather than `#shadow` so it
  // matches the row dividers instead of reading as a hard black line on a dark
  // surface.
  // The pinned column's edge, and the selected cell's ring. Both are inset
  // shadows and both share this map, so the two compose rather than one
  // clobbering the other on a pinned selected cell.
  //
  // The edge shows only while the table scrolls sideways (`scroll-x`): with
  // nothing passing under the pin, it would only divide one column from the
  // next, which a table without column dividers does nowhere else.
  //
  // The ring is a shadow rather than an `outline`: an outline is drawn OUTSIDE
  // the box, over the row divider above and the column rule to the left. An
  // inset shadow lands exactly on the cell's own edges and costs no layout.
  shadow: {
    '': false,
    'scroll-x & @own(pin-edge) & @own(pin=start)': 'inset -1bw 0 0 0 #border',
    'scroll-x & @own(pin-edge) & @own(pin=end)': 'inset 1bw 0 0 0 #border',
    '@own(cell-selected)': 'inset 0 0 0 $ring-width #purple',
    'scroll-x & @own(cell-selected) & @own(pin-edge) & @own(pin=start)':
      'inset 0 0 0 $ring-width #purple, inset -1bw 0 0 0 #border',
    'scroll-x & @own(cell-selected) & @own(pin-edge) & @own(pin=end)':
      'inset 0 0 0 $ring-width #purple, inset 1bw 0 0 0 #border',
  },
  // The keyboard's active cell, body or header: an outline pulled inside the
  // cell, so it lands on the cell's own edges as the shadows do and survives
  // forced colors, which drop every shadow. Twice the selection ring, so it
  // still reads inside a selected range.
  outline: {
    '': 'none / (-2 * $ring-width)',
    '@own(:focus-visible)': '(2 * $ring-width) #focus / (-2 * $ring-width)',
  },
  // The frame's rounded corner, mirrored onto the cell that meets it. Without
  // it a selected cell there has its ring sliced off at 45°, since the root
  // clips with a radius. One border-width smaller than the frame's, because the
  // cell sits inside the frame's own border.
  radius: {
    '': 0,
    // `1cr` is the card radius (`--card-radius`), used directly rather than
    // aliased onto a token of our own — and emphatically not onto `$radius`,
    // which is the kit's GLOBAL radius. Declaring that here handed every
    // Button, Input and Tag rendered inside a cell the card's 10px instead of
    // the 6px they inherit everywhere else, and took every `1r`/`2r` unit in
    // the subtree with it.
    '@own(corner=start)': '(1cr - 1bw) bottom-left',
    '@own(corner=end)': '(1cr - 1bw) bottom-right',
    // One cell across the whole row.
    '@own(corner=both)': '(1cr - 1bw) bottom',
  },
  // The vertical rule, resolved in two steps so the border maps below stay
  // small. `$column-rule` is the TABLE's answer (root-level `column-dividers`);
  // this narrows it per cell.
  //
  // A WIDTH rather than a colour. A transparent 1px border still occupies its
  // px: with `border-box` cells that quietly took a pixel of content width from
  // every column of every table, dividers or not.
  //
  // The trailing column is exempt: its rule lands flush against the frame in
  // `card` shape and reads as a doubled edge, and in `plain` shape it is a line
  // hanging off the end of the table with nothing after it. A card table whose
  // columns end short of its frame (`trailing-space`, from `TableView`) keeps
  // it: the frame closes the grid's other three sides, and the rule this one.
  '$column-divider': {
    '': '$column-rule',
    '@own(last-column)': '0px',
    '@own(last-column) & shape=card & trailing-space': '$column-rule',
  },
  transition: 'fill',
};

/**
 * The keyboard's focus on a drop line, which makes the line thicker. Pulled in
 * over the line, so the two read as one.
 *
 * `@own`, not a bare `:focus-visible`: a sub-element's state keys resolve
 * against the ROOT, so the plain form asks whether the whole table is focused.
 */
const DROP_LINE_OUTLINE = {
  '': 'none / (-1 * $ring-width)',
  '@own(:focus-visible)': '(2 * $ring-width) #purple / (-1 * $ring-width)',
};

/**
 * A row-spanning caption's label, held at the start of the scrollport so it
 * stays readable when the row scrolls past its original column. Shared by
 * section captions and full-width rows, through a const as `CELL_STYLES` is.
 */
const CAPTION_LABEL_STYLES: Styles = {
  position: 'sticky',
  inlineInset: '$cell-padding-x start',
  width: 'initial fit-content ($section-viewport-width - 2 * $cell-padding-x)',
};

export const TableElement = tasty({
  qa: 'Table',
  styles: {
    /* ── tokens the root owns ─────────────────────────────────────────── */
    // Rows are 40px at the default size and the header is one step tighter at
    // 32px — the proportion the Cloud tables use. Each is the content height;
    // the 1px separator is added on top (see `CELL_STYLES.height`).
    '$row-height': {
      '': '$size-lg',
      'size=xsmall': '$size-sm',
      'size=small': '$size-md',
      'size=large': '$size-xl',
      'size=xlarge': '7x',
    },
    '$header-height': {
      '': '$size-md',
      'size=xsmall': '$size-xs',
      'size=small': '$size-sm',
      'size=large': '$size-lg',
      'size=xlarge': '$size-xl',
    },
    // The whole `<thead>`, where pinned-top rows stick. `TableView` sets the
    // measured height while there are pinned-top rows, since grouped and
    // wrapped headers are taller than one row, and 0 when the header is
    // hidden; this is one row and its border.
    '$head-height': '($header-height + 1bw)',
    // The loading line's width, which `TableView` sets to the header's
    // visible width while the line shows.
    '$loading-line-width': '100%',
    // The pinned columns' widths, which `TableView` sets: a scroll fade sits
    // beside them.
    '$pinned-start-width': '0px',
    '$pinned-end-width': '0px',
    // 16px. Matches the `cellHorizontalPadding` the Cloud tables ship (ag-grid's
    // own default is 15px, which is off the 8px grid).
    '$cell-padding-x': '2x',
    '$cell-padding-y': 0,
    '$pin-offset': '0px',
    $dim: 1,
    '$link-decoration': 'none',
    '$resizer-hit': '1x',
    '$resizer-offset': '-.5x',
    '$resizer-line-width': '1bw',
    '#resizer-line': '#clear',
    // Vertical rules between columns: on for a grid read down a column, off for
    // a list read across a row. See `TableView`'s `hasColumnDividers`.
    '$column-rule': { '': '0px', 'column-dividers': '1bw' },
    // The two row bands. `Row` picks one for its `#row-base`, and a merged
    // cell picks its run's, so the band colours live in one place.
    '#row-band': '#surface',
    '#row-band-odd': '#surface-2',
    // Neutral defaults so a cell rendered outside a row still paints sanely.
    '#row-base': '#surface',
    '#row-overlay': '#surface-text',
    '$row-overlay-weight': 0,
    '#row-text': '#surface-text',
    // The cell-level pair defaults to the row's, and a tinted column overrides
    // its own — see `CELL_STYLES`. Declared here too so the chain has a root even
    // for a cell that is somehow outside a row.
    '#cell-base': '#row-base',
    '#cell-text': '#row-text',

    /* ── frame ────────────────────────────────────────────────────────── */
    display: 'grid',
    gridRows: 'max-content minmax(0, 1fr) max-content',
    gridColumns: 'minmax(0, 1fr)',
    position: 'relative',
    // A stacking context of its own, so the scroller's `zIndex: -1` puts it
    // under the toolbar and the footer rather than under the frame's fill.
    isolation: 'isolate',
    boxSizing: 'border-box',
    // A `plain` table has no frame, so the frame paints nothing: the toolbar,
    // the footer, the scrollbar's gutter and the room beside or below columns
    // and rows that end short show whatever the table sits on. Painting the
    // scroller instead left a white notch in a classic scrollbar's gutter beside
    // the header. A `card` is the frame, and all of them sit inside it.
    fill: { '': '#clear', 'shape=card': '#surface' },
    color: '#surface-text',
    radius: { '': 0, 'shape=card': '1cr' },
    border: { '': false, 'shape=card': true },
    overflow: 'hidden',
    // Bounded by the consumer (`height` / `maxHeight`). There is no page-scroll
    // mode: an unbounded table simply sizes to its content.
    height: 'max 100%',

    /* ── the single scroller ──────────────────────────────────────────── */
    Scroller: {
      $: '>',
      gridRow: 2,
      position: 'relative',
      /**
       * Under the frame's other children, the footer and the toolbar.
       *
       * Safari sizes a scroller's clip to whole CSS pixels. With hairline
       * borders (`1bw` is `.5px` on dense screens) the scroller's height ends
       * in a half pixel, so its rows spill half a pixel onto the footer. The
       * scroller is positioned and the footer is not, so those rows painted
       * over the footer's top border and hid it. Below them, they fall under
       * it. The frame's `isolation` keeps this above the frame's own fill.
       */
      zIndex: -1,
      overflow: 'auto',
      // One grid area as wide as the table and as tall as its rows, for the
      // scroll fades to stick within. A plain box is only as wide as the
      // scrollport, and a sticky child stops at its edge.
      display: { '': 'block', 'scroll-x': 'grid' },
      alignContent: 'start',
      /**
       * No focus ring of its own.
       *
       * The scroller takes `tabIndex={-1}` so the range's shortcuts (Escape,
       * ⌘/Ctrl+C) have somewhere to land and focus can park here when a window
       * unmounts the focused cell or row. It is a mechanism, not a control the
       * user aimed at — but the browser does not know that, and drew its
       * default `outline: auto` around the whole scrollport. Three edges are
       * clipped by the frame's `overflow: hidden`, so what actually shipped was
       * a stray line across the bottom of the table, right above the footer.
       *
       * Under keyboard cell navigation, focus parked here is the grid's only
       * focus, so it does get a ring, on `FocusRing`: an outline here would
       * paint under the sticky header and the pinned cells.
       *
       * `'none'`, not `false` — tasty reads `false` as "no ring of the kit's
       * own" and emits no declaration at all, which leaves the browser's default
       * in place. Verified: with `false` the Scroller's rule carried no
       * `outline` property.
       */
      outline: 'none',
      // A reserved gutter stops an appearing scrollbar from reflowing every
      // column. With one scroller for head and body there is nothing else to
      // keep in sync — this is the whole reason for the native-table design.
      scrollbar: 'thin stable',
      // Locked per axis, and only on an axis that can actually scroll.
      //
      // `none` rather than `contain`: both stop a swipe at the scroll edge from
      // chaining to the page — which is what keeps a horizontal flick from
      // triggering browser back-navigation — but `contain` still allows the
      // rubber-band bounce, and bouncing a table drags its rows away from the
      // sticky header and shows blank surface behind them.
      //
      // The non-scrollable axis stays `auto` on purpose. Chrome applies
      // overscroll rules to any `overflow: auto` element, including one whose
      // content fits, so locking both axes unconditionally makes a five-row
      // table swallow the wheel and pin the page behind it.
      // While a range drag is in progress the pointer is painting cells, not
      // text — without this a drag across the grid leaves every cell it passed
      // highlighted blue underneath the range.
      userSelect: { '': 'auto', 'range-dragging': 'none' },
      overscrollBehavior: {
        '': 'auto',
        'scroll-x & scroll-y': 'none',
        'scroll-x & !scroll-y': 'none auto',
        '!scroll-x & scroll-y': 'auto none',
      },
    },

    ScrollFadeStart: mergeStyles(SCROLL_FADE_STYLES, {
      $: '> Scroller::before',
      justifySelf: 'start',
      inlineInset: '$pinned-start-width start',
      image: 'linear-gradient(to right, #surface, #surface.0)',
      opacity: { '': 0, 'more-start': 1 },
    }),
    ScrollFadeEnd: mergeStyles(SCROLL_FADE_STYLES, {
      $: '> Scroller::after',
      justifySelf: 'end',
      inlineInset: '$pinned-end-width end',
      image: 'linear-gradient(to left, #surface, #surface.0)',
      opacity: { '': 0, 'more-end': 1 },
    }),

    Table: {
      $: '> Scroller >',
      // Under the scroll fades, which share its area.
      gridArea: '1 / 1',
      // The body's surface under the cells, as wide and tall as the columns and
      // rows. A dimmed or dragged row is translucent, and so is a virtual
      // window's spacer, so without it a `plain` table's page would show
      // through them. The gutter and the room below the last row stay the
      // page's: the frame's comment says why.
      fill: '#surface',
      // The whole table fades while a refresh is in flight — header included.
      // Dimming only the rows left the header at full strength, which read as
      // though the columns were current and only the data was not.
      opacity: { '': 1, stale: 0.5 },
      // `#black` throughout, but only its ALPHA is doing anything: a gradient
      // mask defaults to `mask-mode: alpha`, so the colour channel is discarded
      // and `#black.4` is simply "40% through". Any opaque token would render
      // identically — `#black` is the conventional way to write it.
      maskImage: {
        '': 'none',
        stale:
          'linear-gradient(90deg, #black 0%, #black 35%, #black.4 50%, #black 65%, #black 100%)',
        // A flat, fully opaque mask is a no-op, so there is nothing to sweep —
        // the table still fades, it just does not move. A loading state can
        // last a long time, and this one would otherwise animate continuously
        // beside the data with no way to stop it.
        '@reduced-motion': 'linear-gradient(90deg, #black 0%, #black 100%)',
      },
      // Three times the width, so the band is a third of the table and there is
      // an opaque stretch either side of it. The default `repeat` tiles
      // seamlessly, both ends of the gradient being fully opaque.
      //
      // oxlint's `tasty(known-property)` flags this — its property list has
      // `maskImage` but not `maskSize`, in either spelling. Tasty passes an
      // unknown key through as raw CSS, so it emits fine: verified computing to
      // `300% 100%` with the sweep running. The warning is the linter's gap.
      maskSize: '300% 100%',
      animation: {
        '': 'none',
        stale: `${refreshSweep} 1.4s linear infinite`,
      },
      // Belt and braces with the flat mask above, and the same shape `Spin`
      // already uses.
      animationPlayState: {
        '': 'running',
        '@reduced-motion': 'paused',
      },
      transition: 'opacity',
      // `fixed` makes `<colgroup>` authoritative, so the header and the body
      // are guaranteed to agree on every column width.
      tableLayout: 'fixed',
      // `separate` is required: with `collapse`, a sticky `<thead>` loses its
      // borders and they scroll away with the content.
      borderCollapse: 'separate',
      borderSpacing: 0,
      // The exact width is set inline from the resolved layout; this is only
      // the pre-measurement fallback.
      width: '100%',
      preset: 't3',
    },

    /* ── head ─────────────────────────────────────────────────────────── */
    Head: {
      $: '> Scroller > Table >',
      position: { '': 'static', 'sticky-header': 'sticky' },
      inset: { '': 'auto', 'sticky-header': '0 top' },
      zIndex: 2,
      // The select-all checkbox's, as a row's (`Row`): under
      // `auto-hide-selection` while any part of the header is hovered or holds
      // focus. The whole head rather than one row, as the checkbox's cell
      // spans every row of a grouped header.
      '$selection-shown': {
        '': 1,
        'auto-hide-selection': 0,
        'auto-hide-selection & (@own(:hover) | @own(:focus-within) | @media(hover: none))': 1,
      },
    },
    HeadRow: {
      $: '> Scroller > Table > Head >',
      position: 'relative',
      // Header rows never carry interaction paint; neutralise the inherited
      // tokens so nothing can leak in from a row above.
      '#row-base': '#surface-2',
      '$row-overlay-weight': 0,
      '#row-text': '#dark-03',
      $dim: 1,
    },
    HeaderGroupCell: mergeStyles(CELL_STYLES, {
      $: '> Scroller > Table > Head > HeadRow >',
      padding: 0,
      inlinePadding: 0,
      height: '($header-height + 1bw)',
      // `isHeaderWrapped`: labels wrap at word boundaries, and the row grows to
      // the tallest one, since `height` on a cell is only a minimum.
      whiteSpace: { '': 'nowrap', 'header-wrapped': 'normal' },
      preset: 't3m',
      border: '1bw #border bottom, $column-divider #border right',
      fill: '#surface-3',
      userSelect: 'none',
      position: { '': 'relative', '@own(pin=start | pin=end)': 'sticky' },
      overflow: 'hidden',
      zIndex: { '': 'auto', '@own(pin=start | pin=end)': 3 },
    }),
    HeaderCell: mergeStyles(CELL_STYLES, {
      $: '> Scroller > Table > Head > HeadRow >',
      // No padding at all: the `Item` inside fills the cell edge to edge and
      // supplies the indent itself, per side. That is what lets a leading icon
      // sit tighter than text and a trailing icon sit flush — see
      // `TableHeaderItem`.
      //
      // `inlinePadding` as well as `padding`: the shared cell styles set the
      // inline padding for the checkbox column, and the `padding-inline` it
      // arrives as from `CELL_STYLES` outlives a `padding: 0` written after it.
      padding: 0,
      inlinePadding: 0,
      height: '($header-height + 1bw)',
      // As on `HeaderGroupCell`.
      whiteSpace: { '': 'nowrap', 'header-wrapped': 'normal' },
      // The header's typography lives here rather than on the `Item`, so a
      // consumer can restyle it through `headerCellStyles` / `styles.HeaderCell`.
      // The adapter supplies the real default via `headerPreset`; this is only
      // the fallback for a `TableView` rendered without one.
      preset: 't3m',
      border: '1bw #border bottom, $column-divider #border right',
      zIndex: {
        '': 'auto',
        '@own(lifted)': 1,
        '@own(pin=start | pin=end)': 3,
      },
      // No fill on hover: a sortable header previews its arrow instead
      // (`$sort-hint`), as Cloud's tables keep their header still. An open
      // column menu marks the column it acts on.
      fill: {
        '': '#cell-base+#row-overlay.$row-overlay-weight',
        '@own(menu-open)': '#cell-base+#surface-text.04',
      },
      // `pointer` wins on a sortable header: sorting is the primary action, and a
      // native drag needs movement while a click does not, so both still work.
      // `grab` is only honest where there is nothing else to click.
      cursor: {
        '': 'default',
        '@own(sortable)': 'pointer',
        '@own(draggable) & !@own(sortable)': 'grab',
        '@own(dragging)': 'grabbing',
      },
      // As on `Row`: faded under a pointer drag, lifted in a keyboard one.
      opacity: { '': 1, '@own(dragging) & !@own(lifted)': 0.4 },
      '#row-base': { '': false, '@own(lifted)': '#surface' },
      // oxlint-disable-next-line tasty/require-default-state -- extends `CELL_STYLES`' map
      shadow: { '@own(lifted)': '0 1x 3x #shadow' },
      // Drawn as an outline, so the cell keeps its size. Forced colors drop the
      // shadow and draw the grid's lines as strong, so it is thicker there.
      // oxlint-disable-next-line tasty/require-default-state -- extends `CELL_STYLES`' map
      outline: {
        '@own(lifted) & !@own(:focus-visible)': '1bw #border / -1bw',
        '@own(lifted) & !@own(:focus-visible) & @media(forced-colors: active)':
          '(2 * $ring-width) #border / (-2 * $ring-width)',
      },
      userSelect: 'none',
      // The containing block for `Resizer`. Cells are `static` by default, so
      // without this every handle resolves against the scroller instead and
      // they all stack up at its right edge.
      position: { '': 'relative', '@own(pin=start | pin=end)': 'sticky' },
      // A cell clips its overflow so a long label cannot bleed into its
      // neighbour, but the resize handle straddles the boundary on purpose and
      // would lose its outer half. Only cells that actually have one opt out.
      overflow: { '': 'hidden', '@own(resizable)': 'visible' },
      /**
       * How visible the sort arrow is when the column is NOT sorted — read by
       * `SortIndicator`.
       *
       * Published as an inherited custom property because a sub-element's state
       * keys resolve against the ROOT, not its DOM parent: from inside
       * `SortIndicator`, `@own(:hover)` asks whether the 16px arrow itself is
       * hovered, not the header cell it sits in. Same mechanism as `$dim` and
       * `$resizer-offset`.
       *
       * `:focus-visible` as well as `:hover`, so a keyboard user gets the same
       * hint.
       */
      '$sort-hint': {
        '': 0,
        '@own(sortable) & (@own(:hover) | @own(:focus-visible))': 0.4,
      },
      // How far the handle hangs past this cell's trailing edge — read by
      // `Resizer`. Published as an inherited custom property rather than asked
      // for from the handle with `@parent(...)`: a sub-element's state keys
      // resolve against the ROOT, so the handle cannot ask about the cell it
      // sits in (the same reason `#row-base` and `$link-decoration` exist).
      //
      // The trailing column has no neighbour to straddle. Left hanging, it puts
      // half its width past the table and the scroller gains a few pixels of
      // horizontal scroll onto blank space.
      '$resizer-offset': { '': '-.5x', '@own(last-column)': '0px' },
    }),

    /**
     * The column resize handle, on the header cell's trailing edge.
     */
    Resizer: {
      $: '> Scroller > Table > Head > HeadRow > HeaderCell >',
      position: 'absolute',
      // Centred on the boundary rather than tucked inside the cell: a handle
      // you can only grab from one side of the line is half a target, and the
      // focus ring would sit visibly off to the left of the edge it resizes.
      // The right offset is half of `$resizer-hit`.
      inset: '0 top bottom, $resizer-offset right',
      // A 1px line is impossible to grab, so the hit area is wider than it.
      width: '$resizer-hit',
      zIndex: 2,
      cursor: 'col-resize',
      touchAction: 'none',
      outline: {
        '': 'none / $outline-offset',
        '@own(:focus-visible)': '$ring-width #focus / $outline-offset',
      },

      /**
       * The line is a real child, not `&::after`: state maps inside a
       * pseudo-element block do not compile — `width` and `fill` both came out
       * empty — so the handle's own state is published as tokens instead, the
       * same mechanism `#row-base` and `$link-decoration` use.
       */
      // Drawn at rest so the handle is discoverable — except when the table
      // already rules its columns, where the cell's own border is that line and
      // a second one 4px away reads as a doubled edge. (`column-dividers` has no
      // `@own`: bare keys resolve against the root, which is where it lives.)
      '#resizer-line': {
        '': '#border',
        'column-dividers': '#clear',
        '@own(:hover) | @own(:focus-visible)': '#purple',
      },
      // At rest the line is the column rule, so it is a border width. On hover
      // or focus it is a marker line in device pixels, like the drop indicators.
      '$resizer-line-width': {
        '': '1bw',
        '@own(:hover) | @own(:focus-visible)': '2px',
      },
    },

    /**
     * The visible column edge. Drawn at rest rather than only on hover — an
     * affordance you have to find by hovering an 8px strip is one nobody finds.
     * A table that rules its columns already draws that edge, so there the line
     * only appears under the cursor (see `#resizer-line`).
     */
    ResizerLine: {
      $: '> Scroller > Table > Head > HeadRow > HeaderCell > Resizer >',
      // Absolute rather than flex-aligned: `placeContent` maps to
      // `align-content justify-content`, so the obvious-looking `'end center'`
      // silently centred the line instead of ending it.
      //
      // Centred inside the handle, which is itself centred on the boundary, so
      // the line lands exactly on the edge it represents and a thicker hover
      // state grows evenly to both sides.
      position: 'absolute',
      inset: '0 top bottom, 50% left',
      translate: '-50% 0',
      width: '$resizer-line-width',
      fill: '#resizer-line',
      transition: 'theme',
    },

    /**
     * Where a dragged column would land.
     *
     * A distinct sub-element NAME from the row's `DropIndicator` rather than a
     * second selector chain on the same one: two entries whose chains differ is
     * exactly the shape that produced an indicator matching nothing at all.
     *
     * Positioned fully INSIDE the cell box. `HeaderCell` is `overflow: hidden`
     * and only opts out to `visible` when it is resizable, so the centred
     * `translate: -50%` the resizer line uses would lose its outer half on every
     * non-resizable column.
     */
    ColumnDropIndicator: {
      $: '> Scroller > Table > Head > HeadRow > HeaderCell >',
      position: 'absolute',
      // Logical on both axes, so no physical side overlaps a logical one.
      blockInset: 0,
      // A marker line in device pixels, not a border.
      '$drop-indicator-size': '2px',
      width: '$drop-indicator-size',
      inlineInset: {
        '': 'auto',
        '@own(position=before)': '0 start',
        '@own(position=after)': '0 end',
      },
      opacity: { '': 0, '@own(drop-target)': 1 },
      // Forced colors keep a system color, and repaint any other with the page's.
      fill: { '': '#purple', '@media(forced-colors: active)': 'Highlight' },
      radius: '1r',
      outline: DROP_LINE_OUTLINE,
      // Above the pinned header cell (3) and the resize handle (2).
      zIndex: 4,
    },

    /**
     * Centres the checkbox in its cell. A `<td>` cannot be a flex container
     * without dropping out of table layout, so the centring lives on a wrapper
     * inside it.
     *
     * Descendant rather than direct-child, so one entry covers both the header
     * cell and the body cells.
     */
    /**
     * The stretched row link. A `<tr>` cannot be wrapped in an `<a>`, so the
     * anchor sits in the row-header cell and covers the row through `inset`.
     * Its text comes from the row-header cell, so the accessible name is the
     * row's name rather than "link".
     *
     * Below the cells' own content in the stacking order, so an in-cell button
     * or menu trigger still takes its own clicks.
     */
    RowLink: {
      $: '> Scroller > Table > Body > Row > Cell >',
      position: 'absolute',
      inset: 0,
      zIndex: 0,
      // The row already paints hover and focus; the link must add nothing.
      fill: '#clear',
      radius: 0,
      outline: {
        '': 'none',
        // Keyboard focus still has to be visible, even though the row is what
        // the user perceives as focused.
        focused: '$ring-width #focus',
      },
    },

    /**
     * The line showing where a dragged row would land.
     *
     * Its own row, because a native table cannot hold an arbitrary element
     * between two rows — the shape `ListBox` uses with `<li>`.
     *
     * The row and its cell collapse to nothing and the line is positioned out
     * of flow, so inserting one mid-drag does not push the rows apart. The line
     * then sits *over* the divider it replaces rather than beside it.
     */
    DropIndicatorRow: {
      $: '> Scroller > Table > Body >',
      height: 0,
    },

    // Stands in for the rows outside the virtual window, so it is exactly as
    // tall as its inline height: bare of UA cell padding, which would push
    // every mounted row off the virtualizer's offsets.
    SpacerCell: {
      $: '> Scroller > Table > Body > SpacerRow >',
      padding: 0,
    },

    // The load-more intersection target: a 1px row, bare of UA cell padding.
    SentinelCell: {
      $: '> Scroller > Table > Body > SentinelRow >',
      padding: 0,
      border: 0,
      // oxlint-disable-next-line tasty/consistent-token-usage -- a 1px intersection target, outside the design scale
      height: '1px',
    },

    Sentinel: {
      $: '> Scroller > Table > Body > SentinelRow > SentinelCell >',
      // oxlint-disable-next-line tasty/consistent-token-usage -- a 1px intersection target, outside the design scale
      height: '1px',
    },

    DropIndicatorCell: {
      $: '> Scroller > Table > Body > DropIndicatorRow >',
      // Every one of these matters: a `<td>` carries UA padding, and any of
      // them left in place gives the row real height and shifts the table.
      padding: 0,
      border: 0,
      height: 0,
      lineHeight: 0,
      // oxlint-disable-next-line tasty/prefer-shorthand-property -- collapses the cell's line box: no preset has a zero size
      fontSize: 0,
      // The containing block for the line below.
      position: 'relative',
      overflow: 'visible',
    },

    DropIndicator: {
      $: '> Scroller > Table > Body > DropIndicatorRow > DropIndicatorCell >',
      position: 'absolute',
      // Logical on both axes, so no physical side overlaps a logical one.
      inlineInset: 0,
      blockInset: '0 start',
      // A marker line in device pixels, not a border.
      '$drop-indicator-size': '2px',
      height: '$drop-indicator-size',
      // Centred on the boundary, so it covers the row divider instead of
      // sitting above or below it.
      translate: '0 -50%',
      opacity: { '': 0, '@own(drop-target)': 1 },
      // Forced colors keep a system color, and repaint any other with the page's.
      fill: { '': '#purple', '@media(forced-colors: active)': 'Highlight' },
      radius: '1r',
      zIndex: 3,
      outline: DROP_LINE_OUTLINE,
    },

    /**
     * Row numbers. Muted and tabular so they read as a ruler down the side
     * rather than as a data column competing with the real ones.
     */
    RowNumber: {
      $: '> Scroller > Table > Body > Row > Cell',
      color: '#surface-text-soft',
      fontVariantNumeric: 'tabular-nums',
    },

    CellContent: {
      $: '> Scroller > Table > Body > Row > Cell >',
      // A stable, inline owner preserves custom renderer flow and state.
      display: 'inline',
    },

    /**
     * The trailing actions cell's content: the row's `⋮`, and its
     * `primaryRowAction` before it. One 24px slot each, an `ItemAction`'s size,
     * `$item-gap` apart and centred: with a primary action the column is one
     * slot wider (`ROW_ACTION_SLOT_WIDTH`), so the `⋮` keeps its x. The `⋮`
     * takes the last slot itself, so a row with no primary action leaves its
     * slot empty. Each action hides itself (`RowAction`).
     */
    RowActions: {
      $: '> Scroller > Table > Body > Row > Cell >',
      // `autoHideRowActions`: an open menu presses its `⋮`, and both actions
      // here stay while it is open, though focus and the pointer have left the
      // row for the menu. No default, so they read the row's value otherwise.
      '$row-actions-shown': { '@own(:has([data-pressed]))': 1 },
      position: 'relative',
      // Above `RowLink`, or the stretched anchor would swallow its clicks.
      zIndex: 1,
      display: 'grid',
      gridColumns: { '': '3x', 'primary-row-action': '3x 3x' },
      gap: '$item-gap',
      placeContent: 'center',
      placeItems: 'center',
      height: '100%',
    },

    /**
     * Hierarchy chrome inside the consumer-selected tree column. The wrapper
     * owns indentation so custom renderers, links and text truncation all move
     * together as one row label.
     */
    TreeContent: {
      // In a body cell, or in a full-width row's sticky label: a selector list,
      // which `Styles` types as one string.
      $: '> Scroller > Table > Body > Row > Cell >, > Scroller > Table > Body > Row > Cell > FullWidthContent > FullWidthLabel >',
      display: 'flex',
      alignItems: 'center',
      gap: '.5x',
      width: 'min 0',
      padding: 'left ($tree-indent * 2x)',
      '$tree-indent': '($tree-level, 0)',
    },

    TreeValue: {
      $: '> Scroller > Table > Body > Row > Cell > TreeContent >, > Scroller > Table > Body > Row > Cell > FullWidthContent > FullWidthLabel > TreeContent >',
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      width: 'min 0',
      overflow: 'hidden',
    },

    TreeToggle: {
      $: '> Scroller > Table > Body > Row > Cell > TreeContent >, > Scroller > Table > Body > Row > Cell > FullWidthContent > FullWidthLabel > TreeContent >',
      flexGrow: 0,
      flexShrink: 0,
      flexBasis: 'auto',
    },

    SelectionBox: {
      $: '> Scroller > Table',
      display: 'flex',
      placeContent: 'center',
      placeItems: 'center',
      height: '100%',
      // Its row's or the header's `$selection-shown`, which hides it until
      // hover or focus under `auto-hide-selection`. Hidden, it still takes a
      // click: the pointer over it shows it.
      opacity: '$selection-shown',
      transition: 'opacity',
    },

    /**
     * The sort arrow. Lives in the header `Item`'s `suffix`, or its `prefix` in
     * an end-aligned column, so it participates in the header's grid rather
     * than overlapping the label. Reserved space even when unsorted —
     * otherwise the label shifts on every sort.
     */
    SortIndicator: {
      // Descendant, not direct child: the indicator is handed to the header
      // `Item` as a slot, so it renders inside Item's own `Suffix` (or
      // `Prefix`, before the title) wrapper rather than directly under the
      // `<th>`.
      $: '> Scroller > Table > Head > HeadRow > HeaderCell',
      display: 'grid',
      placeItems: 'center',
      width: '2x',
      height: '2x',
      // Its own gap from the title, or from the consumer's suffix or prefix
      // between them. Half the `1x` an `after-label` suffix gets in `Item`: the
      // 16px box already leaves air around the thin stroke, and a wider gap
      // parts the two.
      inlineMargin: { '': '.5x start', '@own(before)': '.5x end' },
      color: '#surface-text',
      // Hovering a sortable header previews the arrow it would get; sorting for
      // real makes it solid. `$sort-hint` is the header cell's answer — see
      // there for why this cannot just ask about hover itself.
      //
      // The preview points the right way for free: `TableView` renders the up
      // arrow while unsorted, and the first press of an unsorted column sorts
      // ascending. The hint predicts the press rather than just advertising that
      // one is possible.
      opacity: {
        '': '$sort-hint',
        '@own(sorted)': 1,
      },
      // No `scale` flip any more: `TableView` renders the real
      // `ArrowDownIcon` for `desc` rather than turning the up arrow over,
      // so there is no transform left to animate. `opacity` still is — that is
      // the hover hint fading in.
      transition: 'opacity',
    },

    /* ── body ─────────────────────────────────────────────────────────── */
    Body: {
      $: '> Scroller > Table >',
      /**
       * Totals and subtotals, pinned to the edges of the scroller.
       *
       * Each edge's pinned rows are a `<tbody>` of their own, so they keep
       * ordinary row styling, and the group is sticky rather than each row:
       * its rows stack by table flow, whatever their heights. The top offset is
       * the header's own height — a pinned row sticks *under* the header, not
       * over it: the whole `<thead>`, grouped and wrapped rows included
       * (`$head-height`). A header that scrolls away leaves nothing to stick
       * under.
       */
      position: { '': 'static', '@own(pinned)': 'sticky' },
      blockInset: {
        '': 'auto',
        '@own(pinned=top)': '$head-height start',
        '@own(pinned=top) & !sticky-header': '0 start',
        '@own(pinned=bottom)': '0 end',
      },
      // Over the scrolling rows, under the head.
      zIndex: { '': 'auto', '@own(pinned)': 1 },
    },
    SectionRow: {
      $: '> Scroller > Table > Body >',
    },
    SectionCell: {
      $: '> Scroller > Table > Body > SectionRow >',
      boxSizing: 'border-box',
      height: '($header-height + 1bw)',
      padding: '1x $cell-padding-x',
      preset: 'c2',
      textAlign: 'start',
      color: '#surface-2-text-soft',
      fill: '#surface-2',
      border: '1bw #border bottom',
      overflowWrap: 'anywhere',
    },
    SectionContent: {
      $: '> Scroller > Table > Body > SectionRow > SectionCell >',
      // Native spans stop at 1000 columns. Keep the caption's sticky containing
      // block across the bounded cells, without affecting fixed column widths.
      width: '($section-table-width - 2 * $cell-padding-x)',
    },
    SectionLabel: mergeStyles(CAPTION_LABEL_STYLES, {
      $: '> Scroller > Table > Body > SectionRow > SectionCell > SectionContent >',
    }),
    Row: {
      $: '> Scroller > Table > Body >',
      // Match Item's background focus treatment; a native table-row outline
      // ignores the cell/card geometry and paints over neighbouring rows. The
      // ring is `RowFocusRing`, drawn inside the row.
      outline: 'none',
      // `RowFocusRing`'s width: a keyboard-focused row draws the active
      // cell's ring, so focus reads the same on a row as on a cell, and
      // survives forced colors, which drop the focus fill. A width rather
      // than a color, because forced colors paint a transparent outline, and
      // a token, because a state map inside a pseudo-element block does not
      // compile. A row a drop would land *on* draws it too, in its own color.
      '$row-ring-width': {
        '': '0px',
        '@own(lifted)': '1bw',
        '@own(:focus-visible) | @own(drop-target)': '(2 * $ring-width)',
      },
      '#row-ring': {
        '': '#focus',
        '@own(lifted) & !@own(:focus-visible)': '#border',
        '@own(drop-target)': '#purple',
      },
      // `RowFocusRing`'s shadow, a token for the same reason.
      '$row-shadow': {
        '': 'none',
        '@own(lifted)': '0 1x 3x #shadow',
      },
      // `position: relative` (below) is also the containing block for
      // `RowLink`, which stretches over the whole row from inside the
      // row-header cell, and for the drop indicator. A pinned row is no
      // exception: its `Body` is what sticks.
      position: 'relative',
      // Keep cell/link layers inside their row, below pinned rows and the head.
      // A lifted row casts its shadow over its neighbours.
      zIndex: { '': 0, '@own(lifted)': 1 },

      // The row being dragged. Under a pointer drag it fades, as the chip under
      // the pointer is what is held. A keyboard drag has no chip, so the row
      // itself takes the chip's look (`ItemTableDragPreview`): `lifted` gives
      // it a surface, and `RowFocusRing` the border and the shadow.
      //
      // A row that would receive a drop *on* it is ringed by `RowFocusRing` and
      // tinted below; landing *between* rows is drawn by `DropIndicator`.
      opacity: { '': 1, '@own(dragging) & !@own(lifted)': 0.4 },
      cursor: {
        '': 'default',
        '@own(clickable)': 'pointer',
        '@own(draggable)': 'grab',
        '@own(dragging)': 'grabbing',
      },

      /* ─── the row state matrix ─────────────────────────────────────────
       * Keep base, interaction overlay and text/dimming independent so each
       * responsibility can change without enumerating their combinations.
       *
       *   1. `odd` and `pinned` choose the opaque `#row-base`.
       *   2. Interaction states choose `#row-overlay` and its weight.
       *   3. `dimmed` and `disabled` choose `#row-text`; `dimmed` drives `$dim`.
       * ────────────────────────────────────────────────────────────────── */
      '#row-base': {
        '': '#row-band',
        '@own(odd)': '#row-band-odd',
        // Opaque and distinct, because scrolling rows pass underneath it.
        '@own(pinned)': '#surface-3',
        '@own(lifted)': '#surface',
      },
      // The overlay is an opaque color mixed into the base at a weight, so a
      // cell paints one `background-color` that contrast checkers can read.
      '#row-overlay': {
        '': '#surface-text',
        '@own(drop-target)': '#purple',
        '@own(disabled)': '#surface-text',
      },
      '$row-overlay-weight': {
        '': 0,
        '@own(:hover)': 0.04,
        '@own(focused) | @own(:focus-visible)': 0.06,
        '@own(selected)': 0.09,
        '@own(selected) & (@own(:hover) | @own(focused) | @own(:focus-visible))': 0.12,
        '@own(drop-target)': 0.1,
        '@own(disabled)': 0.02,
        // A plain surface, as the chip: the checkbox still shows a selected row.
        '@own(lifted)': 0,
      },
      '#row-text': {
        '': '#surface-text',
        '@own(dimmed)': '#surface-text-soft',
        '@own(disabled)': '#surface-text-soft-2',
      },
      $dim: {
        '': 1,
        '@own(dimmed)': 0.6,
      },
      // Read by a row-header cell that carries a `rowLink`.
      '$link-decoration': {
        '': 'none',
        '@own(:hover)': 'underline',
      },
      // Read by every `RowAction` in the row, the `⋮` included: 1 shows them.
      // Under `auto-hide-row-actions` only while the pointer is over the row or
      // focus is in it, the row itself included, and always on a device
      // without hover.
      '$row-actions-shown': {
        '': 1,
        'auto-hide-row-actions': 0,
        'auto-hide-row-actions & (@own(:hover) | @own(:focus-within) | @media(hover: none))': 1,
      },
      // Read by the row's checkbox (`SelectionBox`), on the same terms under
      // `auto-hide-selection`: bulk actions with nothing selected yet.
      '$selection-shown': {
        '': 1,
        'auto-hide-selection': 0,
        'auto-hide-selection & (@own(:hover) | @own(:focus-within) | @media(hover: none))': 1,
      },
    },
    /**
     * A focused row's ring: the active cell's outline, pulled inside the row.
     * A drop target's ring, too, and a lifted row's border and shadow.
     *
     * A layer over the row rather than an outline or inset shadow on the
     * `<tr>`: an outline draws outside the row, over its neighbours, and an
     * inset shadow under the row's opaque cells, and both under the pinned
     * cells. The row is its containing block, as it is for `RowLink`. An
     * outline, not a shadow, so forced colors keep it. Its width is the row's
     * `$row-ring-width`, 0 at rest, and its color the row's `#row-ring`.
     */
    RowFocusRing: {
      $: '> Scroller > Table > Body > Row::after',
      content: '""',
      position: 'absolute',
      inset: 0,
      // Above the pinned cells (2), so the ring crosses them.
      zIndex: 3,
      pointerEvents: 'none',
      outline: '$row-ring-width #row-ring / (-1 * $row-ring-width)',
      shadow: '$row-shadow',
    },
    Cell: mergeStyles(CELL_STYLES, {
      $: '> Scroller > Table > Body > Row >',
      // A row-header cell is a `<th>`, which the UA renders bold. Weight is the
      // table's decision, not the tag's — and a UA rule beats inheritance, so it
      // has to be stated. Deliberately NOT in the shared cell styles: the header
      // cell is a `<th>` as well, and there this would overwrite the weight its
      // `preset` sets.
      // oxlint-disable-next-line tasty/prefer-shorthand-property -- only the weight: a `preset` here would replace the cell's own
      fontWeight: {
        '': 'inherit',
        // A row-header cell carrying a `rowLink` reads as a link, so it takes
        // the weight `Link` does — colour alone is easy to miss in a dense
        // table, and there is nothing else marking the row as navigable.
        '@own(link)': 600,
      },
      color: {
        '': '#cell-text',
        '@own(link)': '#purple-text',
      },
      // Underline only while the row is hovered, matching how the kit's `Link`
      // stays undecorated at rest.
      //
      // Read from a token the Row publishes rather than asking about the row
      // from here: a sub-element's state keys resolve against the *root*, and
      // `@parent(:hover)` did not constrain the rule at all — every linked cell
      // came out underlined. Custom properties inherit through the DOM and
      // ignore selector context, which is the same mechanism `$dim` and
      // `#row-text` already use.
      textDecoration: {
        '': 'none',
        '@own(link)': '$link-decoration',
      },
      // A bottom border separates two rows, so the last row has nothing to
      // separate from. Whenever something else already draws that closing edge
      // — the frame in `card` shape, or the footer's own top border — the row's
      // border lands on top of it and reads as one thick 2px line.
      //
      // `last-row` is stamped on the cell by the renderer rather than derived
      // in CSS, for two reasons:
      //
      //   1. Virtualization. The window is padded with spacer `<tr>`s, so
      //      mid-scroll the last *mounted* row is not `:last-child` — the
      //      trailing spacer is. A structural selector would move the missing
      //      border around as you scroll; the stamped flag always marks the
      //      last row of the DATA.
      //   2. `@parent(:last-child, >)` asks "is my parent the last child of my
      //      grandparent". Asked from the Row that is a question about the
      //      table body, identical for every row, and an ancestor-constant
      //      condition inside a mutually-exclusive map silently deletes the
      //      default's `:not(...)` branch — which is how an earlier attempt
      //      removed every divider at once. (`@own(:last-child)` is the form
      //      that varies per row, but see 1.)
      //
      // `column-dividers` has no `@own`: a sub-element's bare state keys resolve
      // against the ROOT, which is exactly right here — the vertical rule is a
      // property of the table, not of one cell.
      //
      // Two groups, so the horizontal and the vertical rule vary independently:
      // the trailing group's width is `$column-divider`, which already knows
      // whether this table rules its columns and whether this is the last one.
      // Directions a group does not name come out zero-width, which is how the
      // middle entry drops the bottom edge without touching the rule.
      border: {
        '': '1bw #border bottom, $column-divider #border right',
        // The frame or the footer already draws the closing edge; a second one
        // on top of it reads as a single 2px line. Not while the rows end above
        // it (`bottom-space`, from `TableView`): the row's edge closes the grid.
        // Clear rather than dropped, so a content-sized row keeps its height
        // whichever way the flag goes, and the flag cannot feed back into the
        // measurement it comes from.
        '(shape=card | has-footer) & @own(last-row) & !bottom-space':
          '1bw #clear bottom, $column-divider #border right',
        // A pinned bottom row opens the pinned group, so the divider goes above
        // it — the last scrolling row has already dropped its own bottom edge,
        // and a total sitting at the frame's edge needs nothing below.
        '@own(pinned=bottom)': '1bw #border top, $column-divider #border right',
        // A merged run reads as one cell: no separator inside it, while the
        // column rule keeps running down its side. Clear rather than dropped,
        // so the cell keeps its box and its text stays level with the row's.
        // `merge` is `first` or `middle` only above a row of the same run.
        '@own(merge=first) | @own(merge=middle)':
          '1bw #clear bottom, $column-divider #border right',
      },
      // A continuing cell of a merged run takes its run's band, so the run
      // paints as one block. Otherwise the cell leaves `#row-base` to the row:
      // `false` emits nothing, so the row's own value keeps inheriting. The
      // band follows `data-odd`, which the renderer sets from the run's first
      // row; a column tint keys on the same flag.
      '#row-base': {
        '': false,
        '@own(merge=middle) | @own(merge=last)': '#row-band',
        '(@own(merge=middle) | @own(merge=last)) & @own(odd)': '#row-band-odd',
      },
      // A full-width row's label is sticky, and sticky stops at the nearest
      // clipping ancestor. Its content keeps its own width inside the cell.
      overflow: { '': 'hidden', '@own(full-width)': 'visible' },
    }),

    /**
     * A full-width row's content box, as wide as the table, as a section
     * caption's is.
     */
    FullWidthContent: {
      $: '> Scroller > Table > Body > Row > Cell >',
      width: '($section-table-width - 2 * $cell-padding-x)',
    },
    /**
     * Holds the tree column's content at the start of the scrollport. Clips,
     * so a label longer than the visible width ends at it.
     */
    FullWidthLabel: mergeStyles(CAPTION_LABEL_STYLES, {
      $: '> Scroller > Table > Body > Row > Cell > FullWidthContent >',
      overflow: 'hidden',
    }),

    ColumnSpacer: {
      $: '> Scroller > Table > Body > Row >',
      boxSizing: 'border-box',
      height: '($row-height + 1bw)',
      padding: 0,
      fill: '#row-base+#row-overlay.$row-overlay-weight',
      opacity: '$dim',
      border: {
        '': '1bw #border bottom',
        '(shape=card | has-footer) & @own(last-row) & !bottom-space':
          '1bw #clear bottom',
        '@own(pinned=bottom)': '1bw #border top',
      },
    },

    /**
     * The single full-span cell that carries the empty / no-results / error
     * content.
     *
     * Deliberately NOT a `Cell`: a `Cell` paints the row's base and overlay, so
     * the state content picked up the row's banding and hover fill and lit up
     * under the cursor as though it were a row of data to click. It is not a
     * row, so it does not read the row's paint tokens at all.
     */
    StateCell: {
      $: '> Scroller > Table > Body > Row >',
      boxSizing: 'border-box',
      fill: '#surface',
      color: '#surface-text',
      border: false,
      textAlign: 'center',
      verticalAlign: 'middle',
    },

    /**
     * Empty / no-results / error content. Rendered as a full-span cell inside
     * the table rather than as an absolutely-positioned overlay, so the column
     * header stays visible and nothing has to be excluded from the scroll area.
     *
     * Held in the visible part of a table wider than its box. A maximum width,
     * so a narrower table keeps it centred over its columns.
     */
    StateContent: {
      $: '> Scroller > Table > Body > Row > StateCell >',
      boxSizing: 'border-box',
      position: 'sticky',
      inlineInset: '0 start',
      width: 'max $section-viewport-width',
      display: 'grid',
      placeItems: 'center',
      placeContent: 'center',
      gap: '1x',
      padding: '8x 2x',
      preset: 't3',
      color: '#surface-text-soft',
      textAlign: 'center',
    },

    /**
     * The scroller's focus ring under keyboard cell navigation, while focus
     * is parked on it (a window unmounted the active cell). A layer over the
     * scroller, so it neither scrolls nor paints under the sticky header and
     * the pinned cells, which an outline on the scroller did. An outline, not
     * a shadow, so forced colors keep it.
     */
    FocusRing: {
      $: '>',
      // Both lines: an absolute box's `auto` end line is the frame's padding
      // edge, which would take the ring around the footer.
      gridRow: '2 / 3',
      position: 'absolute',
      inset: 0,
      // Above the scroller, sticky header and pinned rows included: they
      // stack inside it.
      zIndex: 3,
      pointerEvents: 'none',
      // The frame's rounded corners, which the root clips to, as on the
      // corner cells: all four, or the top two when the footer sits below.
      radius: {
        '': 0,
        'shape=card': '(1cr - 1bw)',
        'shape=card & has-footer': '(1cr - 1bw) top',
      },
      outline: {
        '': 'none / (-2 * $ring-width)',
        // The element inside `:is()`: jsdom 26 (nwsapi), which consumers
        // still run, never matches a lone `:has(> [a])`.
        ':has(> :is(Scroller:focus-visible))':
          '(2 * $ring-width) #focus / (-2 * $ring-width)',
      },
    },

    /**
     * `loadingIndicator="line"`: a highlight that sweeps along the header's
     * bottom border while the rows stay as they are, as Cloud's tables load.
     *
     * Over the scroller, like `FocusRing`, rather than in it: the sticky header
     * stays at the scroller's top, so the line does too, and it spans what is
     * on screen (`$loading-line-width`, from `TableView`) rather than the whole
     * scroll width. A full-width sticky child of the scroller could not follow
     * a sideways scroll. With the header hidden it runs along the top edge.
     *
     * Its base is clear, so the header's own border shows through. It appears
     * after .2s, so a fast load shows nothing. Under reduced motion it holds
     * still, and in forced colors, which drop the gradient, it is a still line
     * in the system's highlight color.
     */
    LoadingLine: {
      $: '>',
      gridRow: '2 / 3',
      position: 'absolute',
      blockInset: 'max(0px, $head-height - 1bw) start',
      inlineInset: '0 start',
      width: '$loading-line-width',
      height: '1bw',
      // Above the sticky header, which stacks inside the scroller.
      zIndex: 3,
      pointerEvents: 'none',
      // Only forced colors set a fill this has to keep.
      forcedColorAdjust: 'none',
      fill: {
        '': '#clear',
        '@reduced-motion': '#surface-2-text-soft',
        '@media(forced-colors: active)': 'Highlight',
      },
      // The highlight takes 28% of the line, 9.33% of the three-line image: an
      // 8% plateau in the middle, feathered to clear over 10% on each side.
      image: {
        '': 'linear-gradient(90deg, #surface-2-text-soft.0 45.33%, #surface-2-text-soft 48.67%, #surface-2-text-soft 51.33%, #surface-2-text-soft.0 54.67%)',
        '@reduced-motion | @media(forced-colors: active)': 'none',
      },
      backgroundSize: '300% 100%',
      backgroundRepeat: 'no-repeat',
      animation: {
        '': `${loadingLineSweep} 1.4s linear .2s infinite both`,
        '@reduced-motion | @media(forced-colors: active)': `${loadingLineAppear} 0s .2s both`,
      },
    },
  },
});

const TREE_TOGGLE_STYLES: Styles = {
  display: 'grid',
  placeItems: 'center',
  placeContent: 'center',
  flexGrow: 0,
  flexShrink: 0,
  flexBasis: 'auto',
  width: '3x',
  height: '3x',
  radius: true,
  transition: 'theme',
};

/** Disclosure control rendered in the configured tree column. */
export const TableTreeToggle = tasty(Action, {
  qa: 'TableTreeToggle',
  styles: mergeStyles(TREE_TOGGLE_STYLES, {
    color: { '': '#dark-02', ':hover': '#dark' },
    fill: { '': '#clear', ':hover': '#dark.04' },
  }),
});

/** Leaf placeholder matching the disclosure control's footprint. */
export const TableTreeTogglePlaceholder = tasty({
  styles: TREE_TOGGLE_STYLES,
});

/**
 * The header cell's content: the title run, placed by the column's `align`,
 * and the actions zone at the cell's end, as in `Item`. The title then lines
 * up with the values below it, the actions never sit in the middle of a
 * centred column, and the free space is between the two.
 *
 * The run's track hugs it and gives way first when the room runs short; the
 * actions zone never shrinks. Centred, the run sits between two equal tracks,
 * so it is centred on the whole cell while there is room, and moves off
 * centre rather than under the actions when there is not.
 *
 * It is the `<th>`'s direct child, which is how `Actions` follows the cell's
 * hover: see `@actions-hidden`.
 */
export const TableHeaderContent = tasty({
  styles: {
    /**
     * Auto-hidden actions while they are hidden: until the header cell is
     * hovered or keyboard-focused, while its menu is open, or with focus inside
     * them. Read off the cell itself (`@parent(…, >)`, this element's parent),
     * not from inside `Actions`, whose own parent is this element. Never on a
     * device without hover, which could not reveal them: there they show at
     * rest, as row actions do. Nor while `use-content-widths` measures the cell
     * (`measuring`), so a content-sized column fits them shown.
     */
    '@actions-hidden':
      'auto-hide & !@parent(:hover | :focus-visible | menu-open | measuring, >) & !:focus-within & !@media(hover: none)',
    display: 'grid',
    placeItems: 'center stretch',
    gridTemplate: {
      '': '"run . actions" / minmax(0, max-content) 1fr max-content',
      'align=center': '". run actions" / 1fr minmax(0, max-content) 1fr',
      'align=end': '". run actions" / 1fr minmax(0, max-content) max-content',
    },

    /**
     * The header's actions: `header.actions`, then the column menu's `⋮`.
     *
     * Outside `TableHeaderItem`, so the title run hugs its content and the
     * actions keep the cell's end whatever the column's `align`. Auto-hidden
     * ones fade in, and keep their width while hidden, so the title never
     * re-truncates under the cursor. Except in an end-aligned column: there
     * the reserved width would hold the title off the values below it, so
     * hidden actions take no room, and shown they grow in and the title gives
     * way, as `Item`'s default `hiddenActionsSpace="collapse"` does.
     *
     * Only this element's own children: a consumer's action may carry an
     * `Actions` element of its own.
     */
    Actions: {
      $: '>',
      gridArea: 'actions',
      display: 'flex',
      gap: '$item-gap',
      placeItems: 'center',
      placeSelf: 'center end',
      // The end keeps the cell padding, as the title does on its own side; the
      // start the least gap from a title that runs out of room. Collapsed, only
      // the end is left, so the title sits at the cell padding as the values do.
      inlinePadding: {
        '': '.5x $cell-padding-x',
        '@actions-hidden & align=end': '0 $cell-padding-x',
      },
      width: {
        '': 'max calc-size(max-content, size)',
        '@actions-hidden & align=end': 'max 0px',
      },
      // A collapsed action is invisible, yet it overflows into the cell's end
      // padding and would take a press there. It stays focusable, so
      // `:focus-within` still reveals it.
      pointerEvents: { '': undefined, '@actions-hidden & align=end': 'none' },
      opacity: { '': 1, '@actions-hidden': 0 },
      transition: {
        '': 'width $transition ease-out, opacity $transition ease-out, padding-inline $transition ease-out',
        // A menu opened while they are collapsed would measure a trigger that
        // is still growing in and open off it: with the menu open, they take
        // their room at once. Closing it still animates.
        '@parent(menu-open, >)': 'opacity $transition ease-out',
      },
      interpolateSize: 'allow-keywords',
    },
  },
});

/**
 * The title run. `Item` lives INSIDE the `<th>`, never as the `<th>` itself —
 * it emits `aria-selected` whenever `isSelected` is set (in
 * `renderItemElement`, unless the row sets `aria-pressed`), which on a
 * `columnheader` would claim the column is selected rather than sorted.
 *
 * Keeping it inside also means the `<th>` owns the interaction fill while
 * `Item` contributes only layout. The actions are not in it: they sit
 * beside it, in `TableHeaderContent`'s `Actions`.
 */
export const TableHeaderItem = tasty(Item, {
  as: 'div',
  // Deliberately NOT `type="header"`. That maps Item's preset onto the heading
  // scale via state rules that outrank a plain override, and it renders the
  // label as an `<h3>`, which would put every column name into the document
  // outline.
  styles: {
    gridArea: 'run',
    // `Item` is `inline-grid`. Its height is left alone so it keeps its natural
    // `medium` size rather than stretching to whatever the row height is.
    display: 'grid',
    radius: 0,
    // `Item` reserves a 1px transparent border for its focus/hover treatments.
    // The `<th>` owns those here, and the border would inset the label by 1px
    // against the body cells below.
    border: 0,
    // Typography and colour are the header CELL's decision, so they stay
    // overridable through the table's own `styles`. See `HeaderCell`.
    preset: 'inherit',
    color: 'inherit',
    // Zero: `Item` applies this to the label only, which would indent the label
    // but not an icon beside it. The padding below sits on the `Item` box
    // instead, so it moves whatever is actually first in the row.
    '$inline-padding': 0,

    /**
     * The indent, per side, chosen for optical rather than geometric alignment.
     *
     * Text lines up with the body text below it at the full cell padding. An
     * icon does not: at this size it is a small, light shape, and the same 16px
     * reads as a gap — 8px sits right. A trailing icon (`header.rightIcon`)
     * wants none at all. Next to the actions there is none either: their zone
     * keeps the gap, so a narrow column loses no room for the title. A centred
     * run keeps both sides, so the title stays centred on the cell.
     *
     * The `padding` shorthand rather than `paddingInline`: `Item` writes its own
     * `padding`, and a shorthand landing after a longhand wipes it — the
     * longhand form compiled away silently and every column kept the default.
     */
    '$run-padding-left': {
      '': '$cell-padding-x',
      'has-icon': '1x',
    },
    '$run-padding-right': {
      '': '$cell-padding-x',
      'has-right-icon': 0,
      'with-actions & !align=center': 0,
    },
    padding: '0 $run-padding-right 0 $run-padding-left',

    /**
     * Extends `Item`'s grid (no `''` key): the run hugs its content, so the
     * label and suffix tracks already fit it. Centred, the prefix and suffix
     * tracks share the free space equally, so the title itself is centred,
     * with the arrow beside it. Above an inline description, the arrow's slot
     * stays on the title's line (`after-label` does that for the suffix), and
     * the description runs under the whole run. Inline or block, a description
     * wider than the title gives its extra width to the side away from the
     * column's alignment edge, so the title still lines up with the values.
     * A centred one that needs the room beside the actions moves the title
     * off centre: centring it then would mean reserving the actions' width on
     * the other side too.
     */
    gridTemplate: {
      'align=center & description=none':
        '"icon prefix label suffix rightIcon actions pinned" auto "icon prefix label suffix rightIcon actions pinned" auto / max-content 1fr minmax(0, max-content) 1fr max-content max-content max-content',
      'align=center & description=inline & has-label':
        '"icon prefix label suffix rightIcon actions pinned" auto "icon description description description rightIcon actions pinned" auto / max-content 1fr minmax(0, max-content) 1fr max-content max-content max-content',
      'align=center & description=block':
        '"icon prefix label suffix rightIcon actions pinned" auto "description description description description description description description" auto / max-content 1fr minmax(0, max-content) 1fr max-content max-content max-content',
      'align=end & description=inline & has-label':
        '"icon prefix label suffix rightIcon actions pinned" auto "icon description description description rightIcon actions pinned" auto / max-content 1fr minmax(0, max-content) max-content max-content max-content max-content',
      'align=end & description=block':
        '"icon prefix label suffix rightIcon actions pinned" auto "description description description description description description description" auto / max-content 1fr minmax(0, max-content) max-content max-content max-content max-content',
    },
    // The arrow spaces itself from the title (see `SortIndicator`), so the
    // consumer's own suffix keeps `Item`'s default flush placement.
    '$suffix-gap': 0,
    // The `<th>` owns the interaction paint — neutralise Item's own ramp so the
    // two do not stack.
    fill: {
      '': '#clear',
      hovered: '#clear',
      pressed: '#clear',
      selected: '#clear',
    },
    // The header cell decides whether a label wraps (`isHeaderWrapped`); a
    // label that is still cut keeps the ellipsis and the automatic tooltip.
    Label: { whiteSpace: 'inherit' },
    // Mirrors an `after-label` suffix where the prefix track takes free space:
    // the prefix keeps the title's side of it and its own width as the floor,
    // and above an inline description it sits on the title's line.
    Prefix: {
      placeSelf: {
        'align=center | (align=end & ((description=inline & has-label) | description=block))':
          'stretch end',
      },
      width: {
        'align=center | (align=end & ((description=inline & has-label) | description=block))':
          'min max-content',
      },
      placeItems: {
        '(align=center | align=end) & description=inline & has-label':
          'end center',
      },
    },
    // The default `c2` header preset uppercases its text. That is right for the
    // column name and wrong for the sentence explaining it. It lines up as the
    // column does: the `<th>` sets `text-align`, which `Item`'s description
    // would otherwise override.
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- only the case changes: no preset sets `none`, and `t4` inherits the cell's
    Description: { textTransform: 'none', textAlign: 'inherit' },
  },
});
