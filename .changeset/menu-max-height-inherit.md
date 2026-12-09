---
"@cube-dev/ui-kit": patch
---

A menu that takes its height cap from its popover or tray with `max-height: inherit` is capped again, as before 0.231.0: a tall menu in a tray, or a popover menu styled `height="initial max-content inherit"`, scrolls inside its overlay instead of running off the screen. The element 0.231.0 added between the overlay and the menu to close the menu on Tab now passes the overlay's `max-height` on.
