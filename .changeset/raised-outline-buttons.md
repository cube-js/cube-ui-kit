---
'@cube-dev/ui-kit': minor
---

Outline buttons are raised: an `outline` or `outline-2` `Button` or `ItemButton` casts a small drop shadow, the new `$button-shadow` token (`0 1px 2px -.5px #shadow-sm`), in every state, light and dark. That includes the default `Button` type and the `Picker`, `FilterPicker` and `ColorPicker` triggers. A joined group casts one shadow under the whole row instead of one per button: `Button.Split`, `Radio.Group type="button"` and `ToggleGroup`, when they hold outline buttons. Primary, clear and link buttons, and groups of them, stay flat. A `shadow` in your own `styles` still replaces it.
