---
"@cube-dev/ui-kit": patch
---

`Slider` and `RangeSlider` stay controlled when their value or form model is `null`, as every other field does: the thumbs sit at `minValue`, both of them for a range. They used to switch to uncontrolled on `null`, so a form reset flipped them back and React warned, and a `RangeSlider`'s second thumb had no value.
