---
"@cube-dev/ui-kit": patch
---

Modern `Form`: errors set with `form.setFieldErrors()` before a field mounts now show once it mounts, and a field that unmounts and mounts again keeps its errors, as it keeps its draft value. An edit or a validation of the field replaces them, as before.
