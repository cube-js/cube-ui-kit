---
"@cube-dev/ui-kit": patch
---

The `no-redundant-default-prop` lint rule no longer reports a translated default written out in English as redundant: `CommandMenu` `searchPlaceholder` and `emptyLabel`, `CopySnippet` `title`, `FilterPicker` `selectAllLabel` and `TextInputMapper` `actionLabel`. The autofix removed them, which changed the text in every other locale.
