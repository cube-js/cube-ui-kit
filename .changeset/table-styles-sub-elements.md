---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `DataTable`: every part in `styles` now reaches the table. `styles.HeaderCell` and `styles.HeaderGroupCell`, and `DataTable`'s `styles.Table`, used to be dropped without a trace, and `styles.Cell`, `styles.HeadRow`, `styles.Body` and `styles.Row` were dropped whenever the matching prop (`cellStyles` or a column `color`, `headerStyles`, `bodyStyles`, `rowStyles`) was set. They now merge key by key: those props still win where both set the same property, and a `preset` in `styles` wins over the table's default one.
