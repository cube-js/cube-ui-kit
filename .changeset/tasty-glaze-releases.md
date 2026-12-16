---
"@cube-dev/ui-kit": patch
---

Takes Tasty 3.25.0 and Glaze 3.5.1. What can change in your own Tasty code:

- `gap: '1x 2x'` on a block no longer renders an invalid `margin-bottom`, and `rowGap` and `columnGap` render with `gap` in one declaration.
- A state map with several width or height ranges renders one merged range per rule.
- `isDisabled`, `isHidden` and `isChecked` also reach a component passed as `as`.
- `tasty({ … })` now applies its `className`, `style`, `theme` (as `data-theme`) and `mods` options, which it used to drop or render as raw attributes. In `tasty(Base, { … })`, `mods` and `tokens` merge under the instance's key by key instead of being replaced.
- In both forms, an instance prop passed as `undefined` keeps the option of the same name: a wrapper that forwards an unset `type` to `tasty(Button, { type: 'primary' })` now stays primary.
- `overflow` has its own style handler: truncating `textOverflow` with `scrollbar: 'always'` gives `overflow: hidden` without a scrollbar gutter. A custom style handler that replaces a built-in one works differently: see 3.24.0 and 3.25.0 in [Tasty's changelog](https://github.com/tenphi/tasty/blob/main/CHANGELOG.md).
