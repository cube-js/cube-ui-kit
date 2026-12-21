---
'@cube-dev/ui-kit': patch
---

`Form`: a disabled or read-only field, set on the input or inherited from its `Form` or `DialogForm`, is now left out of validation, as HTML leaves it. Its rules no longer block `submit()` or `form.validate()`, it no longer counts toward `isValid` and `isInvalid` (a form whose fields are all disabled is valid), and it shows no errors, those set with `setFieldErrors` included. A required, empty disabled field used to stop the form from submitting with no visible reason. Its value still submits as before. A field that becomes disabled or read-only keeps its errors, and they show and count again once it is editable. A submit that disables its own form while it runs, such as `isDisabled={isSubmitting}`, still stops on a field it found invalid. A form that drops a disabled field's rules itself, such as `rules={isDisabled ? [] : rules}`, can drop that workaround.
