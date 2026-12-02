---
'@cube-dev/ui-kit': minor
---

`Picker` and `ComboBox` load more options as their list scrolls, with `onLoadMore`, `hasMore`, `isLoadingMore` and `loadMoreMargin`, as `ListBox` and `FilterPicker` do. `onLoadMore` fires once the end of the list comes within `loadMoreMargin` of view, when the options are too few to fill the list, and when the keyboard reaches the last options loaded. A loading row follows the last option while `isLoadingMore` is true, and a page that arrives keeps the list where it was scrolled. In `ComboBox`, the input's spinner stays for `isLoading`, a load of new options.
