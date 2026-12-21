---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `DataTable`: a tree (`getRowChildren`) whose row keys are numbers, such as numeric `id`s or rows with no `id`, now works by those keys: the arrow keys expand and collapse its rows, `expandedKeys` and `defaultExpandedKeys` expand them, and `onExpand` is called; in `ItemTable`, a client search opens the rows above a match, a row in `disabledKeys` stays collapsed, and focus follows a keyboard drag's drop target. Pass the keys as the rows give them: a string `'1'` no longer stands in for the key `1`.
