---
"@cube-dev/ui-kit": patch
---

`HueSlider` in a `Form` paints its thumb in the color of the form's hue, on the first render and after `form.setValue` or a reset. Before, the thumb stayed at hue 0's pink until the user moved it.
