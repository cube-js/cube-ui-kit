---
'@cube-dev/ui-kit': minor
---

New `CubeWordmark` export: the Cube wordmark on its own, for a layout that moves the mark and the wordmark apart, such as a sidebar that keeps the mark and hides the wordmark when it collapses. It draws the same artwork as `CubeFullLogo`'s wordmark in `currentColor`, takes `Icon`'s props, sizes like `CubeFullLogo` (`size` sets the height, the width follows the artwork) and renders `role="img"` with `aria-label="Cube"`; pass `aria-hidden` when a `CubeLogo` beside it or the control around it already carries the name. A `CubeLogo` and a `CubeWordmark` of the same `size` line up as the two halves of `CubeFullLogo` do, so an app that kept its own copy of the wordmark path can use this instead.
