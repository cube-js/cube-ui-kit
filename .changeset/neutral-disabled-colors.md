---
"@cube-dev/ui-kit": patch
---

Disabled controls are now neutral grey in every theme and type, instead of a faded copy of the brand or status color. A disabled primary `Button` shows a light grey chip with a grey label instead of a lavender chip with a white label; disabled danger, success, warning and note buttons and menu items lose their tints, and so does the `FileInput` button; outline, clear and link labels lose their lilac tint. A selected disabled control keeps its selected chip and shows its selection with a grey label a step stronger than its siblings'. Disabled labels keep their contrast against the page in light and dark, and high contrast now strengthens disabled labels and the solid controls' disabled chip. Token names are unchanged: `#disabled`, `#disabled-surface-text` and the `#accent-disabled-*` tokens of the default, primary, purple and status themes now resolve to neutral greys; the `special` theme keeps its own disabled pair.
