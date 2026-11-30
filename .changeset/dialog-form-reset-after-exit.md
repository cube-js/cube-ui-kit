---
'@cube-dev/ui-kit': patch
---

`DialogForm` with a modern form controller: a closing dialog keeps showing its final values while it fades out. Before, the form reset for the next opening as soon as closing began, so the fading dialog flashed its defaults. The reset now waits until the dialog has finished closing, or runs as it reopens if it reopens first, so the new session still starts clean and nothing resets it later. A pending submission is still cancelled at once, and `preserve` still keeps the edits. Until the dialog has closed, the controller still holds the discarded edits, `onDismiss` included: code that prepares the next session's values should call `reset({ values })`, which the deferred reset keeps.
