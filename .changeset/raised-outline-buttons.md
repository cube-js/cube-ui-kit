---
'@cube-dev/ui-kit': minor
---

Outline buttons are raised: an `outline` or `outline-2` `Button` or `ItemButton` casts a small drop shadow, the new `$button-shadow` token (`0 1px 2px -.5px #shadow-sm`), in every state, light and dark. That includes the default `Button` type, the `Select`, `Picker`, `FilterPicker` and `ColorPicker` triggers, and `Pagination`'s bordered buttons. A joined group casts one shadow under the whole row instead of one per button: `Button.Split`, `Radio.Group type="button"` and `ToggleGroup`, when they hold outline buttons. Primary, clear and link buttons, and groups of them, stay flat. A `shadow` in your own `styles` (or the `triggerStyles` of a `Select`, `Picker` or `FilterPicker`) still replaces it: a trigger you made borderless inside a frame of your own needs `shadow: false` there. `Button.Split` is now as large as its buttons even where a flex or grid parent would stretch it; to make one wider, give it a `width` and grow a button with `flexGrow={1}`.
