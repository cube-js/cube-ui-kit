---
'@cube-dev/ui-kit': patch
---

`Banner` no longer squeezes its label and description to a few characters on a phone: on `@mobile` its actions move to a row of their own below the message, and the dismiss button keeps the top-right corner. Pass `actionsBelowState={false}` to keep the actions at the end. The dismiss button now sits in the new `PinnedActions` sub-element rather than `Actions`, so `styles={{ Actions: … }}` no longer reaches it, and a banner with only a dismiss button no longer gets the `has-actions` mods.
