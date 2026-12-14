---
"@cube-dev/ui-kit": patch
---

An open submenu no longer closes when its parent menu's list, or another element around its trigger, scrolls, as React Aria's submenus don't. A menu can scroll its own list a few pixels as the submenu takes focus, so a click on a submenu trigger soon after its menu opened could open the submenu and close it at once.
