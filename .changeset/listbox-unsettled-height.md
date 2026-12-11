---
"@cube-dev/ui-kit": patch
---

A `ListBox` option whose measured height changes on every read no longer takes the page down. A list re-measured its options after each of its own re-renders, so such an option re-rendered it again and again until React threw "Maximum update depth exceeded". The re-render a measure causes now measures only the options it adds. New options and options that grow are still placed before the first paint, as before, and the list's resize observer picks up any later change. This covers `ListBox` and the components built on it, such as `FilterListBox`, `Picker`, `FilterPicker` and `ComboBox`.
