---
"@cube-dev/ui-kit": patch
---

`CopySnippet` and `CopyPasteBlock` show a "Couldn't copy to clipboard" danger toast when the browser refuses the clipboard write. Before, the copy failed silently and left an unhandled promise rejection.
