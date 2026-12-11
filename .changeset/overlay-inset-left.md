---
"@cube-dev/ui-kit": minor
---

Add the `$overlay-inset-left` custom property to center dialogs beside an app's own fixed side chrome, such as a sidebar. Set to its width (default `0px`), it moves modal, alert, tray and fullscreen dialogs to the center of the area to its right and shrinks `$dialog-max-size` by the same amount, so a wide dialog still fits. The underlay still covers the whole viewport, and a `fullscreenTakeover` or `panel` dialog still spans it. Unset, the output is unchanged.
