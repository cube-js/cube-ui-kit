---
'@cube-dev/ui-kit': patch
---

`CommandMenu` tells screen readers about its empty label: the search field is described by it while it shows, so focus landing on a menu that is empty from the start says why, and a polite status announces a text label once a search matches nothing, as `ComboBox` and `SearchComboBox` do. A text label is then on the page twice, so a test that finds it with `getByText` should use the `EmptyState` test id or the search field's description instead.
