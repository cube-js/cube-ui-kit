---
'@cube-dev/ui-kit': patch
---

A popover, menu, list or calendar opened again after the window got narrower no longer closes by itself when a field inside it focuses itself as it opens (`autoFocus`). Each opening now starts unplaced, as the first one does, instead of at the place the last opening ended at: that place could be off the narrowed screen, so the browser scrolled the page sideways to show the field and the overlay closed on that scroll. A plain `autoFocus` now works in an overlay on every opening, so an `inputProps={{ 'data-autofocus': '' }}` used instead of it to avoid this can go back to `autoFocus`.
