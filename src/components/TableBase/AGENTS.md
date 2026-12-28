# Tables — `TableBase`, `ItemTable`, `DataTable`

`ItemTable` (records) and `DataTable` (analytics results) are siblings over a shared internal engine, `TableBase`. `TableBase` exports one public component, `RowAction` (public as `ItemTable.RowAction`), which lives here because the row's `⋮` is one. Otherwise adapters resolve props into `TableViewProps` and hand them to `<TableView>`, which is the only place table DOM exists.

## Hard boundary: no Cube domain concepts

Nothing in `TableBase`, `ItemTable` or `DataTable` may reference `measure`, `dimension`, `pivot`, `drill`, `grain`, `member`, or any other Cube vocabulary. The generic mechanism belongs here; the domain meaning stays in the consuming app.

The escape hatches that keep this line holdable:

- `column.header.menu` / `column.header.actions` take an opaque `ReactNode`, so a caller can mount an arbitrarily complex column menu without the kit knowing what is in it. `onColumnMenuAction(action, columnKey)` reports the pressed key back as a bare string. The single exception is the reserved sort keys, and only because sorting is a capability the table itself owns — `pin` and `hide` are deliberately NOT reserved, because there is no column pin/visibility state behind them to drive.
- `column.color` takes a hue rather than a resolved colour, so the kit derives the ramp and the contrast floor per scheme instead of trusting a caller's hex pair. See `column-tint.ts` and `src/tokens/color-theme.ts`.
- `column.header.menu`, `cellMenu`, `column.render`, `column.cellStyles` and `column.cellProps` cover the rest.

If something seems to need domain knowledge in here, it needs a new generic prop instead.

## Why a native `<table>`

Because a **grid item's containing block is its own grid area**, `position: sticky` cannot work on the cells of a CSS-grid row — which is why div-based grids need ag-grid-style flex "lanes" for pinned columns. A **table cell's** containing block is the scrollport, so sticky works directly on `<th>`/`<td>`.

That one fact buys: sticky pinned columns with no lanes, header/body column alignment via `<colgroup>` with no scroll sync, and `<td colspan>` spacers as the eventual column-virtualization mechanism.

Two constraints follow and must not be "simplified" away:

- `border-collapse: separate` is required. With `collapse`, a sticky `<thead>` loses its borders and they scroll away with the content. Row separators therefore live on cells, not on `<tr>`.
- `table-layout: fixed` makes `<colgroup>` authoritative. Widths are resolved in JS (`use-table-columns.ts`) from a `ResizeObserver` measurement, not by the browser's auto layout.

Pinned rows are not in the body: each edge's are a sticky `<tbody data-element="Body" data-pinned="top|bottom">` of their own, beside the one `bodyRef` holds, so their rows stack by table flow whatever their heights. Code that walks `bodyRef` never meets them; anything that measures the visible body area subtracts them through `row-reveal.ts`, as every row and cell reveal does.

## Row state is published as inherited custom properties

Tasty sub-element state keys resolve against the **root**, not the element's DOM parent: inside `Cell: {}`, the key `hovered` compiles to `.t0.t0[data-hovered] […Cell]` — the _table_ hovered, not the row. A cell can therefore never react to its row's state through a state map.

So `Row` publishes `#row-base`, `#row-overlay`, `$row-overlay-weight`, `#row-text` and `$dim`, and cells consume them (`fill: '#row-base+#row-overlay.$row-overlay-weight'`). Custom properties inherit through the DOM and ignore selector context. Pinned cells overlay the scrolling ones and must be opaque, and this is what makes them match their row for free.

Use `@own(...)` for an element's own state.

## Per-column `cellStyles` outrank the `Cell` chain on purpose

The table paints cells through `> Scroller > Table > Body > Row > Cell`, a specificity of (0,7,0). A column's `cellStyles` are per cell and dynamic, so they cannot merge into `styles.Cell`. `column-styles.ts` resolves them with `computeStyles` into a class on the cell, whose doubled class alone (0,2,0) would lose every property the table also sets. The rule is therefore anchored on six repeated `[data-column-styles]` attributes, (0,8,0). Lengthen the `Cell` chain and this must grow too. `DataTable.browser.test.tsx` ("column cellStyles cascade") fails if it does not.

Never spread `cellStyles` into `style`. A token there is an invalid inline value that the browser drops without a trace.

## Row paint separates independent responsibilities

`styled.ts` keeps the row's base, interaction overlay and text/dimming independent, so changing one does not require enumerating combinations with the others:

1. `odd` and `pinned` choose the opaque `#row-base`: the row picks `#row-band` or `#row-band-odd`, and a pinned row `#surface-3`. A merged run's continuing cell sets its own `#row-base` to its run's band, the one exception to cells consuming the row's paint, so a band override goes on the band tokens rather than on `#row-base`.
2. Interaction states choose `#row-overlay`, an opaque color, and `$row-overlay-weight`, the opacity it is layered over the base at: a number from 0 to 1, read as the overlay's opacity suffix.
3. `dimmed` and `disabled` choose `#row-text`, while `dimmed` also drives `$dim`.

Tasty preserves authored priority when values repeat; value uniqueness is not a requirement. See `src/themes/AGENTS.md`.

There is a regression test asserting a `selected + hovered` row computes a different background than a merely `hovered` one. Keep it.

## A row declares what it reads

`TableView` renders on every scroll step, selection, arrow key and drag step, and its rows don't: `TableBodyRow` (the `<tr>`) and `TableRowCells` (its cells) are both in `memo`. So a row shows only what reaches it as a prop, and a prop it misses shows the old state without any error. It takes three kinds:

- **`TableRowState`: the row's own**, worked out per mounted row in `rowState`, one plain value per question: `isSelected`, `holdsTabStop`, `corners`. A part of something larger comes as text or a number that compares by value: the range's columns in this row are `selectedColumns`, its merged runs `merges`. Never pass a `Map`, a `Set` or an object made for the row: it is new on every render.
- **`TableRowSettings`: the table's**, one object for all rows, so a change in it renders every one. `TableView` holds it in a `useMemo`, since React Compiler leaves that component out, and `pnpm diagnostics:hooks --check` fails on a missing dependency. The consumer's functions and columns are in it by identity. Pass what one row needs as its own state instead: `shape` and the footer reach only the last row, as `corners`.
- **`TableRowHandlers`: for events only.** `useStableHandlers` keeps the object's identity and always runs the latest render's code, so a row that didn't render never acts on an old selection. Never read one while rendering, and never make a row show what only a handler knows.

**React Aria's drag and tree states** are new objects on each of their renders, so only the `<tr>` takes them: a selection gives every selected row of a draggable table a new "drag 3 items" description, and the cells inside stay. What a cell needs of them comes through a context around the cells, as the tree toggle's props do (`TreeToggleContext`), or as a value in the row's state, as `isDropTarget` does.

**A tree row's name** is `treeRowText`: its tree column's text, read where the `<tr>` renders and when a key is typed. Never read it from React Stately's nodes, which keep the text they were built with while the columns change. `render-counts.browser.test.tsx` holds which rows a step names, so what a tree's collections are built from (`visibleRows`, `visibleRowKeys`) keeps its identity while the rows on screen stay the same.

**The name a drag says**, a flat row's and a tree row's alike, comes from `RowCollection.withText`: a view of the selection's collection that `ItemTable` makes again when its columns change and hands to `DraggableCollection`. Keep names out of the selection's own collection, or a new inline `format` rebuilds the selection's state. React Aria reads the names around every mounted row on each render, drag or not, so the view keeps each name it read.

**When a row needs something new,** add a field to one of the first two (or to `TableBodyRowProps`, taken out before the cells, when only the `<tr>` reads it, as `ariaRowIndex` is) and a case to `stale-rows.browser.test.tsx`, which changes one input at a time and compares the rows with a fresh mount's. `render-counts.browser.test.tsx` holds which rows each step renders. Both are browser specs because that suite runs compiled: uncompiled, the hooks above the rows return new arrays on every render, so every row renders and neither spec would check anything. No custom comparison: it costs as much as it saves, and hides a missing prop.

## Cell selection skips full-width rows; keyboard navigation stops on them

`useCellSelection` takes the display row order, full-width rows included and marked by their positions (`fullWidthRows`), and derives the range's own order from it, which leaves them out: they hold no values. It hands the display order back (`displayRowKeys`, `displayRowIndices`, `fullWidthRows`) for keyboard navigation, so there is one derivation of both. `displayRowIndices` maps each position to its index in the page's `rows`, the `rowIndex` its cells render with (a pinned row's to its index among its pinned rows). That is not TableView's `virtualIndex`, the virtualizer's item index, which ItemTable's section captions shift.

Keyboard cell navigation moves through the display order, so the active cell lands on a full-width row's one cell and keeps the column it came from (the active cell's `columnKey` stays the remembered column there). A move onto it clears the range, a Shift move skips it (`dataRowNear`), and the cell menu and `aria-selected` leave it out. Wherever navigation needs the row on screen (the virtual window's mount check, the scroll to an unmounted row) it goes through `displayRowIndices`, then `recordIndices`.

## Wide cells: one lookup, `RowSpans`

`useRowSpans` (`row-spans.ts`) says which columns a body row's wide cells (`column.colSpan`) cover, and it is the only place that works it out: a row's rendering (`spans` in `TableRowState`, then `coverSegments`), `use-cell-navigation.ts`, `useCellSelection` (the highlight, the count and copy) and `getMergedCellRuns` all read it. It asks the consumer about a row the first time something needs that row and keeps the answer until the rows or the columns change, so never ask `colSpan` elsewhere, and never walk the page with `at()`. The merged runs are the one exception, on a new page or new columns. It is `undefined` for a table without the option, which then does no work for it.

- **It takes the columns before their widths**, or every step of a resize would ask again.
- **Its cache is made in a module-level function.** React Compiler lifts a `new Map()` out of a `useMemo` as a value that depends on nothing, and the first answers would stay for good. `stale-rows.browser.test.tsx` holds it.
- **A place a wide cell covers has no cell**, so it is never highlighted and copies as an empty field. The active cell and a corner of the range can still name its column, as on a full-width row, so Up, Down and Shift keep their column across a group row. `shownAt` in `use-cell-navigation.ts` gives the cell on screen for such a place; use it before looking a cell up or comparing it with one.
- **Its far edge is that of the last column it covers** (`cellFrameProps`): the last column's rule, the card's corner, and the offset of a cell pinned to the end.

## `Item` goes inside the `<th>`, never as the `<th>`

`Item` emits `aria-selected` whenever `isSelected` is set (in `renderItemElement`, unless the row sets `aria-pressed`), which on a `columnheader` claims the column is _selected_ rather than _sorted_. It is also `inline-grid` with its own intrinsic size, and it paints its own hover/pressed ramp.

So `TableHeaderItem` sits inside the header cell: the `<th>` owns the interaction fill and the ARIA, `Item` lays out the title run. The actions are not in it: `TableHeaderContent`'s `Actions` sits beside it, at the cell's end whatever the column's `align`, and stops click/pointer/Enter/Space propagation with `Item`'s own `ACTIONS_EVENT_HANDLERS`, so pressing a column menu can never trigger the sort. `TableHeaderContent` must stay the `<th>`'s direct child: auto-hidden actions read the cell's hover, focus and open menu through `@parent(…, >)`, which sees one level up.

**At most one `Item` per body row.** `Item` runs `useHotkeys` on every instance even with no `hotkeys` prop, and its `@interacted` alias uses `:has()`. One per cell would churn hundreds of subscriptions per scroll tick. Every other cell uses `TextItem`.

Keep the virtualizer's `getItemKey` callback stable until rows or their key resolver change: TanStack invalidates the full position cache on callback identity changes. Default cell text belongs in `TableCellContent` so release compilation can retain unchanged text/tooltip trees as the row window moves; calling the renderer as a plain helper recreates them on every scroll. The table owns attribute/font observation and overflow refresh on non-scrolling commits, since a fixed-size label can overflow differently without a ResizeObserver delivery. Scrolling retains cell trees; its settled commit refreshes the mounted window. Changing the height estimate explicitly resets virtual measurements and remeasures mounted rows.

## Header and tree cells are named by `aria-labelledby`

Named by its content, a header would take in its resizer and `⋮` trigger ("Orders Resize column", Chrome's "Orders 150") and a tree cell its toggle ("Collapse EMEA EMEA"). So a data column's `<th>` is labelled by its title (`Item`'s label, or a `display: contents` wrapper around `header.render`'s output) and described by `header.description`; the resizer and the trigger by their own label, then the title ("Resize column Orders"), as React Aria's resizer is; a tree cell and a full-width row's cell by their `TreeValue`. Ids come from `tablePartId`, the table's `useId` plus URI-encoded keys, so a remounted row or column keeps its id. An `aria-label` or `aria-labelledby` from `cellProps` replaces a tree cell's. A value that renders empty falls back to the cell's content, toggle included (accname step 2B).

## Body column windowing

Flat row focus belongs to `TableView`: keep its resting row keyed by record identity, navigate logical rows through the existing virtualizer, and cancel delayed focus and give up the row when focus leaves the table, for `body` too while the row is still mounted (as the cell hook's `handleScrollerBlur` does), so a window that unmounts it later never pulls focus back. Cell focus under cell selection, or a cell menu, does too, through `use-cell-navigation.ts`: the active cell is a logical row key and column key, never a DOM node, so the row and column windows can unmount it. It moves through `useCellSelection`'s display order and columns (`displayRowKeys`, `displayRowIndices` and `selectableColumns`), never a second derivation of them. Find a cell by its `aria-colindex`, not by position: the column window replaces omitted cells with a spacer, and a wide cell takes the place of those it covers. The window keeps every column with `colSpan` mounted, so a wide cell shows while any column it covers is in view and nothing has to look for one that starts outside the window; its segments are the same for all rows, and `coverSegments` takes the covered columns out per row. Active drag keys keep the drag owner's handlers. A row's own controls (its checkbox, `RowAction`, the `⋮`) are in the Tab order only while the row holds the tab stop, or Tab would stop on the rows above it first; so with selection on, `isFocusableRow` takes every row, or a checkbox could be out of reach. The row window keeps the row a drag picked up mounted, with a `gap` spacer between it and the window, because React Aria refuses the drop once that row unmounts; so a mounted row is not always in the visible range. Escape in a keyboard drag has React Aria focus that row after the drag has ended, so the focus capture keeps it as the pending row focus, matched against the render's `draggedKey` (the drag state has cleared it by then): the window can still unmount it for a frame, until the virtualizer sees the scroll back. Every focus move the table makes, to a row or a cell, passes `preventScroll` and then reveals its target through `row-reveal.ts`: by the least distance in whatever scrolls around the table, which is all that scrolls when the table has no height, then clear of the sticky header and the pinned rows and columns in the table's own scroller. In that order: `scrollIntoView` scrolls the table's scroller too, blind to what sits over it, so run last it pushes a cell wider than the room beside a pinned column back under it. The browser's own focus scroll centres a row below the edge and leaves one under the sticky header. Tab to a header, or to a control inside a body cell, is the browser's move, not the table's; the scroller's focus capture clears it of the pinned columns with the same `pinnedColumnsRevealOffset` (`revealFocusedControl`). That offset keeps clear of the scroll fades beside the pinned columns too. React focus events bubble out of portals, so that capture checks the cell is in its own scroller, as `rowFromEvent` checks the row is in its own body; a table nested in a cell therefore clears only its own pins, not the outer table's.

In a tree, the roving tab stop moves between rows and cells: an active cell whose `columnKey` is `null` is the row itself. While navigation is on, `use-cell-navigation.ts` is the one focus owner, of rows as of cells: it focuses, reveals, parks and restores a row as it does a cell, so a window that unmounts the row parks focus on the scroller, and a removed row hands focus to the row in its place. `TreeGridTable` decides where a row key goes (expand and collapse follow the reading direction, read from computed style as the hook reads the cells'; Right, or Left in RTL, into the first cell through `treeRows.enterRow`; Home, End and Page over `tree.entries`) and moves focus through `treeRows.focusRow`, typeahead included. Cell-level keys belong to the hook, Left from the first cell back to the row included. React Aria's selection manager never counts as focused there (`setFocused(false)` on every focus in the table), or it would pull focus back to a row that remounts and focus the treegrid when its focused row goes; its row key handlers run only for keys pressed on the row itself (`ownEventsOnly` in `TableRow.tsx`), its table-level key handler only for a row or the table, and a pointer press on a row's toggle focuses that row through `focusRow`. With navigation off, React Aria owns tree row focus, and its collection element is the rows' `<tbody>`, never the `<table>`: a header or a pinned row inside the element but outside the collection would lose its focus and its Tab stop to a row. The name, role and counts stay on the `<table>`. `useTree` runs with `keyboardNavigationBehavior: 'tab'` there, so Tab walks a row's own controls, and `ownEventsOnly` hands the row's handlers a control's Tab only, since they stop every other key before the table hears Escape or the menu keys. The `<tbody>` stands in as the Tab stop until a row has focus, and while the last focused row is outside the virtual window. A row the window unmounts fires no blur React sees, so a `focusin` outside the body releases React Aria's focus (`releaseFocus`), or the row would take it back when it mounts. Rows count as the tree's own only directly in its `<tbody>` (`ownRow`): a cell, or a dialog a row opened, can hold another table. Check Tab here with real keys (`tab-order.browser.test.tsx`): jsdom ignores the focus React Aria moves on `keydown`. A row drag reads and moves tree row focus there: `ItemTable` hands `DraggableCollection` the table's selection manager with the tree's `focusedKey` (`withTreeRowFocus`), but not its `isFocused`: a drag's start clears that, and the tree's must stay set for the drop target to take focus. `TreeGridTable` still pages the rows itself, by the hook's `pageSize`: React Aria pages only a collection that scrolls, and here the table's wrapper does. It also maps the row keys by direction (consuming a horizontal key React Aria would read backwards where the locale's direction differs), and `TableView` reveals the row React Aria focused clear of the sticky header (`revealTreeRow`), as it does a row `TreeGridTable`'s keys focus (`revealRow`), one that mounts late included. React Aria scrolls to a focused row once more a frame later, and leaves one taller than the table at its end, so `TreeGridTable` reveals it again in that frame. Resolve ItemTable's implicit row-header column before body windowing so its link never disappears with an omitted column.

The row and column windows render in separate commits, and either can come first: the rows inside the scroll event, the columns after it, or before it when a commit at rest resets their range. So a move far in both directions can unmount the focused cell before its target mounts. `use-cell-navigation.ts` parks focus on the scroller for that time too, where keys still act on the active cell, and resets the column range when it focuses a cell, or a range set by an earlier scroll would unmount it. Don't close that time by rendering the columns inside the scroll event with `flushSync`: it misses the commit at rest, and slows scrolling sideways.

A cell or row that has focus can still be unmounted by the move that brought it there. Rows measured as they mount move the scroller at once, but the virtualizer picks its next windows from the offset of the last scroll event, so rows much taller than their estimate push the target out of the window. So `use-cell-navigation.ts` and `TableView`'s flat row focus both repeat a move while the virtualizer's `scrollOffset` differs from the scroller's `scrollTop`, but only from the offsets the move itself went through (`settlingOffsets` and `isMoveUnsettled` in `row-reveal.ts`). At any other offset the user has scrolled: a window that drops the focused cell or row then parks focus, and the scroll stays. While the target is unmounted, both park focus on the scroller, where keys count from the target. With navigation off, React Aria focuses a tree's rows and scrolls to them blind to the sticky header, so `TableView`'s reveal effect repeats its own reveal by the same offsets until the row is in place.

`scrollToCell` (`use-scroll-to-cell.ts`) brings a cell into view for a page, through the hook's own `findCell` and `bringIn`, which `focusCell` uses too, so a cell is looked up and revealed in one place. A call lives in a ref and holds listeners only while it is under way: `advance` takes it on after each commit and scroll event, and does nothing without a call. It remembers where it left the scroller, so a scroll event at any other offset is the user's and ends it, but for the end of the content the browser pulls an offset back to. That is checked in the capture phase, before the virtualizer's listener renders and `advance` would scroll back. A key that moves focus ends it too (`moveFocus`), while `restore` after a page turn doesn't. It answers in a microtask, after the renders a commit still brings (measured column widths), and only once the virtualizer has seen the last offset. Every wait needs an event that ends it, or a consumer's `await` hangs: moving the table in the page resets its scroller without one, so `awaitScroll` sends the virtualizer that event itself, and without a layout (jsdom) it answers at once from what is mounted.

Skip column-window resources when every column is retained; range changes cannot change those body cells. Reuse a range while it contains the ordinary 300px overscan at both edges. Refill only the uncovered edge up to 600px, retaining at most one surplus column at either edge; scroll endpoints and initial/layout/resize resets use the ordinary 300px band. The existing tooltip rest lifecycle resets the extra buffer separately from appearance/font notifications, so an appearance change during a gesture cannot consume it. Keep DOM reads outside state updaters. Vertical movement uses the ordinary band so newly mounted rows do not multiply the extra refill cells; unchanged bands publish no render.

Keep headers and the complete colgroup/layout mounted: native Tab, menu anchors, grouped spans, resizers and React Aria's reorder delegate require their full DOM. Window only safe default text body cells, with hidden colspan gaps covering the omitted logical columns. Retain pins, structural/row-header/tree columns, `width: 'content'` columns (measured from their mounted cells) and height/state-bearing custom cells. `dataType: 'number'` alone does not retain a column: its default `cellStyles` is the one `NUMERIC_CELL_STYLES` object, which `retainColumn` knows by identity, so never copy it. Text-slot overrides, relative row-height tokens, arbitrary cellProps spans, row-height floors below the inherited text line box, or body/descendant typography overrides require full rendering. Do not filter the model used by selection/copy or renumber aria-colindex. Scrolling reads logical inline offset (absolute scrollLeft in modern RTL), and publishes state only when the column band changes.

## A failed page is asked for once

`TableView`'s infinite scroll asks through `utils/watch-list-end.ts`, as ListBox does: once for the rows it has, then again only on a scroll towards the end, or when the rows or `hasMore` change. `rows` can't tell that alone, since a page can land behind a search or in a collapsed parent, so `ItemTable` hands down `loadedRows`: a value of everything loaded, never the `data` array, which is often new on each render.

## Content-width columns

`use-content-widths.ts` measures `width: 'content'` columns from their mounted cells and remeasures only when, compared by identity, the adapter's source data (`contentWidthsSource`, where an append to its end counts as no change), the pinned rows, a content column's `title`/`header`/`render`/`format`/`getValue`/`cellStyles` or `isHeaderWrapped` change: scrolling, client paging, sorting, search and expanding must not change any of these. A measurement taken while `document.fonts` is loading runs once more when `fonts.ready` resolves; there is no standing font listener, because a face that loads later (a new weight, a `unicode-range` subset) would measure whatever page or window is on screen then. A header cell is measured with `data-measuring` set, which `TableHeaderContent`'s `@actions-hidden` reads, so its auto-hidden actions count at full width whether or not the pointer is over it: an end-aligned column's take no room while hidden. `freezeColumnWidths` skips content columns, or a resize elsewhere would pin them to a px width. `DEFAULT_MIN_WIDTH` (150) is the auto-layout floor, an unmeasured content column's included, and the cap on a wrapped header's measured width; every resize gesture stops at `resizeMinWidth` instead, the declared `minWidth` or `RESIZE_MIN_WIDTH` (40, or a narrower declared px `width`), never a width derived from the current one.

## Column reordering excludes pinned columns

Three independent reasons, all pointing the same way. A pinned `<th>` is `position: sticky`, so under horizontal scroll its rect sits on top of columns it is nowhere near, and React Aria's drop-target search is a binary search over those rects. `use-table-columns` hoists pinned columns to the edges regardless of source order, so a cross-boundary drop would be undone the moment it landed. And `pin` is already the ordering authority there.

What that buys is the thing the delegate actually needs: the draggable set is one contiguous, non-sticky run, so every permutation of it stays monotonic.

`isColumnDraggable` is the single predicate both the renderer and the state read. Two derivations of "can this move" drifting apart is exactly how the drop indicator that matched nothing happened.

## A drag of a selected row takes the selection

`useItemTableDragDrop` works out the selected rows that drag once per selection, row set and `isRowDraggable`, and `DraggableCollection` hands that one set to every row (`dragSelection`). React Aria asks for a drag's keys on every render of every row, and looks each one up for every drop indicator of a keyboard drag, so an answer worked out per row costs mounted rows × selected rows and renders nothing that would show it. `ItemTable.drag-selection.browser.test.tsx` counts those lookups.

## Which rows drag, and a keyboard drag with no target

`isRowDraggable` answers through the `isDisabled` React Aria's drag state reads (the selection manager proxy in `DraggableCollection`), so a refused row gets no drag props, and `TableRow` sets `data-draggable` only when it got them. It is asked per rendered row, plus the selected rows for a drag's count. Never collect the refused rows of the whole list into a set: with an inline function that is a call per row on every parent render. `ItemTable.row-draggable.browser.test.tsx` counts the calls. A row being dragged keeps its drag props even when its drop turns `isRowDraggable` off, since `dragend` fires on it after that render.

React Aria starts a keyboard drag before it looks for a target, and can't refuse one. So `DraggableCollection` notes whether a place accepted the drag as React Aria asks, and ends a drag nothing took with the Escape React Aria listens for, one frame later. Don't read the drop state for that: in a slow render it lags. Don't ask the rows again either: `ItemTable.drag.browser.test.tsx` counts one `isTarget` call per row.

## A keyboard reorder keeps focus on what moved

`useReorderFocus` owns focus after a keyboard reorder of rows or columns: its JSDoc has the cases. End a row's slide (`finishRowSlide`) before revealing the row, or the reveal measures it on the way and scrolls to its old place.

## A pointer drag looks for its target among the mounted rows

React Aria's `ListDropTargetDelegate` searches the list it is given by measuring each item's element, and stops at the first one that isn't mounted. So `DraggableCollection` gives it the mounted items only (`pointer-drag.ts`), which also keeps the lookups of a pointer move independent of the row count: `ItemTable.drag-window.browser.test.tsx` counts them. A flat draggable table marks its `<tbody>` and rows with its own `data-collection`, or the cells, which carry their column's `data-key`, would count as items. A tree's rows carry React Aria's own mark: leave it.

The same file hands React Aria a point measured from the scroller for its own scrolling, which runs only in WebKit on a Mac, and keeps the real point for the search. React Aria scrolls only while the drop would land, so over a row that takes none the file scrolls a step per `dragover` itself, in the same browser only. Check all of it when `react-aria` is upgraded: `DraggableCollection.webkit.browser.test.tsx` runs in WebKit in CI, and in Chromium with Safari's user agent.

## Layout bugs need a real browser

`pnpm test` runs jsdom, which reports every element as zero-sized. That is fine for logic, ARIA and wiring, and it is why the bulk of the suite lives there — it is much faster. But it cannot see layout at all, and this component's bugs concentrate exactly there. Ones that shipped and were found by hand:

- an `inset` shorthand with arithmetic compiling to `32px -24px 1px 16px`
- every resize handle stacking at the scroller's edge, because a `<th>` is `position: static` and was not the containing block
- `placeContent: 'end center'` centring instead of ending — it maps to `align-content justify-content`
- header labels indented twice, to 32px, visible only by measuring the **glyph box** with a `Range`; the label _element_ was in the right place
- a drop indicator whose selectors never matched, leaving an invisible line and a 1px row shift
- a drop target's ring drawn as an inset shadow on the `<tr>`, under the row's opaque cells, so only a faint tint marked the target; any ring over a row goes on `RowFocusRing`
- state maps inside a `&::after` block silently not compiling
- the footer's top border missing in Safari on Retina screens. Safari sizes a scroller's clip to whole CSS pixels, so with `.5px` hairlines the rows spill half a pixel over whatever sits below the scroller. Chromium draws a `.5px` border 1px wide, so neither suite can show this; the scroller's `zIndex: -1` is the fix

`pnpm test:browser` runs the same tests in headless Chromium (`vitest.browser.config.ts`, files named `*.browser.test.tsx`). Its setup deliberately keeps `ResizeObserver` and `@tanstack/react-virtual` **real** — the jsdom setup stubs both, and the stub hands back a fixed 40px-per-row window that no variable-height row ever exercises.

Reach for it when a change touches geometry, sticky positioning, pointer hit-testing, focus order, or an observer. Three things cannot be tested any other way: React Aria's drag-and-drop, `IntersectionObserver`, which never fires in a hidden document, and `useMove`, which needs real pointer and key events. In the browser suite (Chromium), synthetic drag events reach a drop target only with a `DataTransfer` whose `effectAllowed` and `dropEffect` keep what React Aria sets. A bare one ignores those writes outside a real drag, so the drag stops once React Aria has written its payload. `src/test/drag.ts` has the helpers (`dragDataTransfer`, `fireDragEvent`); import them by path.

A new row mode (as a tree or a windowed table) or a new row action is an entry in `row-actions.browser.test.tsx`, which runs every action in every mode.

Column eligibility compares the actual inherited row-height token (a resolved finite pixel length) and table line height. Reuse the existing table appearance/font notifications to refresh it; do not add computed-style reads on vertical scroll or a second ancestor observer.
