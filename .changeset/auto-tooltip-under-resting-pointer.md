---
'@cube-dev/ui-kit': patch
---

Auto tooltips (`Item`, `ItemButton`, `Button` and other components with `tooltip` set to auto) now open when the text gets cut off while the user's pointer already rests on the element, such as when a container narrows under the pointer, and close when the pointer leaves. Before, the tooltip stayed closed until the pointer left and came back. As with any hover tooltip, a pointer left resting while the user works with the keyboard opens none, and neither does a press that cuts the text off, such as a button switching to its loading state. Touch screens are unchanged, and a tooltip that is not auto still opens on the pointer's next arrival.
