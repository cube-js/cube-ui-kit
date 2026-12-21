---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `DataTable`: a tree (`getRowChildren`) whose row keys are numbers, such as numeric `id`s or rows with no `id`, now works by those keys. `expandedKeys` and `defaultExpandedKeys` expand their rows and `onExpand` is called; in `ItemTable`, a row in `disabledKeys` stays collapsed and focus follows a keyboard drag's drop target. Pass the keys as the rows give them: a string `'1'` no longer stands in for the key `1`.
