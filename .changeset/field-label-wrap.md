---
'@cube-dev/ui-kit': patch
---

Fields with a `side` or `split` label no longer squeeze their control in a narrow row, such as on a phone or in a narrow dialog or panel. The control moves under its label and takes the row, as under a top label, with no breakpoint. Beside a split label it moves when the row cannot hold a 20x label column and the control at its natural width, message included, so a switch, a checkbox and segmented tabs usually stay at the end. Beside a side label it moves when the control's column would be narrower than 25x, so the side fields of a form stack together, and text in a `Field` still wraps beside its label. Wide rows keep the control beside its label, as do side fields in rows sized to their content. A form that switched to `labelPosition="top"` on small screens only to avoid the squeeze can keep `side` or `split` everywhere. A field whose style props fill its height keeps its control beside the label.
