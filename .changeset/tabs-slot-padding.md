---
"@cube-dev/ui-kit": patch
---

`tabListPadding` of `Tabs` now also sets the start padding of the prefix slot and the end padding of the suffix slot in horizontal `default` and `chip` strips, so a padded strip lines up at both ends. The slots kept `1x` there before, whatever the prop said. Strips without the prop don't change, and `prefixStyles` and `suffixStyles` still win.
