---
"@cube-dev/ui-kit": patch
---

`FileInput` no longer renders its native file input inside its button, which HTML doesn't allow. Screen readers now find one control, the button, and it opens the file dialog when a screen reader activates it. The `FileInputWrapper` element is now a `<div>` that holds the button and the native input side by side. Enter and Space now send one `Button Press` tracking event instead of two, and open the dialog when the key is released.
