---
"@cube-dev/ui-kit": patch
---

An autofilled field keeps the fill of its box: a disabled or read-only one no longer turns white, and a `fill` you set on the field with `styles` still shows. An autofilled `InlineInput` no longer shows the browser's autofill color, and its text turns `#primary-text`, as in the other fields. If you use the `input-autofill` recipe on your own input, paint the `fill` on the box around it and keep `fill` out of the input's `transition`: the recipe now clips the browser's color to the text instead of covering the input with `#surface`. A field's inner input now transitions only its `color`, so set `transition` too if your `inputStyles` animate another property.
