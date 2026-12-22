---
"@cube-dev/ui-kit": patch
---

Takes Tasty 3.27.0 and Glaze 3.5.3. No palette color changes. What can change in your own Tasty code:

- `@parent(Name)` with a capitalized name now matches an ancestor with `data-element="Name"`. To match an ancestor's mod, write it in lower case, `@parent(name)`, or as `@parent([data-name])`.
- A single `borderTop`, `borderRight`, `borderBottom` or `borderLeft` wins over a `border` state map in every state, and `outlineOffset` wins over the `/ offset` of an `outline`. So an `outlineOffset` alone in `styles`, `inputStyles` or `cellStyles`, or a `borderTop` alone in a tooltip's `tipStyles`, changes only that part, whatever the component's state. The other way round, `Button`, `Link`, `Item`, `ItemAction`, `ListBox` options and `Slider` thumbs set their own `outlineOffset`, so a `/ offset` in an `outline` you pass them no longer applies: pass `outlineOffset` instead.
- A state map without a `''` default keeps the element's other styles outside its states: `{ display: 'grid', hide: { compact: true } }` renders the grid when not `compact`. A state no longer loses to its own `_` fallback, and a state set to `null` keeps that fallback: use `false` to turn it off.
- `#color` and `$token` references inside a color function resolve in `color` and in custom colors too, as in `color: 'oklch(from #border l c 257)'`.
- `defineHandler()` returns the handler itself instead of a tuple, and a custom handler that replaces `border` must list the four sides too: see 3.26.1 and 3.27.0 in [Tasty's changelog](https://github.com/tenphi/tasty/blob/main/CHANGELOG.md).

`Checkbox`, `Switch`, `InlineInput` and table cells now set the offset of their focus ring inside `outline`, and the tooltip arrow its color inside `border`. If you set the `outline` of one of the first four, whole or for one state, end each value with `/ $outline-offset` to keep the ring's offset (`/ (-2 * $ring-width)` in a table cell). If you set `border` in a tooltip's `tipStyles`, it now replaces the arrow's color too: add it as `borderTop: '.5x solid #surface'`, with your own color.
