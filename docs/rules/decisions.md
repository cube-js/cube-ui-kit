# Standing Decisions

Product and design questions a maintainer already answered, so nobody asks them again. Read this file before you triage or file an issue, plan a change, or raise a review finding. When a decision here covers the case, follow it and link it; don't reopen it without new evidence.

- **What goes here:** an answer that settles later cases too, given by a maintainer in an issue, a PR or a session. An agent records a decision; it never makes one here.
- **What doesn't:** a choice that matters for one issue only (it stays in that issue), and a rule another file already holds. That file stays the source: link it below instead of repeating it.
- **One line per decision:** the rule, why, then the date and the issue or PR it came from. [This repository is public](../../AGENTS.md#this-repository-is-public), so quote no private context. A decision that changes is rewritten in place, with the new date.

## Scope and support

- **Browsers:** the latest 3 major versions of Chrome, Firefox and Safari, iOS Safari included. An issue that needs an older browser is out of scope. Source: [Browser Support](../../AGENTS.md#browser-support-and-web-platform-guidance).
- **Accessibility and overlay behavior follow React Aria.** Departing from it takes a maintainer's decision in its own issue. Source: [Browser Support and Web Platform Guidance](../../AGENTS.md#browser-support-and-web-platform-guidance).
- **Right-to-left is not widely supported yet.** A gap that shows only in right-to-left text is not a defect: don't fix it in another task, file an issue or report it as a review finding. Keep the direction handling that exists working. (2026-12-11)

## Tooltips

- **A warning icon on a row or a control explains itself in its tooltip,** not in extra visible text under the name: the icon already shows that something is off, and a visible description is too heavy. The tooltip opens on hover, on a tap and on keyboard focus of the row, and screen readers get the same text as an ARIA description. (2026-12-23, CUB-11928)
- **The tooltip of a menu item or of an option in a picker opens on the side.** On mobile, or when neither side has room, it opens below, so it stays whole on the screen. UI Kit does the placing, so a consumer passes no `placement`. (2026-12-23, CUB-12392)
- **A tooltip that one element inside an item opens can sit beside the whole item.** Only that element opens it, and the item is what it is placed against, by the rule for an item's tooltip. The consumer asks for it, since the tooltip of an action or a badge belongs beside that control; no list or picker gets a way of its own. (2026-12-24, CUB-12525)

## Lists, tables and menus

- **An item held in a keyboard drag looks lifted:** surface, border and shadow, never faded, since a faded item reads as disabled. One line shows where it would drop, not one at every position. (2026-12-23, CUB-12362)
- **An action in the bulk selection bar that opens a menu looks like the other actions,** without an arrow. (2026-12-23, CUB-12351)
- **A table's first data column keeps its full cell padding beside the checkbox column.** Space is saved in the checkbox column itself, never in the column after it, so a column's text starts at the same place with and without checkboxes. (2026-12-24, CUB-12534)
- **Pickers and text inputs get no inline size.** They are controls, not cell text, so in a table cell they keep their own padding and start a few pixels after the header and the inline `Item` cells. Don't file or report that as a misalignment. (2026-12-28, CUB-10463)

## Performance

- **A big change to a complex component must not make it slower.** For a change to what renders, state, context, measuring or listeners in a table, a list, a picker, a menu, a tree, a form or anything virtualized or draggable, the PR gives render or call counts per step (scroll, select, an arrow key, a drag step, a parent render with the same props) before and after. A step that renders or computes more items than before is a defect. Where a slowdown could come back unnoticed, a spec holds the counts, and never measures time. (2026-12-23)
- **Any change to `Item` or `ItemButton`, or to a hook they run, is assessed for performance.** They are used in a lot of places, so their speed is crucial. The PR gives render counts and mount cost before and after, and an item that doesn't use the new thing pays nothing for it. (2026-12-24, CUB-12525)
