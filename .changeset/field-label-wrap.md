---
'@cube-dev/ui-kit': patch
---

Fields with a `side` or `split` label no longer squeeze their control in a narrow row, such as on a phone or in a narrow dialog or panel. The control moves under its label and takes the row, as under a top label, with no breakpoint: beside a split label when the row cannot hold the label and the control at its natural width, so a switch, a checkbox and segmented tabs stay at the end; beside a side label when the control's column would be narrower than 30x, so text in a `Field` still wraps beside its label. Wide rows look as before. A form that switched to `labelPosition="top"` on small screens only to avoid the squeeze can keep `side` or `split` everywhere. A field whose style props fill its height keeps its control beside the label.
