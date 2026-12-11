---
"@cube-dev/ui-kit": patch
---

A submenu opened by a click no longer reopens by itself when it is closed right away, such as with `Escape` within 200 ms of the pointer entering its item: opening it now ends the hover delay, as React Aria's submenus do.
