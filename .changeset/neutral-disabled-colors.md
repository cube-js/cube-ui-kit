---
"@cube-dev/ui-kit": patch
---

Disabled controls are now neutral grey in every theme and type, instead of a faded copy of the brand or status color. A disabled primary `Button` shows a light grey chip with a grey label instead of a lavender chip with a white label; disabled danger, success, warning and note buttons and menu items lose their tints; outline, clear and link labels lose their lilac tint. A selected disabled control still keeps its selected chip and greys only its label, and disabled labels keep their contrast against the page. Token names are unchanged: `#disabled`, `#disabled-surface-text` and every `#<theme>-accent-disabled-*` token now resolve to the same neutral greys in every theme.
