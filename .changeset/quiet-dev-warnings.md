---
"@cube-dev/ui-kit": patch
---

FilterPicker no longer passes `onClear` to its wrapper element, which made React warn about an unknown event handler. The `isCheckable` warning of ListBox, Picker and FilterPicker and the missing-key warning of `ToggleGroup.Item` no longer print the `CubeUIKit:` prefix twice.
