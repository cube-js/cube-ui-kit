---
"@cube-dev/ui-kit": patch
---

In right-to-left text, a `Menu.SubMenuTrigger` submenu now opens on the left of its item, ArrowLeft opens it and ArrowRight closes it, as the Menu docs already said and as inline actions in the same menu already worked. The direction is read from the page (`dir`), like the inline actions. A `placement` you set is kept.
