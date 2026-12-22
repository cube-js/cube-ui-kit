---
"@cube-dev/ui-kit": minor
---

Inputs are recessed: every text-like field casts a small inner shadow, the new `$input-shadow` token (`inset 0 1px 2px -.5px #shadow-sm`), which is the raised button's shadow turned inward. It applies to `TextInput`, `TextArea`, `PasswordInput`, `NumberInput`, `SearchInput`, `ColorInput`, `CommandTextArea`, `ComboBox`, `SearchComboBox`, `TagInput`, `FileInput`, `InlineInput` with `isStyled`, and the date and time inputs and pickers. A disabled, read-only or `shape="plain"` field stays flat, and so does the search row inside a list popover. If you remove a field's border with `styles`, add `shadow: false` beside it (in `wrapperStyles` on `TagInput`), or use `shape="plain"` where the field has it: otherwise the shadow shows with no edge around it. An autofilled field now shows its own fill and shadow instead of a painted cover, so a disabled one stays grey, and an autofilled `InlineInput` no longer shows the browser's color.
